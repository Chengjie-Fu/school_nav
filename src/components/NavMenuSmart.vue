<template>
  <nav class="menu">
    <button class="menu-item" @click="handleRoute">路线选择</button>
    <button class="menu-item" @click="handleScenic">景点介绍</button>

    <div class="search-box">
      <input
        type="text"
        v-model="keyword"
        placeholder="输入地点，例如：图书馆 / 教学楼"
        @keyup.enter="handleSearch"
      />

      <button class="voice-record-btn" @click="toggleVoiceSearch" :class="{ recording: isRecording }">
        {{ isRecording ? '停止' : '语音' }}
      </button>
      <button class="search-btn" @click="handleSearch">位置搜索</button>
      <button class="parking-btn" @click="handleParkingSearch">车位查找</button>
      <button class="ai-btn" @click="handleAskAI">AI问答</button>
    </div>

    <AIAnswerModal
      :visible="showAIAnswer"
      :question="currentQuestion"
      @close="showAIAnswer = false"
    />
  </nav>
</template>

<script setup>
import { ref } from 'vue';
import { useCampusStore } from '@/store';
import { planRoute, addScenicMarkers, searchLocationByPoi } from '@/utils/mapUtils';
import { parkingAPI } from '@/api';
import AIAnswerModal from './AIAnswerModal.vue';

const keyword = ref('');
const isRecording = ref(false);
const showAIAnswer = ref(false);
const currentQuestion = ref('');

const campusStore = useCampusStore();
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

  const mapPoint = point instanceof window.BMap.Point ? point : new window.BMap.Point(point.lng, point.lat);
  const nextMarker = new window.BMap.Marker(mapPoint);
  mapInstance.addOverlay(nextMarker);
  mapInstance.panTo(mapPoint);
  mapInstance.setZoom(zoom);
  campusStore.setMarker(nextMarker);

  if (infoHtml) {
    const infoWindow = new window.BMap.InfoWindow(infoHtml, { width: 280, height: 120 });
    nextMarker.openInfoWindow(infoWindow);
  }
};

// Existing demo route capability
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

// Existing demo scenic markers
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

// Location search for freshmen/parents
const handleSearch = async () => {
  const { mapInstance } = campusStore;
  const searchText = keyword.value.trim();

  if (!mapInstance) {
    alert('地图未初始化');
    return;
  }
  if (!searchText) {
    alert('请输入要查找的地点');
    return;
  }

  try {
    const point = await searchLocationByPoi(mapInstance, searchText);
    placeMarker(
      point,
      `<div style="padding: 8px;">
        <strong>位置搜索结果</strong><br/>
        ${searchText}<br/>
        纬度: ${point.lat.toFixed(6)}<br/>
        经度: ${point.lng.toFixed(6)}
      </div>`
    );
  } catch (error) {
    alert(`未找到地点：${searchText}`);
    console.error(error);
  }
};

// Parking lot recommendation by destination (or current location fallback)
const handleParkingSearch = async () => {
  const { mapInstance, currentLocation } = campusStore;
  if (!mapInstance) {
    alert('地图未初始化');
    return;
  }

  const query = keyword.value.trim();
  let refPoint = null;
  let refName = '当前位置';

  try {
    if (query) {
      const destination = await searchLocationByPoi(mapInstance, query);
      refPoint = { latitude: destination.lat, longitude: destination.lng };
      refName = query;
    } else if (currentLocation) {
      refPoint = {
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude
      };
    }

    if (!refPoint) {
      alert('请先输入目的地，或点击定位后再查找车位');
      return;
    }

    const response = await parkingAPI.getNearby(refPoint.latitude, refPoint.longitude, 5);
    if (!response.success || !response.data?.length) {
      alert('暂未查询到可用停车场');
      return;
    }

    const best = response.data[0];
    const bestPoint = new window.BMap.Point(best.longitude, best.latitude);
    const topList = response.data
      .slice(0, 3)
      .map(
        (item, index) =>
          `${index + 1}. ${item.name}（空位 ${item.availableSpaces}/${item.totalSpaces}，${item.distanceMeters}m）`
      )
      .join('<br/>');

    placeMarker(
      bestPoint,
      `<div style="padding: 8px;">
        <strong>推荐停车场：${best.name}</strong><br/>
        空余车位：${best.availableSpaces}/${best.totalSpaces}<br/>
        距离参考点：${best.distanceMeters}m<br/>
        收费：${best.fee}<hr style="margin:6px 0;"/>
        <strong>附近车位候选</strong><br/>${topList}
      </div>`
    );

    planRoute(
      mapInstance,
      refPoint.longitude,
      refPoint.latitude,
      best.longitude,
      best.latitude
    );

    alert(`已为“${refName}”推荐最近停车场：${best.name}`);
  } catch (error) {
    alert('车位查找失败，请稍后重试');
    console.error(error);
  }
};

const handleAskAI = () => {
  const searchText = keyword.value.trim();
  if (!searchText) {
    alert('请输入问题');
    return;
  }

  currentQuestion.value = searchText;
  showAIAnswer.value = true;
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
    const formData = new FormData();
    formData.append('audio', audioBlob, 'recording.wav');

    const response = await fetch('http://localhost:3000/api/voice/speech-to-text', {
      method: 'POST',
      body: formData
    });

    const result = await response.json();
    if (result.success) {
      keyword.value = result.data.text;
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
  justify-content: space-around;
  align-items: center;
  gap: 12px;
  background: white;
  padding: 12px 15px;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.1);
  flex-wrap: wrap;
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
  transition: background 0.2s;
}

.menu-item:hover {
  background: #5a6fd6;
}

.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.search-box input {
  padding: 10px 12px;
  border: 2px solid #ddd;
  border-radius: 8px;
  font-size: 14px;
  min-width: 260px;
}

.search-box input:focus {
  outline: none;
  border-color: #667eea;
}

.voice-record-btn,
.search-btn,
.parking-btn,
.ai-btn {
  padding: 10px 12px;
  border: none;
  border-radius: 8px;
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

.parking-btn {
  background: #ff9f43;
}

.ai-btn {
  background: #764ba2;
}

.search-btn:hover {
  background: #5a6fd6;
}

.parking-btn:hover {
  background: #f08c2f;
}

.ai-btn:hover {
  background: #693f94;
}
</style>
