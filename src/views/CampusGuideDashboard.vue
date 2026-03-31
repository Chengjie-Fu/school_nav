<template>
  <div class="campus-shell">
    <header class="topbar">
      <div>
        <p class="topbar-eyebrow">Campus Navigator</p>
        <h1>校园导览总览台</h1>
      </div>
      <div class="topbar-actions">
        <button type="button" class="ghost-btn" @click="centerCampus">回到校园中心</button>
        <button type="button" class="primary-btn" @click="locateUser">定位我</button>
      </div>
    </header>

    <main class="quad-grid">
      <section class="panel map-panel">
        <div class="panel-title">
          <div>
            <p class="eyebrow">Map</p>
            <h2>校园地图</h2>
          </div>
          <p class="meta-copy">
            {{ currentLocationText }}
          </p>
        </div>

        <div class="map-frame">
          <div id="campus-map" ref="mapRef"></div>

          <div class="map-overlay">
            <p class="overlay-label">当前焦点</p>
            <h3>{{ selectedAttraction?.name || '请从推荐区或搜索结果中选择景点' }}</h3>
            <p>
              {{ selectedAttraction?.description || '地图支持景点点击、搜索定位和服务导航。' }}
            </p>
          </div>
        </div>
      </section>

      <section class="panel search-panel">
        <div class="panel-title">
          <div>
            <p class="eyebrow">Search & Answer</p>
            <h2>搜索与回答栏</h2>
          </div>
        </div>

        <form class="search-form" @submit.prevent="handleSearchDirect">
          <input
            v-model.trim="searchKeyword"
            type="text"
            placeholder="搜索景点、停车场、宿舍或校园服务"
          />
          <button type="submit" class="primary-btn" :disabled="searchLoading">
            {{ searchLoading ? '搜索中...' : '立即搜索' }}
          </button>
        </form>

        <section class="answer-card">
          <p class="answer-label">回答栏</p>
          <p class="answer-text">{{ searchSummary }}</p>
          <p v-if="searchModel" class="answer-meta">当前模型：{{ searchModel }}</p>
        </section>

        <div class="result-grid">
          <button
            v-for="item in searchResults"
            :key="`${item.type}-${item.id}`"
            type="button"
            class="result-card"
            @click="focusSearchItem(item)"
          >
            <span class="result-type">{{ getTypeLabel(item.type) }}</span>
            <strong>{{ item.name }}</strong>
            <p>{{ item.subtitle || item.description || '点击后在地图中聚焦查看' }}</p>
          </button>

          <div v-if="!searchResults.length" class="result-empty">
            <p>搜索结果会显示在这里，点击卡片即可定位到地图。</p>
          </div>
        </div>
      </section>

      <section class="panel lower-left-shell" :class="{ split: use3DGuide }">
        <RecommendationPanel
          :items="recommendedAttractions"
          :loading="recommendationLoading"
          :has-location="Boolean(campusStore.currentLocation)"
          :selected-id="selectedAttraction?.id"
          :compact-mode="use3DGuide"
          @refresh="refreshRecommendations"
          @select="selectAttraction"
        />

        <GuideDock3D
          v-if="use3DGuide"
          :guides="guideCandidates"
          :guide-text="guideText"
          :speaking="guideSpeaking"
          @guide="requestGuide"
          @close="use3DGuide = false"
        />
      </section>

      <section class="panel review-panel">
        <ReviewBoard
          :comments="comments"
          :attractions="attractions"
          :selected-attraction-id="selectedAttraction?.id"
          :submitting="commentSubmitting"
          @submit="submitComment"
        />
      </section>
    </main>

    <ServiceHub @focus="focusSearchItem" />

    <GuideLauncher
      :use3-d="use3DGuide"
      :selected-attraction="selectedAttraction"
      :guide-text="guideText"
      @toggle-3d="use3DGuide = !use3DGuide"
      @guide="requestGuide()"
    />
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import RecommendationPanel from '@/components/RecommendationPanel.vue';
import ReviewBoard from '@/components/ReviewBoard.vue';
import GuideLauncher from '@/components/GuideLauncher.vue';
import GuideDock3D from '@/components/GuideDock3D.vue';
import ServiceHub from '@/components/ServiceHub.vue';
import { useCampusStore } from '@/store';
import { getCurrentLocation, initMap } from '@/utils/mapUtils';
import {
  attractionAPI,
  commentAPI,
  getAssetUrl,
  recommendationAPI,
  servicesAPI,
  voiceAPI,
  virtualGuideAPI
} from '@/api/client';

