<template>
  <div>
    <!-- 浮动触发按钮 -->
    <button
      v-if="showTriggerButton"
      class="virtual-guide-trigger-btn"
      @click="toggleGuidePanel"
      :class="{ 'active': isPanelVisible }"
    >
      <span class="icon">🗣️</span>
      <span class="text">虚拟导游</span>
    </button>

    <!-- 虚拟人讲解面板 -->
    <div class="virtual-guide-panel" :class="{ 'visible': isPanelVisible }">
      <!-- 关闭按钮 -->
      <button class="close-btn" @click="closePanel">×</button>

      <!-- 虚拟人形象区域 -->
      <div class="avatar-section">
        <div class="avatar" :class="{ 'speaking': isSpeaking, 'idle': !isSpeaking }">
          <!-- 可以使用图片或SVG -->
          <div class="avatar-image">
            <span class="emoji">{{ currentCharacter.emoji || '👩‍🏫' }}</span>
          </div>
          <div class="avatar-name">{{ currentCharacter.name }}</div>
        </div>

        <!-- 角色选择 -->
        <div class="character-selector">
          <div
            v-for="character in characters"
            :key="character.id"
            class="character-option"
            :class="{ 'active': currentCharacter.id === character.id }"
            @click="selectCharacter(character)"
          >
            <span class="emoji">{{ character.emoji || '👤' }}</span>
            <span class="name">{{ character.name }}</span>
          </div>
        </div>
      </div>

      <!-- 讲解内容区域 -->
      <div class="content-section">
        <!-- 当前讲解景点 -->
        <div v-if="currentAttraction" class="current-attraction">
          <div class="attraction-name">{{ currentAttraction.name }}</div>
          <div class="attraction-distance" v-if="currentDistance">
            距离: {{ currentDistance.toFixed(1) }}米
          </div>
        </div>

        <!-- 文字气泡 -->
        <div class="speech-bubble" :class="{ 'typing': isTyping }">
          <div class="bubble-text" ref="bubbleTextRef">
            {{ displayedText }}
            <span v-if="isTyping" class="typing-cursor">|</span>
          </div>
          <div class="bubble-tail"></div>
        </div>

        <!-- 控制按钮 -->
        <div class="controls">
          <button
            class="control-btn play-btn"
            @click="togglePlayback"
            :disabled="!currentGuideText || isProcessing"
          >
            {{ isPlaying ? '⏸️ 暂停' : '▶️ 播放' }}
          </button>

          <button
            class="control-btn stop-btn"
            @click="stopPlayback"
            :disabled="!isPlaying"
          >
            ⏹️ 停止
          </button>

          <button
            class="control-btn repeat-btn"
            @click="repeatPlayback"
            :disabled="!currentGuideText"
          >
            🔄 重播
          </button>

          <!-- 语音选择 -->
          <select
            v-model="selectedVoice"
            class="voice-select"
            :disabled="isPlaying"
          >
            <option v-for="voice in availableVoices" :key="voice.name" :value="voice.name">
              {{ voice.name }} ({{ voice.lang }})
            </option>
          </select>
        </div>

        <!-- 进度条 -->
        <div v-if="currentGuideDuration > 0" class="progress-section">
          <div class="progress-bar">
            <div
              class="progress-fill"
              :style="{ width: `${playbackProgress}%` }"
            ></div>
          </div>
          <div class="time-display">
            {{ formatTime(currentTime) }} / {{ formatTime(currentGuideDuration) }}
          </div>
        </div>

        <!-- 附近可讲解景点列表 -->
        <div v-if="nearbyGuides.length > 0" class="nearby-guides">
          <h4>附近可讲解景点</h4>
          <div class="guide-list">
            <div
              v-for="guide in nearbyGuides"
              :key="guide.id"
              class="guide-item"
              :class="{ 'can-trigger': guide.canTrigger }"
              @click="triggerGuide(guide.id, guide.latitude, guide.longitude)"
            >
              <div class="guide-info">
                <div class="guide-name">{{ guide.name }}</div>
                <div class="guide-distance">
                  {{ guide.distance.toFixed(1) }}米
                  <span v-if="guide.canTrigger" class="trigger-hint">(可触发)</span>
                </div>
              </div>
              <button class="trigger-btn" :disabled="!guide.canTrigger">
                🗣️
              </button>
            </div>
          </div>
        </div>

        <!-- 状态信息 -->
        <div v-if="statusMessage" class="status-message">
          {{ statusMessage }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useCampusStore } from '@/store';
import { virtualGuideAPI } from '@/api';

