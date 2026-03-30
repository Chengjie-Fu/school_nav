<template>
  <div class="settings-wrapper">
    <button class="right-menu-btn" @click="campusStore.toggleSettingsPanel" title="设置">⚙️</button>
    <div class="settings-panel" :class="{ show: campusStore.settingsPanelVisible }">
      <div class="settings-title">⚙️ 设置</div>

      <!-- 语音选择 -->
      <div class="settings-section">
        <div class="section-label">🎤 语音选择</div>
        <select v-model="selectedVoice" @change="onVoiceChange" class="voice-select">
          <option value="0">普通女声（温柔）</option>
          <option value="1">普通男声（沉稳）</option>
          <option value="3">度逍遥（情感男声）</option>
          <option value="4">度丫丫（情感女声）</option>
          <option value="5">度小娇（甜美女声）</option>
          <option value="103">度米朵（女童声）</option>
          <option value="106">度博文（磁性男声）</option>
          <option value="110">度小童（男童声）</option>
          <option value="111">度小萌（活泼女声）</option>
          <option value="118">度小鹿（清新女声）</option>
        </select>
        <button class="test-voice-btn" @click="testVoice" :disabled="isTesting">
          {{ isTesting ? '⏳ 测试中...' : '🔊 试听' }}
        </button>
      </div>

      <!-- 语速调节 -->
      <div class="settings-section">
        <div class="section-label">⚡ 语速</div>
        <div class="slider-row">
          <span class="slider-min">慢</span>
          <input
            type="range"
            min="0"
            max="15"
            step="1"
            v-model="voiceSpeed"
            @input="onVoiceSpeedChange"
            class="slider"
          />
          <span class="slider-max">快</span>
          <span class="slider-value">{{ voiceSpeed }}</span>
        </div>
      </div>

      <!-- 音调调节 -->
      <div class="settings-section">
        <div class="section-label">🎵 音调</div>
        <div class="slider-row">
          <span class="slider-min">低</span>
          <input
            type="range"
            min="0"
            max="15"
            step="1"
            v-model="voicePitch"
            @input="onVoicePitchChange"
            class="slider"
          />
          <span class="slider-max">高</span>
          <span class="slider-value">{{ voicePitch }}</span>
        </div>
      </div>

      <!-- 字体大小 -->
      <div class="settings-section">
        <div class="section-label">🔤 字体大小</div>
        <div class="slider-row">
          <span class="slider-min">小</span>
          <input
            type="range"
            min="12"
            max="24"
            step="1"
            v-model="fontSize"
            @input="onFontSizeChange"
            class="slider"
          />
          <span class="slider-max">大</span>
          <span class="slider-value">{{ fontSize }}px</span>
        </div>
      </div>

      <!-- 声音大小 -->
      <div class="settings-section">
        <div class="section-label">🔊 音量</div>
        <div class="slider-row">
          <span class="slider-min">🔇</span>
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            v-model="volume"
            @input="onVolumeChange"
            class="slider"
          />
          <span class="slider-max">🔊</span>
          <span class="slider-value">{{ volume }}%</span>
        </div>
      </div>

      <!-- 重置按钮 -->
      <button class="reset-btn" @click="resetSettings">
        🔄 恢复默认
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useCampusStore } from '@/store';

const campusStore = useCampusStore();

// 本地状态
const selectedVoice = ref(campusStore.selectedVoiceType);
const voiceSpeed = ref(campusStore.voiceSpeed);
const voicePitch = ref(campusStore.voicePitch);
const fontSize = ref(campusStore.fontSize);
const volume = ref(campusStore.volume);
const isTesting = ref(false);

// 语音选择改变
const onVoiceChange = () => {
  campusStore.setVoiceType(Number(selectedVoice.value));
};

// 语速改变
const onVoiceSpeedChange = () => {
  campusStore.setVoiceSpeed(Number(voiceSpeed.value));
};

// 音调改变
const onVoicePitchChange = () => {
  campusStore.setVoicePitch(Number(voicePitch.value));
};

// 字体大小改变
const onFontSizeChange = () => {
  const size = Number(fontSize.value);
  campusStore.setFontSize(size);
  // 应用到全局
  document.documentElement.style.setProperty('--app-font-size', `${size}px`);
  document.body.style.fontSize = `${size}px`;
};

