<template>
  <div class="campus-guide">
    <!-- 头部 -->
    <Header />
    <!-- 导航菜单 -->
    <NavMenu />
    <!-- 地图容器 -->
    <div class="map-container">
      <div id="map" ref="mapRef"></div>
      <!-- 附近景点面板 -->
      <NearbyPanel />
      <button class="location-btn" @click="handleLocation">📍 定位</button>
      <!-- 评论按钮 -->
      <button class="comment-btn" @click="toggleCommentPanel">💬 评论</button>
      <!-- 右侧设置菜单 -->
      <SettingsMenu />
      <!-- 评论面板 -->
      <CommentPanel />
      <!-- 语音弹窗 -->
      <VoiceModal />
      <!-- 3D虚拟导游 -->
      <VirtualGuide3D />
    </div>
    <!-- 退出按钮 -->
    <ExitButton />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useCampusStore } from '@/store';
import { initMap, getCurrentLocation } from '@/utils/mapUtils';
import Header from '@/components/Header.vue';
import NavMenu from '@/components/NavMenu.vue';
import NearbyPanel from '@/components/NearbyPanel.vue';
import SettingsMenu from '@/components/SettingsMenu.vue';
import CommentPanel from '@/components/CommentPanel.vue';
import VoiceModal from '@/components/VoiceModal.vue';
import VirtualGuide3D from '@/components/VirtualGuide3D.vue';
import ExitButton from '@/components/ExitButton.vue';

const mapRef = ref(null);
const campusStore = useCampusStore();

// 初始化地图
onMounted(() => {
  try {
    const { mapConfig } = campusStore;
    const map = initMap('map', mapConfig.center.lat, mapConfig.center.lng, mapConfig.zoom);
    campusStore.setMapInstance(map);
  } catch (err) {
    alert(err.message);
  }
});

// 定位功能
const handleLocation = async () => {
  const { mapInstance } = campusStore;
  if (!mapInstance) return alert('地图未初始化！');
  try {
    const point = await getCurrentLocation(mapInstance);

    // 保存当前位置到 store
    campusStore.setCurrentLocation({
      latitude: point.lat,
      longitude: point.lng
    });

    // 更新标记点
    if (campusStore.marker) {
      mapInstance.removeOverlay(campusStore.marker);
    }
    const marker = new window.BMap.Marker(point);
    mapInstance.addOverlay(marker);
    mapInstance.panTo(point);
    campusStore.setMarker(marker);
    // 显示信息窗口
    const infoWindow = new window.BMap.InfoWindow(
      `📍 当前位置<br>纬度：${point.lat}<br>经度：${point.lng}`,
      { width: 200, height: 100 }
    );
    marker.openInfoWindow(infoWindow);
  } catch (err) {
    alert(err.message);
  }
};

// 切换评论面板
const toggleCommentPanel = () => {
  campusStore.setCommentPanelVisible(!campusStore.commentPanelVisible);
};
</script>

<style scoped>
.campus-guide {
  height: 100vh;
  display: flex;
  flex-direction: column;
}

.map-container {
  flex: 1;
  position: relative;
  background: #e0e0e0;
}

#map {
  width: 100%;
  height: 100%;
}

.location-btn {
  position: absolute;
  right: 20px;
  top: 20px;
  padding: 10px 15px;
  background: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  z-index: 100;
  font-size: 14px;
  font-weight: 600;
  transition: all 0.3s ease;
}

.location-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.comment-btn {
  position: absolute;
  right: 20px;
  top: 70px;
  padding: 10px 15px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
  z-index: 100;
  font-size: 14px;
  font-weight: 600;
  transition: all 0.3s ease;
}

.comment-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}
</style>