const campusStore = useCampusStore();

// 组件状态
const isPanelVisible = ref(false);
const showTriggerButton = ref(true);
const currentAttraction = ref(null);
const currentGuideText = ref('');
const displayedText = ref('');
const isSpeaking = ref(false);
const isPlaying = ref(false);
const isTyping = ref(false);
const isProcessing = ref(false);
const currentDistance = ref(null);

// 语音合成相关
const selectedVoice = ref('');
const availableVoices = ref([]);
const speechSynthesis = window.speechSynthesis;
const utterance = ref(null);
const currentTime = ref(0);
const currentGuideDuration = ref(0);
const playbackProgress = ref(0);
const playbackInterval = ref(null);

// 数据
const nearbyGuides = ref([]);
const characters = ref([
  { id: 'guide_xiaoming', name: '校园小助手-小明', emoji: '👨‍🎓', voice: 'zh-CN' },
  { id: 'professor_wang', name: '王教授', emoji: '👨‍🏫', voice: 'zh-CN' },
  { id: 'student_li', name: '学生小李', emoji: '👩‍🎓', voice: 'zh-CN' }
]);
const currentCharacter = ref(characters.value[0]);

// 状态消息
const statusMessage = ref('');

// 初始化可用语音
const initVoices = () => {
  // 等待语音列表加载
  if (speechSynthesis.getVoices().length > 0) {
    availableVoices.value = speechSynthesis.getVoices();
    // 优先选择中文语音
    const chineseVoice = availableVoices.value.find(v =>
      v.lang.includes('zh') || v.lang.includes('CN')
    );
    if (chineseVoice) {
      selectedVoice.value = chineseVoice.name;
    } else if (availableVoices.value.length > 0) {
      selectedVoice.value = availableVoices.value[0].name;
    }
  } else {
    // 语音列表可能异步加载
    speechSynthesis.addEventListener('voiceschanged', () => {
      availableVoices.value = speechSynthesis.getVoices();
      const chineseVoice = availableVoices.value.find(v =>
        v.lang.includes('zh') || v.lang.includes('CN')
      );
      if (chineseVoice) {
        selectedVoice.value = chineseVoice.name;
      }
    });
  }
};

// 播放讲解
const playGuide = async (text, attraction = null, useAI = true) => {
  if (!text || isProcessing.value) return;

  try {
    isProcessing.value = true;
    statusMessage.value = useAI ? '正在生成AI讲解...' : '准备播放讲解...';

    // 停止当前播放
    stopPlayback();

    // 设置当前景点
    if (attraction) {
      currentAttraction.value = attraction;
    }

    let finalText = text;

    // 如果启用AI，使用DeepSeek生成精致的介绍
    if (useAI && attraction) {
      try {
        const response = await fetch('http://localhost:3000/api/voice/generate-attraction-intro', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            attractionName: attraction.name,
            description: attraction.description || text,
            useAI: true
          })
        });

        const result = await response.json();
        if (result.success) {
          finalText = result.data.text;
        }
      } catch (error) {
        console.error('AI生成失败，使用原文本:', error);
      }
    }

    // 设置讲解文本
    currentGuideText.value = finalText;
    displayedText.value = '';

    // 估算讲解时长
    const wordCount = finalText.length;
    currentGuideDuration.value = Math.max(10, Math.ceil(wordCount / 200 * 60));

    // 开始打字机效果
    await typeText(finalText, 50);

    // 使用百度语音合成
    statusMessage.value = '正在合成语音...';
    await synthesizeSpeech(finalText);

    isProcessing.value = false;
    statusMessage.value = '';

  } catch (error) {
    console.error('播放讲解失败:', error);
    statusMessage.value = '播放失败: ' + error.message;
    isProcessing.value = false;
  }
};

// 打字机效果显示文本
const typeText = (text, speed = 50) => {
  return new Promise((resolve) => {
    isTyping.value = true;
    displayedText.value = '';
    let i = 0;

    const typeChar = () => {
      if (i < text.length) {
        displayedText.value += text.charAt(i);
        i++;
        setTimeout(typeChar, speed);
      } else {
        isTyping.value = false;
        resolve();
      }
    };

    typeChar();
  });
};

