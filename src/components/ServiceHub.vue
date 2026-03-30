<template>
  <div class="service-hub">
    <button class="service-btn" type="button" @click="toggleOpen" :class="{ active: open }">
      服务
    </button>

    <transition name="panel">
      <div v-if="open" class="service-panel">
        <div class="panel-head">
          <div>
            <p class="eyebrow">Service Hub</p>
            <h4>校园服务入口</h4>
          </div>
          <button class="close-btn" type="button" @click="open = false">关闭</button>
        </div>

        <div class="service-tabs">
          <button
            v-for="item in entries"
            :key="item.type"
            type="button"
            class="service-tab"
            :class="{ active: activeType === item.type }"
            @click="switchType(item.type)"
          >
            {{ item.label }}
          </button>
        </div>

        <input
          v-model.trim="keyword"
          type="text"
          class="service-input"
          :placeholder="placeholder"
          @keyup.enter="runSearch"
        />

        <button class="search-btn" type="button" @click="runSearch">查询服务</button>

        <div class="result-list">
          <button
            v-for="item in results"
            :key="`${item.type}-${item.id}`"
            type="button"
            class="result-item"
            @click="$emit('focus', item)"
          >
            <strong>{{ item.name }}</strong>
            <span>{{ item.subtitle || item.description || '点击定位到地图' }}</span>
          </button>

          <div v-if="!results.length" class="empty-state">
            <p>{{ emptyText }}</p>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue';
import { servicesAPI } from '@/api/client';

const emit = defineEmits(['focus']);

const open = ref(false);
const keyword = ref('');
const activeType = ref('parking');
const results = ref([]);
const entries = ref([
  { type: 'parking', label: '停车场' },
  { type: 'dormitory', label: '宿舍' }
]);

const placeholder = computed(() =>
  activeType.value === 'parking' ? '搜索停车场、车位、入口' : '搜索宿舍名、区域、宿管信息'
);

const emptyText = computed(() =>
  keyword.value
    ? '当前关键词没有匹配结果，可以换个说法再试。'
    : '输入关键词后即可检索，未来也能继续接入更多校园服务。'
);

async function loadQuickAccess() {
  try {
    const response = await servicesAPI.getQuickAccess();
    if (response.success && Array.isArray(response.data) && response.data.length) {
      entries.value = response.data.map((item) => ({
        type: item.type,
        label: item.label
      }));
      if (!entries.value.find((item) => item.type === activeType.value)) {
        activeType.value = entries.value[0].type;
      }
    }
  } catch (error) {
    console.error('加载服务入口失败', error);
  }
}

async function runSearch() {
  try {
    const response = await servicesAPI.search({
      keyword: keyword.value,
      type: activeType.value,
      limit: 8
    });

    if (response.success) {
      results.value = response.data?.[activeType.value] || [];
    }
  } catch (error) {
    console.error('服务查询失败', error);
    results.value = [];
  }
}

function switchType(type) {
  activeType.value = type;
  runSearch();
}

function toggleOpen() {
  open.value = !open.value;
  if (open.value && !results.value.length) {
    runSearch();
  }
}

onMounted(loadQuickAccess);
</script>

<style scoped>
.service-hub {
  position: fixed;
  right: 24px;
  top: 120px;
  z-index: 40;
}

.service-btn {
  border: none;
  border-radius: 999px;
  padding: 0.95rem 1.2rem;
  background: linear-gradient(135deg, #2e7d6d, #58a493);
  color: #fffef7;
  font: inherit;
  font-weight: 800;
  letter-spacing: 0.04em;
  cursor: pointer;
  box-shadow: 0 16px 34px rgba(46, 125, 109, 0.28);
}

.service-btn.active {
  transform: translateY(-2px);
}

.service-panel {
  margin-top: 0.8rem;
  width: min(320px, calc(100vw - 32px));
  padding: 1rem;
  border-radius: 24px;
  background: rgba(250, 255, 252, 0.98);
  border: 1px solid rgba(46, 125, 109, 0.14);
  box-shadow: 0 24px 46px rgba(34, 94, 81, 0.22);
}

.panel-head {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  align-items: flex-start;
}

.eyebrow {
  margin: 0 0 0.35rem;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  font-size: 0.7rem;
  color: #2e7d6d;
}

.panel-head h4 {
  margin: 0;
  color: #13332c;
}

.close-btn,
.search-btn,
.service-tab {
  border: none;
  font: inherit;
  cursor: pointer;
}

.close-btn {
  border-radius: 999px;
  padding: 0.65rem 0.9rem;
  background: rgba(46, 125, 109, 0.1);
  color: #25685a;
  font-weight: 700;
}

.service-tabs {
  display: flex;
  gap: 0.5rem;
  margin-top: 0.9rem;
}

.service-tab {
  flex: 1;
  border-radius: 999px;
  padding: 0.7rem 0.8rem;
  background: rgba(46, 125, 109, 0.08);
  color: #25685a;
  font-weight: 700;
}

.service-tab.active {
  background: #2e7d6d;
  color: #fffef7;
}

.service-input {
  width: 100%;
  margin-top: 0.85rem;
  border: 1px solid rgba(37, 104, 90, 0.16);
  border-radius: 16px;
  padding: 0.85rem 1rem;
  font: inherit;
  color: #18332f;
}

.search-btn {
  width: 100%;
  margin-top: 0.75rem;
  border-radius: 16px;
  padding: 0.85rem 1rem;
  background: #c46c3a;
  color: #fff9f0;
  font-weight: 800;
}

.result-list {
  margin-top: 0.9rem;
  display: grid;
  gap: 0.65rem;
  max-height: 300px;
  overflow: auto;
}

.result-item,
.empty-state {
  border-radius: 18px;
  padding: 0.85rem 0.95rem;
  background: rgba(255, 255, 255, 0.94);
}

.result-item {
  border: none;
  text-align: left;
  display: grid;
  gap: 0.2rem;
  color: #17322d;
  cursor: pointer;
}

.result-item span,
.empty-state {
  color: #64837b;
  line-height: 1.6;
}

.panel-enter-active,
.panel-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.panel-enter-from,
.panel-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