// 音量改变
const onVolumeChange = () => {
  campusStore.setVolume(Number(volume.value));
};

// 试听语音
const testVoice = async () => {
  isTesting.value = true;

  try {
    const response = await fetch('http://localhost:3000/api/voice/text-to-speech', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: '你好，这是语音试听测试。欢迎使用校园智慧导览系统。',
        voice: selectedVoice.value,
        speed: voiceSpeed.value,
        pitch: voicePitch.value,
        volume: Math.round(volume.value / 100 * 15)
      })
    });

    const result = await response.json();

    if (result.success) {
      const audio = new Audio('http://localhost:3000' + result.data.audioUrl);
      audio.volume = volume.value / 100;
      await audio.play();
    } else {
      alert('试听失败：' + result.error);
    }
  } catch (error) {
    alert('试听失败：' + error.message);
  } finally {
    isTesting.value = false;
  }
};

// 重置设置
const resetSettings = () => {
  selectedVoice.value = 0;
  voiceSpeed.value = 5;
  voicePitch.value = 5;
  fontSize.value = 16;
  volume.value = 50;

  campusStore.setVoiceType(0);
  campusStore.setVoiceSpeed(5);
  campusStore.setVoicePitch(5);
  campusStore.setFontSize(16);
  campusStore.setVolume(50);

  document.documentElement.style.setProperty('--app-font-size', '16px');
  document.body.style.fontSize = '16px';

  alert('✅ 已恢复默认设置');
};

// 初始化时应用字体大小
onMounted(() => {
  document.documentElement.style.setProperty('--app-font-size', `${fontSize.value}px`);
  document.body.style.fontSize = `${fontSize.value}px`;
});
</script>

<style scoped>
.right-menu-btn {
  position: absolute;
  right: 20px;
  top: 50%;
  transform: translateY(-50%);
  width: 50px;
  height: 50px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  border-radius: 50%;
  cursor: pointer;
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
  z-index: 100;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  color: white;
}

.right-menu-btn:hover {
  transform: translateY(-50%) scale(1.1);
  box-shadow: 0 6px 20px rgba(102, 126, 234, 0.6);
}

.settings-panel {
  position: absolute;
  right: 80px;
  top: 50%;
  transform: translateY(-50%);
  background: white;
  border-radius: 14px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.15);
  padding: 18px;
  z-index: 99;
  display: none;
  min-width: 280px;
  max-height: 80vh;
  overflow-y: auto;
}

.settings-panel.show {
  display: block;
  animation: slideIn 0.25s ease;
}

@keyframes slideIn {
  from { opacity: 0; transform: translateY(-50%) translateX(10px); }
  to   { opacity: 1; transform: translateY(-50%) translateX(0); }
}

.settings-title {
  font-size: 16px;
  font-weight: 700;
  color: #333;
  margin-bottom: 16px;
  padding-bottom: 10px;
  border-bottom: 2px solid #667eea;
}

.settings-section {
  margin-bottom: 18px;
}

.section-label {
  font-size: 13px;
  font-weight: 600;
  color: #555;
  margin-bottom: 10px;
}

.voice-select {
  width: 100%;
  padding: 10px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 14px;
  margin-bottom: 8px;
  transition: border-color 0.2s;
}

.voice-select:focus {
  outline: none;
  border-color: #667eea;
}

.test-voice-btn {
  width: 100%;
  padding: 10px;
  background: linear-gradient(135deg, #2ed573 0%, #26de81 100%);
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 600;
  transition: all 0.3s;
}

.test-voice-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(46, 213, 115, 0.4);
}

.test-voice-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.slider-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.slider-min, .slider-max {
  font-size: 12px;
  color: #888;
  white-space: nowrap;
  min-width: 30px;
}

.slider {
  flex: 1;
  height: 6px;
  accent-color: #667eea;
  cursor: pointer;
}

.slider-value {
  font-size: 12px;
  color: #667eea;
  font-weight: 600;
  min-width: 40px;
  text-align: right;
}

.reset-btn {
  width: 100%;
  padding: 10px;
  background: #6c757d;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 600;
  transition: all 0.3s;
  margin-top: 10px;
}

.reset-btn:hover {
  background: #5a6268;
  transform: translateY(-2px);
}
</style>
