<template>
  <nav class="menu">
    <div class="row row-main">
      <button class="menu-item" @click="handleRoute">路线选择</button>
      <button class="menu-item" @click="handleScenic">景点介绍</button>

      <div class="search-box">
        <input
          type="text"
          v-model="keyword"
          placeholder="搜索地点或提问..."
          @keyup.enter="handleSearch"
        >
        <button class="voice-record-btn" @click="toggleVoiceSearch" :class="{ recording: isRecording }">
          {{ isRecording ? '停止' : '语音' }}
        </button>
        <button class="search-btn" @click="handleSearch">搜索</button>
        <div class="ai-toggle" @click="toggleAI" :title="useAI ? 'AI增强已开启' : 'AI增强已关闭'">
          <span class="ai-icon">AI</span>
          <span class="ai-status" :class="{ active: useAI }"></span>
        </div>
      </div>
    </div>

    <div class="row row-feature">
      <div class="feature-box">
        <div class="feature-title">新生宿舍定位</div>
        <div class="feature-controls">
          <select v-model="selectedDormitoryId">
            <option value="">请选择宿舍</option>
            <option v-for="item in dormitoryOptions" :key="item.id" :value="String(item.id)">
              {{ item.name }}
            </option>
          </select>
          <button class="feature-btn dorm-btn" @click="handleDormitoryLocate">定位宿舍</button>
        </div>
      </div>

      <div class="feature-box">
        <div class="feature-title">家长停车场定位</div>
        <div class="feature-controls">
          <select v-model="selectedParkingId">
            <option value="">请选择停车场</option>
            <option v-for="item in parkingOptions" :key="item.id" :value="String(item.id)">
              {{ item.name }}
            </option>
          </select>
          <button class="feature-btn parking-btn" @click="handleParkingLocate">定位停车场</button>
        </div>
      </div>
    </div>

    <AIAnswerModal
      :visible="showAIAnswer"
      :question="currentQuestion"
      @close="showAIAnswer = false"
    />
  </nav>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { useCampusStore } from '@/store';
import { planRoute, addScenicMarkers, searchLocationByPoi } from '@/utils/mapUtils';
import { dormitoryAPI, parkingAPI, voiceAPI } from '@/api';
import AIAnswerModal from './AIAnswerModal.vue';

const campusStore = useCampusStore();

const keyword = ref('');
const isRecording = ref(false);
const useAI = ref(true);
const showAIAnswer = ref(false);
const currentQuestion = ref('');

const dormitoryOptions = ref([]);
const parkingOptions = ref([]);
const selectedDormitoryId = ref('');
const selectedParkingId = ref('');

let mediaRecorder = null;
let audioChunks = [];

const placeMarker = (point, infoHtml, zoom = 18) => {
  const { mapInstance, marker } = campusStore;
  if (!mapInstance) {
    throw new Error('地图未初始化');
  }

  if (marker) {
    mapInstance.removeOverlay(marker);
  }

  const mapPoint = point instanceof window.BMap.Point
    ? point
    : new window.BMap.Point(point.lng, point.lat);

  const nextMarker = new window.BMap.Marker(mapPoint);
  mapInstance.addOverlay(nextMarker);
  mapInstance.panTo(mapPoint);
  mapInstance.setZoom(zoom);
  campusStore.setMarker(nextMarker);

  if (infoHtml) {
    const infoWindow = new window.BMap.InfoWindow(infoHtml, { width: 300, height: 130 });
    nextMarker.openInfoWindow(infoWindow);
  }
};

const loadDropdownOptions = async () => {
  try {
    const [dormRes, parkRes] = await Promise.all([
      dormitoryAPI.getOptions(),
      parkingAPI.getOptions()
    ]);

    if (dormRes.success) {
      dormitoryOptions.value = dormRes.data || [];
    }
    if (parkRes.success) {
      parkingOptions.value = parkRes.data || [];
    }
  } catch (error) {
    console.error('加载下拉数据失败:', error);
  }
};

onMounted(async () => {
  await loadDropdownOptions();
});

