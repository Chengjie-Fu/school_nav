<template>
  <div class="nearby-panel" :class="{ collapsed: isCollapsed }">
    <div class="panel-header" @click="togglePanel">
      <h3>{{ isCollapsed ? '📍' : '📍 附近景点' }}</h3>
      <button class="toggle-btn">{{ isCollapsed ? '▶' : '◀' }}</button>
    </div>

    <div v-if="!isCollapsed" class="panel-content">
      <!-- 加载状态 -->
      <div v-if="loading" class="loading">
        <p>正在加载...</p>
      </div>

      <!-- 未定位提示 -->
      <div v-else-if="!hasLocation" class="no-location">
        <p>📍 请先点击定位按钮</p>
        <p class="hint">获取您的位置后将显示附近景点</p>
      </div>

      <!-- 景点列表 -->
      <div v-else-if="attractions.length > 0" class="attractions-list">
        <div
          v-for="item in attractions"
          :key="item.id"
          class="attraction-item"
          @click="selectAttraction(item)"
        >
          <div class="attraction-icon">{{ getCategoryIcon(item.category) }}</div>
          <div class="attraction-info">
            <h4>{{ item.name }}</h4>
            <p class="category">{{ item.category }}</p>
            <p class="distance">距离: {{ item.distance.toFixed(2) }} km</p>
          </div>
        </div>
      </div>

      <!-- 无景点提示 -->
      <div v-else class="no-data">
        <p>暂无附近景点</p>
      </div>

      <!-- 刷新按钮 -->
      <button v-if="hasLocation" @click="refreshAttractions" class="btn-refresh">
        🔄 刷新
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';
import { useCampusStore } from '@/store';
import { recommendationAPI } from '@/api';

const campusStore = useCampusStore();
const isCollapsed = ref(false);
const loading = ref(false);
const attractions = ref([]);
const hasLocation = ref(false);

// 加载附近景点
const loadNearbyAttractions = async (lat, lng) => {
  loading.value = true;
  try {
    const result = await recommendationAPI.getNearby(lat, lng, 5);
    if (result.success) {
      attractions.value = result.data;
      campusStore.setNearbyAttractions(result.data);
    }
  } catch (error) {
    console.error('加载附近景点失败:', error);
  } finally {
    loading.value = false;
  }
};

// 监听当前位置变化
watch(() => campusStore.currentLocation, async (newLocation) => {
  if (newLocation) {
    hasLocation.value = true;
    await loadNearbyAttractions(newLocation.latitude, newLocation.longitude);
  }
}, { immediate: true });

// 刷新景点
const refreshAttractions = async () => {
  if (campusStore.currentLocation) {
    await loadNearbyAttractions(
      campusStore.currentLocation.latitude,
      campusStore.currentLocation.longitude
    );
  }
};

// 切换面板展开/收起
const togglePanel = () => {
  isCollapsed.value = !isCollapsed.value;
};

// 选择景点
const selectAttraction = (item) => {
  const { mapInstance } = campusStore;
  if (!mapInstance) return;

  // 移动地图到景点位置
  const point = new window.BMap.Point(item.longitude, item.latitude);
  mapInstance.panTo(point);

  // 添加标记
  if (campusStore.marker) {
    mapInstance.removeOverlay(campusStore.marker);
  }
  const marker = new window.BMap.Marker(point);
  mapInstance.addOverlay(marker);
  campusStore.setMarker(marker);

  // 显示信息窗口
  const infoWindow = new window.BMap.InfoWindow(
    `<div style="padding: 10px;">
      <h3 style="margin: 0 0 10px 0;">${item.name}</h3>
      <p style="margin: 5px 0;"><strong>分类:</strong> ${item.category}</p>
      <p style="margin: 5px 0;"><strong>距离:</strong> ${item.distance.toFixed(2)} km</p>
      <p style="margin: 5px 0;">${item.description || '暂无描述'}</p>
    </div>`,
    { width: 250, height: 150 }
  );
  marker.openInfoWindow(infoWindow);
};

// 获取分类图标
const getCategoryIcon = (category) => {
  const icons = {
    '学习': '📚',
    '运动': '⚽',
    '餐饮': '🍽️',
    '景观': '🌳',
    '其他': '📍'
  };
  return icons[category] || '📍';
};
</script>

<style scoped>
.nearby-panel {
  position: absolute;
  left: 20px;
  top: 80px;
  width: 320px;
  background: white;
  border-radius: 10px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
  z-index: 100;
  transition: width 0.3s, left 0.3s;
}

.nearby-panel.collapsed {
  width: 60px;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-radius: 10px 10px 0 0;
  cursor: pointer;
  user-select: none;
}

.panel-header h3 {
  margin: 0;
  font-size: 16px;
}

.toggle-btn {
  background: rgba(255, 255, 255, 0.2);
  border: none;
  color: white;
  padding: 5px 10px;
  border-radius: 5px;
  cursor: pointer;
  font-size: 12px;
}

.panel-content {
  padding: 15px;
  max-height: 500px;
  overflow-y: auto;
}

.loading, .no-location, .no-data {
  text-align: center;
  padding: 30px 20px;
  color: #666;
}

.hint {
  font-size: 12px;
  color: #999;
  margin-top: 10px;
}

.attractions-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.attraction-item {
  display: flex;
  gap: 12px;
  padding: 12px;
  background: #f8f9fa;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
}

.attraction-item:hover {
  background: #e9ecef;
  transform: translateX(5px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.attraction-icon {
  font-size: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.attraction-info {
  flex: 1;
}

.attraction-info h4 {
  margin: 0 0 5px 0;
  font-size: 14px;
  color: #333;
}

.attraction-info p {
  margin: 3px 0;
  font-size: 12px;
  color: #666;
}

.category {
  display: inline-block;
  padding: 2px 8px;
  background: #667eea;
  color: white;
  border-radius: 3px;
  font-size: 11px;
}

.distance {
  color: #ff6b6b !important;
  font-weight: bold;
}

.btn-refresh {
  width: 100%;
  margin-top: 15px;
  padding: 10px;
  background: #48dbfb;
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: 14px;
  transition: background 0.3s;
}

.btn-refresh:hover {
  background: #0abde3;
}

/* 滚动条样式 */
.panel-content::-webkit-scrollbar {
  width: 6px;
}

.panel-content::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

.panel-content::-webkit-scrollbar-thumb {
  background: #888;
  border-radius: 3px;
}

.panel-content::-webkit-scrollbar-thumb:hover {
  background: #555;
}
</style>