const campusStore = useCampusStore();
const mapRef = ref(null);

const attractions = ref([]);
const comments = ref([]);
const recommendedAttractions = ref([]);
const searchResults = ref([]);
const searchKeyword = ref('');
const searchSummary = ref('输入一个地点或服务关键词，右侧会给出定位建议和简短回答。');
const searchModel = ref('');
const selectedAttraction = ref(null);
const use3DGuide = ref(false);
const guideText = ref('');
const guideSpeaking = ref(false);
const guideCandidates = ref([]);
const recommendationLoading = ref(false);
const commentSubmitting = ref(false);
const searchLoading = ref(false);

let attractionOverlays = [];
let guideUtterance = null;

const currentLocationText = computed(() => {
  if (!campusStore.currentLocation) {
    return '尚未定位';
  }
  const { latitude, longitude } = campusStore.currentLocation;
  return `已定位 ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
});

function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getTypeLabel(type) {
  return {
    attraction: '景点',
    parking: '停车',
    dormitory: '宿舍'
  }[type] || '服务';
}

async function generateSearchAnswer(keyword) {
  const response = await voiceAPI.chat({
    systemPrompt:
      '你是一个通用中文 AI 助手。请直接回答用户问题，不要把自己限制为校园助手。' +
      '回答保持真实、清晰、简洁。如果用户问你当前模型，可以如实说明当前接入的是 DeepSeek 系列模型。',
    message: keyword
  });

  if (!response.success || !response.data?.reply) {
    throw new Error(response.error || 'AI 回答生成失败');
  }

  searchModel.value = response.data?.model || '';
  return response.data.reply.trim();
}

function buildInfoWindow(item) {
  const image = item.image_url
    ? `<img src="${getAssetUrl(item.image_url)}" style="width:100%;max-height:120px;object-fit:cover;border-radius:12px;margin-bottom:10px;" alt="${escapeHtml(item.name)}" />`
    : '';

  return `
    <div style="width:240px;padding:8px 4px 4px;">
      ${image}
      <h3 style="margin:0 0 8px;color:#1f1814;font-size:18px;">${escapeHtml(item.name)}</h3>
      <p style="margin:0 0 6px;color:#8c6436;font-weight:700;">${escapeHtml(
        item.category || getTypeLabel(item.type)
      )}</p>
      <p style="margin:0;color:#5a4b41;line-height:1.6;">${escapeHtml(
        item.description || item.subtitle || '点击后可以继续查看路线与评论。'
      )}</p>
    </div>
  `;
}

function addMapMarker(item) {
  const map = campusStore.mapInstance;
  if (!map || !window.BMap || item.longitude === undefined || item.latitude === undefined) return;

  const point = new window.BMap.Point(item.longitude, item.latitude);
  const marker = new window.BMap.Marker(point);
  map.addOverlay(marker);
  attractionOverlays.push(marker);
  marker.addEventListener('click', () => {
    const matched = attractions.value.find((entry) => entry.id === item.id) || item;
    selectAttraction(matched, true);
  });
}

function renderAttractions() {
  const map = campusStore.mapInstance;
  if (!map) return;

  attractionOverlays.forEach((overlay) => map.removeOverlay(overlay));
  attractionOverlays = [];
  attractions.value.forEach(addMapMarker);
}

function highlightItem(item, openInfo = true) {
  const map = campusStore.mapInstance;
  if (!map || !window.BMap || item.longitude === undefined || item.latitude === undefined) return;

  const point = new window.BMap.Point(item.longitude, item.latitude);
  map.panTo(point);
  map.setZoom(17);

  if (campusStore.marker) {
    map.removeOverlay(campusStore.marker);
  }

  const marker = new window.BMap.Marker(point);
  map.addOverlay(marker);
  campusStore.setMarker(marker);

  if (openInfo) {
    const infoWindow = new window.BMap.InfoWindow(buildInfoWindow(item));
    marker.openInfoWindow(infoWindow);
  }
}

async function loadAttractions() {
  try {
    const response = await attractionAPI.getAll();
    if (response.success) {
      attractions.value = response.data || [];
      renderAttractions();

      if (!selectedAttraction.value && attractions.value.length) {
        selectedAttraction.value = attractions.value[0];
        highlightItem(attractions.value[0], false);
      }

      if (!campusStore.currentLocation) {
        recommendedAttractions.value = attractions.value.slice(0, 5);
      }
    }
  } catch (error) {
    console.error('加载景点失败', error);
  }
}

async function loadComments(attractionId = selectedAttraction.value?.id || '') {
  try {
    const response = await commentAPI.getList({
      attractionId,
      limit: 12
    });
    if (response.success) {
      comments.value = response.data || [];
    }
  } catch (error) {
    console.error('加载评论失败', error);
    comments.value = [];
  }
}

async function refreshRecommendations() {
  if (!campusStore.currentLocation) {
    recommendedAttractions.value = attractions.value.slice(0, 5);
    return;
  }

  recommendationLoading.value = true;
  try {
    const response = await recommendationAPI.getNearby(
      campusStore.currentLocation.latitude,
      campusStore.currentLocation.longitude,
      5
    );
    if (response.success) {
      recommendedAttractions.value = response.data || [];
    }
  } catch (error) {
    console.error('加载推荐失败', error);
  } finally {
    recommendationLoading.value = false;
  }
}

async function refreshGuideCandidates() {
  if (!campusStore.currentLocation) {
    guideCandidates.value = recommendedAttractions.value.slice(0, 4);
    return;
  }

  try {
    const response = await virtualGuideAPI.getNearbyGuides(
      campusStore.currentLocation.latitude,
      campusStore.currentLocation.longitude,
      240
    );
    if (response.success && Array.isArray(response.data) && response.data.length) {
      guideCandidates.value = response.data.slice(0, 4).map((item) => ({
        ...item,
        distance: typeof item.distance === 'number' ? item.distance / 1000 : item.distance
      }));
    } else {
      guideCandidates.value = recommendedAttractions.value.slice(0, 4);
    }
  } catch (error) {
    console.error('加载讲解候选失败', error);
    guideCandidates.value = recommendedAttractions.value.slice(0, 4);
  }
}

function speakGuide(text) {
  if (!('speechSynthesis' in window) || !text) return;

  window.speechSynthesis.cancel();
  guideUtterance = new SpeechSynthesisUtterance(text);
  guideUtterance.lang = 'zh-CN';
  guideUtterance.rate = 0.95;
  guideUtterance.pitch = 1;
  guideUtterance.onstart = () => {
    guideSpeaking.value = true;
  };
  guideUtterance.onend = guideUtterance.onerror = () => {
    guideSpeaking.value = false;
  };

  window.speechSynthesis.speak(guideUtterance);
}

function stopGuideSpeech() {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  guideSpeaking.value = false;
}

async function requestGuide(target = selectedAttraction.value) {
  const attraction = target || selectedAttraction.value;
  if (!attraction?.id) {
    guideText.value = '先在地图、搜索结果或推荐区中选择一个景点，再开始讲解。';
    return;
  }

  try {
    const location = campusStore.currentLocation;
    const response = await virtualGuideAPI.triggerGuide(
      attraction.id,
      location?.latitude ?? null,
      location?.longitude ?? null
    );

    if (response.success) {
      guideText.value = response.data?.guide?.text || '当前景点暂无讲解文案。';
      const matched = attractions.value.find((item) => item.id === attraction.id);
      if (matched) {
        selectedAttraction.value = matched;
      }
      speakGuide(guideText.value);
    } else {
      guideText.value = response.error || '当前景点还没有可用的讲解内容。';
    }
  } catch (error) {
    console.error('讲解触发失败', error);
    guideText.value = '讲解触发失败，请稍后再试。';
  }
}

function selectAttraction(item, openInfo = true) {
  selectedAttraction.value = item;
  highlightItem(item, openInfo);
}

async function focusSearchItem(item) {
  const matched = item.type === 'attraction'
    ? attractions.value.find((entry) => entry.id === item.id)
    : null;

  if (matched) {
    selectAttraction(matched, true);
    return;
  }

  highlightItem(item, true);
}

async function legacyHandleSearch() {
  const keyword = searchKeyword.value.trim();
  if (!keyword) {
    searchSummary.value = '请输入关键词，例如“图书馆”“北门停车场”或“新生2号宿舍”。';
    searchResults.value = [];
    return;
  }

  searchLoading.value = true;
  try {
    const response = await servicesAPI.search({
      keyword,
      type: 'all',
      limit: 8
    });

    if (response.success) {
      searchResults.value = response.data?.all || [];
      searchSummary.value =
        response.summary ||
        `已为你检索“${keyword}”，共找到 ${searchResults.value.length} 条可用结果。`;

      if (searchResults.value.length) {
        await focusSearchItem(searchResults.value[0]);
      }
    } else {
      searchResults.value = [];
      searchSummary.value = response.error || '没有找到匹配内容。';
    }
  } catch (error) {
    console.error('搜索失败', error);
    searchResults.value = [];
    searchSummary.value = '搜索失败，请确认后端服务已启动。';
  } finally {
    searchLoading.value = false;
  }
}

async function handleSearch() {
  const keyword = searchKeyword.value.trim();
  if (!keyword) {
    searchSummary.value = '请输入关键词，例如“图书馆”“北门停车场”或“新生2号宿舍”。';
    searchResults.value = [];
    return;
  }

  searchLoading.value = true;
  try {
    searchSummary.value = '正在检索校园数据并生成回答...';

    const response = await servicesAPI.search({
      keyword,
      type: 'all',
      limit: 8
    });

    if (response.success) {
      const items = response.data?.all || [];
      const fallbackSummary =
        response.summary ||
        `已为你检索“${keyword}”，共找到 ${items.length} 条可用结果。`;

      searchResults.value = items;

      try {
        searchSummary.value = await generateSearchAnswer(keyword, items, fallbackSummary);
      } catch (aiError) {
        console.error('AI 回答生成失败', aiError);
        searchSummary.value = `${fallbackSummary} 当前 AI 回答不可用，已为你展示本地检索结果。`;
      }

      if (items.length) {
        await focusSearchItem(items[0]);
      }
    } else {
      searchResults.value = [];
      searchSummary.value = response.error || '没有找到匹配内容。';
    }
  } catch (error) {
    console.error('搜索失败', error);
    searchResults.value = [];
    searchSummary.value = '搜索失败，请确认后端服务已启动，且大模型接口可访问。';
  } finally {
    searchLoading.value = false;
  }
}

async function handleSearchDirect() {
  const keyword = searchKeyword.value.trim();
  if (!keyword) {
    searchSummary.value = '请输入你的问题，我会直接发给大模型。';
    searchResults.value = [];
    searchModel.value = '';
    return;
  }

  searchLoading.value = true;
  try {
    searchSummary.value = '正在向大模型提问...';
    searchModel.value = '';

    const [aiResult, localSearchResult] = await Promise.allSettled([
      generateSearchAnswer(keyword),
      servicesAPI.search({
        keyword,
        type: 'all',
        limit: 8
      })
    ]);

    if (aiResult.status === 'fulfilled') {
      searchSummary.value = aiResult.value;
    } else {
      console.error('AI 回答生成失败', aiResult.reason);
      searchSummary.value = '大模型暂时不可用，请稍后再试。';
    }

    if (localSearchResult.status === 'fulfilled' && localSearchResult.value?.success) {
      const items = localSearchResult.value.data?.all || [];
      searchResults.value = items;

      if (items.length) {
        await focusSearchItem(items[0]);
      }
    } else {
      searchResults.value = [];
    }
  } catch (error) {
    console.error('搜索失败', error);
    searchResults.value = [];
    searchModel.value = '';
    searchSummary.value = '提问失败，请确认后端服务已启动，且大模型接口可访问。';
  } finally {
    searchLoading.value = false;
  }
}

async function submitComment(payload) {
  commentSubmitting.value = true;
  try {
    const formData = new FormData();
    formData.append('userName', payload.userName);
    formData.append('attractionId', payload.attractionId);
    formData.append('content', payload.content);
    if (payload.image) {
      formData.append('image', payload.image);
    }

    const response = await commentAPI.create(formData);
    if (response.success) {
      await loadComments(selectedAttraction.value?.id || payload.attractionId);
    }
  } catch (error) {
    console.error('提交评论失败', error);
  } finally {
    commentSubmitting.value = false;
  }
}

async function locateUser() {
  const map = campusStore.mapInstance;
  if (!map) return;

  try {
    const point = await getCurrentLocation(map);
    campusStore.setCurrentLocation({
      latitude: point.lat,
      longitude: point.lng
    });

    highlightItem(
      {
        id: 'current-location',
        name: '当前位置',
        latitude: point.lat,
        longitude: point.lng,
        description: '已完成定位，现在会根据这个位置计算附近景点和服务。',
        type: 'location'
      },
      true
    );
  } catch (error) {
    console.error('定位失败', error);
    searchSummary.value = '定位失败，请检查浏览器是否允许读取位置信息。';
  }
}

function centerCampus() {
  const map = campusStore.mapInstance;
  if (!map || !window.BMap) return;

  const { center, zoom } = campusStore.mapConfig;
  map.centerAndZoom(new window.BMap.Point(center.lng, center.lat), zoom);
}

onMounted(async () => {
  try {
    const { center, zoom } = campusStore.mapConfig;
    const map = initMap('campus-map', center.lat, center.lng, zoom);
    campusStore.setMapInstance(map);
    await loadAttractions();
    await loadComments();
    await refreshGuideCandidates();
  } catch (error) {
    console.error('地图初始化失败', error);
    searchSummary.value = error.message || '地图初始化失败。';
  }
});

watch(
  () => selectedAttraction.value?.id,
  async (value) => {
    await loadComments(value || '');
  }
);

watch(
  () => campusStore.currentLocation,
  async () => {
    await refreshRecommendations();
    await refreshGuideCandidates();
  },
  { deep: true }
);

watch(recommendedAttractions, (value) => {
  if (!guideCandidates.value.length) {
    guideCandidates.value = value.slice(0, 4);
  }
});

onBeforeUnmount(() => {
  stopGuideSpeech();
});
</script>

<style scoped>
.campus-shell {
  min-height: 100vh;
  padding: 24px;
  background:
    radial-gradient(circle at top left, rgba(212, 151, 99, 0.2), transparent 28%),
    radial-gradient(circle at top right, rgba(69, 140, 124, 0.18), transparent 24%),
    linear-gradient(180deg, #f4ede3 0%, #eef5ef 52%, #f2f6fb 100%);
}

.topbar {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 1rem;
  margin-bottom: 18px;
}

.topbar-eyebrow,
.eyebrow,
.overlay-label,
.answer-label {
  margin: 0 0 0.35rem;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  font-size: 0.72rem;
}

.topbar-eyebrow {
  color: #9b6b35;
}

.topbar h1 {
  margin: 0;
  font-size: clamp(1.8rem, 2.8vw, 3rem);
  color: #1f1814;
}

.topbar-actions,
.search-form {
  display: flex;
  gap: 0.75rem;
}

.primary-btn,
.ghost-btn {
  border: none;
  border-radius: 999px;
  padding: 0.9rem 1.25rem;
  font: inherit;
  font-weight: 800;
  cursor: pointer;
}

.primary-btn {
  background: #d96f41;
  color: #fff9f0;
  box-shadow: 0 14px 24px rgba(217, 111, 65, 0.26);
}

.ghost-btn {
  background: rgba(255, 255, 255, 0.72);
  color: #27403a;
}

.quad-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.12fr) minmax(0, 0.88fr);
  grid-template-rows: minmax(370px, 1fr) minmax(320px, 0.9fr);
  gap: 18px;
  min-height: calc(100vh - 120px);
}

.panel {
  min-width: 0;
}

.map-panel,
.search-panel {
  display: grid;
  grid-template-rows: auto 1fr;
  padding: 1.2rem;
  border-radius: 32px;
  background: rgba(255, 252, 248, 0.86);
  border: 1px solid rgba(120, 95, 69, 0.12);
  box-shadow: 0 30px 70px rgba(71, 50, 31, 0.14);
}

.map-panel {
  overflow: hidden;
}

.panel-title {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  align-items: flex-start;
  margin-bottom: 0.9rem;
}

.panel-title h2 {
  margin: 0;
  color: #1f1814;
  font-size: 1.35rem;
}

.eyebrow {
  color: #8c6436;
}

.meta-copy {
  margin: 0;
  color: #6f665e;
  font-size: 0.9rem;
}

.map-frame {
  position: relative;
  min-height: 0;
  border-radius: 26px;
  overflow: hidden;
  background: #d8e7eb;
}

#campus-map {
  width: 100%;
  height: 100%;
  min-height: 320px;
}

.map-overlay {
  position: absolute;
  left: 16px;
  right: auto;
  bottom: 16px;
  max-width: 300px;
  padding: 1rem;
  border-radius: 22px;
  background: rgba(255, 252, 248, 0.92);
  box-shadow: 0 18px 36px rgba(42, 49, 46, 0.18);
  backdrop-filter: blur(16px);
}

.overlay-label {
  color: #2e7d6d;
}

.map-overlay h3,
.map-overlay p {
  margin: 0;
}

.map-overlay h3 {
  color: #1f1814;
  margin-bottom: 0.45rem;
}

.map-overlay p {
  color: #5a4b41;
  line-height: 1.65;
}

.search-panel {
  grid-template-rows: auto auto auto 1fr;
}

.search-form input {
  flex: 1;
  min-width: 0;
  border: 1px solid rgba(120, 95, 69, 0.14);
  border-radius: 18px;
  padding: 0.95rem 1rem;
  font: inherit;
  color: #1f1814;
  background: rgba(255, 255, 255, 0.9);
}

.answer-card {
  margin-top: 0.9rem;
  padding: 1rem;
  border-radius: 22px;
  background:
    radial-gradient(circle at top right, rgba(46, 125, 109, 0.12), transparent 28%),
    rgba(247, 251, 249, 0.96);
}

.answer-label {
  color: #2e7d6d;
}

.answer-text {
  margin: 0;
  color: #35514a;
  line-height: 1.8;
}

.answer-meta {
  margin: 0.65rem 0 0;
  color: #6f665e;
  font-size: 0.85rem;
}

.result-grid {
  margin-top: 1rem;
  display: grid;
  gap: 0.75rem;
  overflow: auto;
}

.result-card,
.result-empty {
  border-radius: 22px;
  padding: 1rem;
  background: rgba(255, 255, 255, 0.94);
}

.result-card {
  border: 1px solid transparent;
  text-align: left;
  cursor: pointer;
  transition: transform 0.2s ease, border-color 0.2s ease;
}

.result-card:hover {
  transform: translateY(-2px);
  border-color: rgba(46, 125, 109, 0.22);
}

.result-card strong,
.result-card p {
  display: block;
  margin: 0;
}

.result-type {
  display: inline-flex;
  margin-bottom: 0.35rem;
  padding: 0.35rem 0.6rem;
  border-radius: 999px;
  background: rgba(140, 100, 54, 0.12);
  color: #8c6436;
  font-size: 0.75rem;
  font-weight: 800;
}

.result-card strong {
  color: #1f1814;
}

.result-card p,
.result-empty {
  color: #69584a;
  line-height: 1.65;
}

.result-empty {
  display: grid;
  place-items: center;
  min-height: 120px;
  text-align: center;
}

.lower-left-shell {
  display: grid;
}

.lower-left-shell.split {
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 18px;
}

@media (max-width: 1180px) {
  .quad-grid {
    grid-template-columns: 1fr;
    grid-template-rows: auto;
  }

  .lower-left-shell.split {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .campus-shell {
    padding: 14px;
  }

  .topbar,
  .topbar-actions,
  .search-form,
  .panel-title {
    flex-direction: column;
    align-items: stretch;
  }

  .map-overlay {
    left: 12px;
    right: 12px;
    max-width: none;
  }
}
</style>