// 语音合成（使用百度TTS）
const synthesizeSpeech = async (text) => {
  try {
    // 调用百度语音合成API
    const response = await fetch('http://localhost:3000/api/voice/text-to-speech', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: text,
        voice: 0, // 女声
        speed: 5,
        pitch: 5,
        volume: campusStore.volume / 100 * 15 // 使用用户设置的音量
      })
    });

    const result = await response.json();

    if (result.success) {
      // 播放合成的音频
      const audio = new Audio('http://localhost:3000' + result.data.audioUrl);

      audio.onloadedmetadata = () => {
        currentGuideDuration.value = Math.ceil(audio.duration);
      };

      audio.onplay = () => {
        isSpeaking.value = true;
        isPlaying.value = true;
        startProgressTimer();
      };

      audio.onended = () => {
        isSpeaking.value = false;
        isPlaying.value = false;
        stopProgressTimer();
      };

      audio.onerror = () => {
        throw new Error('音频播放失败');
      };

      // 保存音频引用
      utterance.value = audio;

      // 开始播放
      await audio.play();
    } else {
      throw new Error(result.error || '语音合成失败');
    }
  } catch (error) {
    console.error('语音合成失败:', error);
    // 降级到浏览器语音合成
    await speakText(text);
  }
};

// 浏览器语音合成（降级方案）
const speakText = (text) => {
  return new Promise((resolve, reject) => {
    if (!speechSynthesis) {
      reject(new Error('浏览器不支持语音合成'));
      return;
    }

    // 停止当前语音
    speechSynthesis.cancel();

    // 创建新的语音实例
    const synth = new SpeechSynthesisUtterance(text);
    synth.lang = 'zh-CN';

    // 设置语音
    if (selectedVoice.value) {
      const voice = availableVoices.value.find(v => v.name === selectedVoice.value);
      if (voice) {
        synth.voice = voice;
      }
    }

    // 设置速率、音调、音量
    synth.rate = 0.9;
    synth.pitch = 1;
    synth.volume = campusStore.volume / 100;

    // 事件监听
    synth.onstart = () => {
      isSpeaking.value = true;
      isPlaying.value = true;
      startProgressTimer();
    };

    synth.onend = () => {
      isSpeaking.value = false;
      isPlaying.value = false;
      stopProgressTimer();
      resolve();
    };

    synth.onerror = (event) => {
      console.error('语音合成错误:', event);
      isSpeaking.value = false;
      isPlaying.value = false;
      stopProgressTimer();
      reject(new Error('语音合成失败'));
    };

    // 保存引用
    utterance.value = synth;

    // 开始播放
    speechSynthesis.speak(synth);
  });
};

// 进度计时器
const startProgressTimer = () => {
  currentTime.value = 0;
  playbackProgress.value = 0;

  playbackInterval.value = setInterval(() => {
    if (currentTime.value < currentGuideDuration.value) {
      currentTime.value += 1;
      playbackProgress.value = (currentTime.value / currentGuideDuration.value) * 100;
    } else {
      stopProgressTimer();
    }
  }, 1000);
};

const stopProgressTimer = () => {
  if (playbackInterval.value) {
    clearInterval(playbackInterval.value);
    playbackInterval.value = null;
  }
};

// 控制函数
const togglePlayback = () => {
  if (!currentGuideText.value) return;

  if (isPlaying.value) {
    pausePlayback();
  } else {
    // 如果有百度语音合成的音频
    if (utterance.value && utterance.value instanceof Audio) {
      utterance.value.play();
      isPlaying.value = true;
      startProgressTimer();
    }
    // 如果有浏览器语音合成
    else if (utterance.value && speechSynthesis.paused) {
      speechSynthesis.resume();
      isPlaying.value = true;
      startProgressTimer();
    }
    // 重新播放
    else {
      playGuide(currentGuideText.value, currentAttraction.value, true);
    }
  }
};

const pausePlayback = () => {
  // 暂停百度语音合成的音频
  if (utterance.value && utterance.value instanceof Audio) {
    utterance.value.pause();
  }
  // 暂停浏览器语音合成
  else if (speechSynthesis.speaking) {
    speechSynthesis.pause();
  }
  isPlaying.value = false;
  stopProgressTimer();
};

const stopPlayback = () => {
  // 停止百度语音合成的音频
  if (utterance.value && utterance.value instanceof Audio) {
    utterance.value.pause();
    utterance.value.currentTime = 0;
  }
  // 停止浏览器语音合成
  if (speechSynthesis.speaking) {
    speechSynthesis.cancel();
  }
  isSpeaking.value = false;
  isPlaying.value = false;
  displayedText.value = '';
  currentTime.value = 0;
  playbackProgress.value = 0;
  stopProgressTimer();
  statusMessage.value = '';
};

const repeatPlayback = () => {
  if (currentGuideText.value) {
    playGuide(currentGuideText.value);
  }
};

