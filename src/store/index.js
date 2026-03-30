
import { defineStore } from 'pinia';

export const useCampusStore = defineStore('campus', {
  state: () => ({
    // 地图配置
    mapConfig: {
      center: { lat: 39.9042, lng: 116.4074 },
      zoom: 15
    },
    // 地图实例和标记点
    mapInstance: null,
    marker: null,
    // 景点数据
    attractions: [],
    nearbyAttractions: [],
    currentLocation: null,
    // 评论数据
    comments: [
      { user: '张三', time: '2024-01-15 10:30', content: '校园导览很实用，找地方方便多了！' },
      { user: '李四', time: '2024-01-15 14:20', content: '希望能增加更多景点的详细介绍。' },
      { user: '王五', time: '2024-01-16 09:15', content: '界面设计很美观，使用体验不错。' }
    ],
    // 语音设置
    currentVoice: 'zh-CN',
    selectedVoiceType: 0, // 百度语音发音人：0-女声 1-男声 3-度逍遥 4-度丫丫 等
    voiceSpeed: 5, // 语速 0-15
    voicePitch: 5, // 音调 0-15
    // 用户设置
    fontSize: 16, // 字体大小
    volume: 50, // 声音大小 (0-100)
    // 面板显隐状态
    settingsPanelVisible: false,
    voiceModalVisible: false,
    commentPanelVisible: false
  }),
  actions: {
    // 设置地图实例
    setMapInstance(map) {
      this.mapInstance = map;
    },
    // 设置标记点
    setMarker(marker) {
      this.marker = marker;
    },
    // 设置景点列表
    setAttractions(attractions) {
      this.attractions = attractions;
    },
    // 设置附近景点
    setNearbyAttractions(attractions) {
      this.nearbyAttractions = attractions;
    },
    // 设置当前位置
    setCurrentLocation(location) {
      this.currentLocation = location;
    },
    // 添加评论
    addComment(content) {
      const now = new Date();
      const timeStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      this.comments.unshift({
        user: '访客',
        time: timeStr,
        content: content
      });
    },
    // 设置当前语音
    setCurrentVoice(voice) {
      this.currentVoice = voice;
    },
    // 设置语音类型
    setVoiceType(type) {
      this.selectedVoiceType = type;
    },
    // 设置语速
    setVoiceSpeed(speed) {
      this.voiceSpeed = speed;
    },
    // 设置音调
    setVoicePitch(pitch) {
      this.voicePitch = pitch;
    },
    // 设置字体大小
    setFontSize(size) {
      this.fontSize = size;
    },
    // 设置声音大小
    setVolume(volume) {
      this.volume = volume;
    },
    // 切换设置面板显隐
    toggleSettingsPanel() {
      this.settingsPanelVisible = !this.settingsPanelVisible;
    },
    // 显示/隐藏语音弹窗
    setVoiceModalVisible(visible) {
      this.voiceModalVisible = visible;
      this.settingsPanelVisible = false;
    },
    // 显示/隐藏评论面板
    setCommentPanelVisible(visible) {
      this.commentPanelVisible = visible;
      this.settingsPanelVisible = false;
    },
    // 关闭所有面板
    closeAllPanels() {
      this.voiceModalVisible = false;
      this.settingsPanelVisible = false;
    }
  }
});