const handleRoute = () => {
  const { mapInstance, mapConfig } = campusStore;
  if (!mapInstance) {
    alert('地图未初始化');
    return;
  }

  planRoute(
    mapInstance,
    mapConfig.center.lng,
    mapConfig.center.lat,
    mapConfig.center.lng + 0.01,
    mapConfig.center.lat + 0.01
  );
};

const handleScenic = () => {
  const { mapInstance, marker } = campusStore;
  if (!mapInstance) {
    alert('地图未初始化');
    return;
  }

  const scenicSpots = [
    { id: 's1', name: '图书馆', lat: 39.9042, lng: 116.4074, description: '校园中心图书馆' },
    { id: 's2', name: '教学楼', lat: 39.9052, lng: 116.4084, description: '主教学楼区域' },
    { id: 's3', name: '体育馆', lat: 39.9032, lng: 116.4064, description: '综合体育馆' }
  ];

  addScenicMarkers(mapInstance, scenicSpots, marker);
};

const handleSearch = async () => {
  const { mapInstance } = campusStore;
  if (!keyword.value.trim()) {
    alert('请输入搜索关键词');
    return;
  }

  const searchText = keyword.value.trim();

  if (useAI.value) {
    currentQuestion.value = searchText;
    showAIAnswer.value = true;
    return;
  }

  if (!mapInstance) {
    alert('地图未初始化');
    return;
  }

  try {
    const point = await searchLocationByPoi(mapInstance, searchText);
    placeMarker(
      point,
      `<div style="padding: 8px; line-height: 1.6;">
        <strong>搜索结果</strong><br/>
        ${searchText}<br/>
        纬度: ${point.lat.toFixed(6)}<br/>
        经度: ${point.lng.toFixed(6)}
      </div>`
    );
  } catch (error) {
    alert(`未找到地点：${searchText}`);
  }
};

const handleDormitoryLocate = () => {
  const { mapInstance, currentLocation } = campusStore;
  if (!mapInstance) {
    alert('地图未初始化');
    return;
  }

  if (!selectedDormitoryId.value) {
    alert('请先选择宿舍');
    return;
  }

  const dormitory = dormitoryOptions.value.find((item) => String(item.id) === selectedDormitoryId.value);
  if (!dormitory) {
    alert('宿舍数据不存在，请刷新页面重试');
    return;
  }

  const targetPoint = new window.BMap.Point(dormitory.longitude, dormitory.latitude);
  placeMarker(
    targetPoint,
    `<div style="padding: 8px; line-height: 1.6;">
      <strong>${dormitory.name}</strong><br/>
      区域：${dormitory.area || '未标注'}<br/>
      联系方式：${dormitory.contactPhone || '暂无'}<br/>
      ${dormitory.description || ''}
    </div>`
  );

  if (currentLocation) {
    planRoute(
      mapInstance,
      currentLocation.longitude,
      currentLocation.latitude,
      dormitory.longitude,
      dormitory.latitude
    );
  }
};

const handleParkingLocate = () => {
  const { mapInstance, currentLocation } = campusStore;
  if (!mapInstance) {
    alert('地图未初始化');
    return;
  }

  if (!selectedParkingId.value) {
    alert('请先选择停车场');
    return;
  }

  const parkingLot = parkingOptions.value.find((item) => String(item.id) === selectedParkingId.value);
  if (!parkingLot) {
    alert('停车场数据不存在，请刷新页面重试');
    return;
  }

  const targetPoint = new window.BMap.Point(parkingLot.longitude, parkingLot.latitude);
  placeMarker(
    targetPoint,
    `<div style="padding: 8px; line-height: 1.6;">
      <strong>${parkingLot.name}</strong><br/>
      空余车位：${parkingLot.availableSpaces}/${parkingLot.totalSpaces}<br/>
      收费：${parkingLot.fee || '未标注'}<br/>
      ${parkingLot.description || ''}
    </div>`
  );

  if (currentLocation) {
    planRoute(
      mapInstance,
      currentLocation.longitude,
      currentLocation.latitude,
      parkingLot.longitude,
      parkingLot.latitude
    );
  }
};

const toggleAI = () => {
  useAI.value = !useAI.value;
  alert(`AI增强${useAI.value ? '已开启' : '已关闭'}`);
};