// 触发景点讲解
const triggerGuide = async (attractionId, latitude, longitude) => {
  try {
    statusMessage.value = '正在获取讲解内容...';

    // 调用API触发讲解
    const response = await virtualGuideAPI.triggerGuide(
      attractionId,
      latitude,
      longitude
    );

    if (response.success) {
      const { attraction, guide, distance } = response.data;

      // 更新状态
      currentAttraction.value = attraction;
      currentDistance.value = distance;

      // 播放讲解
      await playGuide(guide.text, attraction);

      statusMessage.value = '';

      // 自动打开面板
      if (!isPanelVisible.value) {
        toggleGuidePanel();
      }
    } else {
      statusMessage.value = '触发失败: ' + response.error;
    }
  } catch (error) {
    console.error('触发讲解失败:', error);
    statusMessage.value = '触发失败: ' + error.message;
  }
};

// 获取附近可讲解景点
const fetchNearbyGuides = async () => {
  try {
    const { currentLocation } = campusStore;
    if (!currentLocation) return;

    const response = await virtualGuideAPI.getNearbyGuides(
      currentLocation.latitude,
      currentLocation.longitude,
      200 // 200米范围内
    );

    if (response.success) {
      nearbyGuides.value = response.data;
    }
  } catch (error) {
    console.error('获取附近讲解失败:', error);
  }
};

// 选择角色
const selectCharacter = (character) => {
  currentCharacter.value = character;
  // 可以在这里切换语音或其他设置
};

// 面板控制
const toggleGuidePanel = () => {
  isPanelVisible.value = !isPanelVisible.value;
  if (isPanelVisible.value) {
    fetchNearbyGuides();
  }
};

const closePanel = () => {
  isPanelVisible.value = false;
  stopPlayback();
};

// 工具函数
const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

// 监听位置变化
watch(() => campusStore.currentLocation, () => {
  if (isPanelVisible.value) {
    fetchNearbyGuides();
  }
}, { deep: true });

// 处理景点点击事件
const handleAttractionClicked = (event) => {
  const attraction = event.detail;
  console.log('景点被点击:', attraction);

  // 自动触发讲解（如果景点有讲解内容）
  if (attraction.hasGuide) {
    triggerGuide(attraction.id, attraction.latitude, attraction.longitude);
  } else {
    // 如果没有讲解，可以显示提示或自动打开面板
    statusMessage.value = `"${attraction.name}" 暂无虚拟人讲解，您可以手动添加讲解内容`;
    // 自动打开面板
    if (!isPanelVisible.value) {
      toggleGuidePanel();
    }
  }
};

// 初始化
onMounted(() => {
  initVoices();

  // 监听景点点击事件
  window.addEventListener('attraction-clicked', handleAttractionClicked);

  // 定期检查附近景点
  setInterval(() => {
    if (isPanelVisible.value && campusStore.currentLocation) {
      fetchNearbyGuides();
    }
  }, 10000); // 每10秒检查一次
});

onUnmounted(() => {
  stopPlayback();
  if (playbackInterval.value) {
    clearInterval(playbackInterval.value);
  }
  // 移除事件监听器
  window.removeEventListener('attraction-clicked', handleAttractionClicked);
});
</script>

<style scoped>
.virtual-guide-trigger-btn {
  position: absolute;
  right: 20px;
  bottom: 100px;
  padding: 14px 24px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 50px;
  cursor: pointer;
  box-shadow: 0 6px 20px rgba(102, 126, 234, 0.35);
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 16px;
  font-weight: 700;
  z-index: 999;
  transition: all 0.3s ease;
}

.virtual-guide-trigger-btn:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 25px rgba(102, 126, 234, 0.45);
}

.virtual-guide-trigger-btn.active {
  background: linear-gradient(135deg, #764ba2 0%, #667eea 100%);
  animation: pulse-btn 2s infinite;
}

@keyframes pulse-btn {
  0%, 100% { box-shadow: 0 6px 20px rgba(102, 126, 234, 0.35); }
  50% { box-shadow: 0 8px 30px rgba(102, 126, 234, 0.55); }
}

.virtual-guide-trigger-btn .icon {
  font-size: 22px;
}

.virtual-guide-panel {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%) scale(0.9);
  width: 850px;
  max-width: 90vw;
  max-height: 85vh;
  background: white;
  border-radius: 20px;
  box-shadow: 0 25px 70px rgba(0, 0, 0, 0.25);
  z-index: 1000;
  opacity: 0;
  visibility: hidden;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  display: flex;
  overflow: hidden;
}

