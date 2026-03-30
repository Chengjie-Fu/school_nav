<template>
  <div>
    <div class="overlay" :class="{ show: campusStore.voiceModalVisible }" @click="campusStore.closeAllPanels"></div>
    <div class="voice-modal" :class="{ show: campusStore.voiceModalVisible }">
      <h3 style="margin-bottom: 20px;">🎤 语音导览设置</h3>
      <div
        class="voice-option"
        :class="{ active: campusStore.currentVoice === 'zh-CN' }"
        @click="selectVoice('zh-CN')"
      >
        🇨🇳 中文普通话
      </div>
      <div
        class="voice-option"
        :class="{ active: campusStore.currentVoice === 'zh-HK' }"
        @click="selectVoice('zh-HK')"
      >
        🇭🇰 粤语
      </div>
      <div
        class="voice-option"
        :class="{ active: campusStore.currentVoice === 'en-US' }"
        @click="selectVoice('en-US')"
      >
        🇺🇸 English
      </div>
      <button class="submit-btn" style="margin-top: 20px;" @click="campusStore.closeAllPanels">确定</button>
    </div>
  </div>
</template>

<script setup>
import { useCampusStore } from '@/store';

const campusStore = useCampusStore();

// 选择语音
const selectVoice = (voice) => {
  campusStore.setCurrentVoice(voice);
  const voiceText = {
    'zh-CN': '中文普通话',
    'zh-HK': '粤语',
    'en-US': 'English'
  };
  alert(`已选择语音：${voiceText[voice]}`);
};
</script>

<style scoped>
.voice-modal {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: white;
  padding: 30px;
  border-radius: 10px;
  box-shadow: 0 4px 30px rgba(0, 0, 0, 0.2);
  z-index: 1000;
  display: none;
}

.voice-modal.show {
  display: block;
}

.voice-option {
  padding: 15px 30px;
  margin: 10px 0;
  background: #f8f9fa;
  border-radius: 5px;
  cursor: pointer;
  transition: all 0.3s;
}

.voice-option:hover {
  background: #667eea;
  color: white;
}

.voice-option.active {
  background: #667eea;
  color: white;
}

.overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.5);
  z-index: 999;
  display: none;
}

.overlay.show {
  display: block;
}

.submit-btn {
  padding: 12px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: 16px;
  transition: opacity 0.3s;
  width: 100%;
}

.submit-btn:hover {
  opacity: 0.9;
}
</style>