const toggleVoiceSearch = async () => {
  if (isRecording.value) {
    stopRecording();
  } else {
    await startRecording();
  }
};

const startRecording = async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder = new MediaRecorder(stream);
    audioChunks = [];

    mediaRecorder.ondataavailable = (event) => {
      audioChunks.push(event.data);
    };

    mediaRecorder.onstop = async () => {
      const audioBlob = new Blob(audioChunks, { type: 'audio/wav' });
      await recognizeSpeech(audioBlob);
      stream.getTracks().forEach((track) => track.stop());
    };

    mediaRecorder.start();
    isRecording.value = true;
  } catch (error) {
    alert(`无法访问麦克风：${error.message}`);
  }
};

const stopRecording = () => {
  if (mediaRecorder && isRecording.value) {
    mediaRecorder.stop();
    isRecording.value = false;
  }
};

const recognizeSpeech = async (audioBlob) => {
  try {
    const result = await voiceAPI.speechToText(audioBlob);
    if (result.success) {
      keyword.value = result.data.text;
      alert(`识别结果：${result.data.text}`);
    } else {
      alert(`语音识别失败：${result.error}`);
    }
  } catch (error) {
    alert(`语音识别失败：${error.message}`);
  }
};
</script>

<style scoped>
.menu {
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: white;
  padding: 12px 15px;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.1);
}

.row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.row-main {
  justify-content: space-between;
}

.row-feature {
  justify-content: space-between;
}

.menu-item {
  padding: 10px 20px;
  background: #667eea;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 600;
}

.menu-item:hover {
  background: #5a6fd6;
}

.search-box {
  display: flex;
  align-items: center;
  gap: 0;
  flex-wrap: wrap;
}

.search-box input {
  padding: 10px 12px;
  border: 2px solid #ddd;
  border-radius: 8px 0 0 8px;
  font-size: 14px;
  min-width: 260px;
}

.search-box input:focus {
  outline: none;
  border-color: #667eea;
}

.voice-record-btn,
.search-btn {
  padding: 10px 12px;
  border: none;
  cursor: pointer;
  font-size: 13px;
  font-weight: 600;
  color: white;
}

.voice-record-btn {
  background: #2ed573;
}

.voice-record-btn.recording {
  background: #ff4757;
}

.search-btn {
  background: #667eea;
}

.search-btn:hover {
  background: #5a6fd6;
}

.ai-toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  background: #f8f9fa;
  border: 2px solid #ddd;
  border-radius: 0 8px 8px 0;
  cursor: pointer;
  margin-left: -2px;
}

.ai-icon {
  font-size: 12px;
  font-weight: 700;
  color: #333;
}

.ai-status {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #ccc;
}

.ai-status.active {
  background: #2ed573;
  box-shadow: 0 0 8px rgba(46, 213, 115, 0.5);
}

.feature-box {
  flex: 1;
  min-width: 300px;
  background: #f9fafc;
  border: 1px solid #e8ebf3;
  border-radius: 10px;
  padding: 10px;
}

.feature-title {
  font-size: 13px;
  font-weight: 700;
  color: #333;
  margin-bottom: 8px;
}

.feature-controls {
  display: flex;
  gap: 8px;
}

.feature-controls select {
  flex: 1;
  padding: 9px 10px;
  border: 2px solid #ddd;
  border-radius: 8px;
  background: #fff;
  font-size: 13px;
}

.feature-btn {
  padding: 9px 12px;
  border: none;
  border-radius: 8px;
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.dorm-btn {
  background: #20bf6b;
}

.dorm-btn:hover {
  background: #1aa35a;
}

.parking-btn {
  background: #ff9f43;
}

.parking-btn:hover {
  background: #f08c2f;
}

@media (max-width: 768px) {
  .search-box input {
    min-width: 200px;
    width: 100%;
    border-radius: 8px;
  }

  .voice-record-btn,
  .search-btn,
  .ai-toggle {
    border-radius: 8px;
    margin-left: 0;
  }

  .feature-box {
    min-width: 100%;
  }
}
</style>