.virtual-guide-panel.visible {
  opacity: 1;
  visibility: visible;
  transform: translate(-50%, -50%) scale(1);
}

.close-btn {
  position: absolute;
  top: 15px;
  right: 15px;
  width: 36px;
  height: 36px;
  border: none;
  background: #f5f5f5;
  border-radius: 50%;
  cursor: pointer;
  font-size: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
  transition: all 0.2s ease;
}

.close-btn:hover {
  background: #ff4757;
  color: white;
  transform: rotate(90deg);
}

.avatar-section {
  width: 200px;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  padding: 30px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}

.avatar {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  transition: all 0.3s ease;
}

.avatar.speaking .avatar-image {
  animation: pulse 1.5s infinite;
}

.avatar.idle .avatar-image {
  animation: none;
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}

.avatar-image {
  width: 120px;
  height: 120px;
  background: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.1);
}

.avatar-image .emoji {
  font-size: 60px;
}

.avatar-name {
  font-size: 18px;
  font-weight: 600;
  color: #333;
}

.character-selector {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
}

.character-option {
  padding: 10px;
  background: white;
  border-radius: 10px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 10px;
  transition: all 0.2s ease;
}

.character-option:hover {
  background: #f0f0f0;
  transform: translateX(5px);
}

.character-option.active {
  background: #667eea;
  color: white;
}

.character-option .emoji {
  font-size: 20px;
}

.character-option .name {
  font-size: 14px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.content-section {
  flex: 1;
  padding: 30px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  overflow-y: auto;
}

.current-attraction {
  background: #f8f9fa;
  padding: 15px;
  border-radius: 10px;
  border-left: 4px solid #667eea;
}

.attraction-name {
  font-size: 18px;
  font-weight: 600;
  color: #333;
}

.attraction-distance {
  font-size: 14px;
  color: #666;
  margin-top: 5px;
}

.speech-bubble {
  background: #e3f2fd;
  padding: 20px;
  border-radius: 15px;
  position: relative;
  min-height: 100px;
  margin-top: 10px;
}

.speech-bubble::after {
  content: '';
  position: absolute;
  bottom: -10px;
  left: 40px;
  border-width: 10px 10px 0;
  border-style: solid;
  border-color: #e3f2fd transparent transparent;
}

.bubble-text {
  font-size: 16px;
  line-height: 1.6;
  color: #333;
  min-height: 60px;
}

.typing-cursor {
  animation: blink 1s infinite;
  color: #667eea;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0; }
}

.controls {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
}

.control-btn {
  padding: 10px 20px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 600;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 5px;
}

.play-btn {
  background: #4CAF50;
  color: white;
}

.play-btn:hover:not(:disabled) {
  background: #45a049;
}

.stop-btn {
  background: #f44336;
  color: white;
}

.stop-btn:hover:not(:disabled) {
  background: #d32f2f;
}

.repeat-btn {
  background: #2196F3;
  color: white;
}

.repeat-btn:hover:not(:disabled) {
  background: #1976D2;
}

.control-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.voice-select {
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 14px;
  flex: 1;
  min-width: 150px;
}

.progress-section {
  margin-top: 10px;
}

.progress-bar {
  height: 6px;
  background: #eee;
  border-radius: 3px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #667eea, #764ba2);
  border-radius: 3px;
  transition: width 0.3s ease;
}

.time-display {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #666;
  margin-top: 5px;
}

.nearby-guides {
  margin-top: 20px;
}

.nearby-guides h4 {
  margin-bottom: 10px;
  color: #333;
}

.guide-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 200px;
  overflow-y: auto;
}

.guide-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 15px;
  background: #f8f9fa;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.guide-item:hover {
  background: #e9ecef;
  transform: translateX(5px);
}

.guide-item.can-trigger {
  border-left: 3px solid #4CAF50;
}

.guide-item:not(.can-trigger) {
  opacity: 0.6;
  cursor: not-allowed;
}

.guide-info {
  flex: 1;
}

.guide-name {
  font-weight: 500;
  color: #333;
}

.guide-distance {
  font-size: 12px;
  color: #666;
  margin-top: 2px;
}

.trigger-hint {
  color: #4CAF50;
  font-weight: 600;
}

.trigger-btn {
  padding: 8px 12px;
  border: none;
  background: #667eea;
  color: white;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.trigger-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.trigger-btn:not(:disabled):hover {
  background: #5a67d8;
}

.status-message {
  padding: 10px;
  background: #fff3cd;
  border: 1px solid #ffeaa7;
  border-radius: 8px;
  color: #856404;
  font-size: 14px;
  text-align: center;
}
</style>