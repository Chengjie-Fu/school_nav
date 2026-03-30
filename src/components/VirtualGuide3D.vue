<template>
  <div class="virtual-guide-3d">
    <!-- 3D虚拟人物 -->
    <div class="guide-avatar" :class="{ speaking: isSpeaking, listening: isListening }">
      <div class="avatar-container">
        <!-- 使用CSS创建3D效果的虚拟人物 -->
        <div class="avatar-3d">
          <div class="avatar-head">
            <div class="avatar-face">
              <div class="eyes">
                <div class="eye left" :class="{ blink: isBlinking }"></div>
                <div class="eye right" :class="{ blink: isBlinking }"></div>
              </div>
              <div class="mouth" :class="{ speaking: isSpeaking }"></div>
            </div>
          </div>
          <div class="avatar-body"></div>
        </div>

        <!-- 状态指示 -->
        <div class="status-indicator">
          <span v-if="isSpeaking" class="status-text">🗣️ 正在讲解...</span>
          <span v-else-if="isListening" class="status-text">👂 正在聆听...</span>
          <span v-else class="status-text">😊 待命中</span>
        </div>
      </div>

      <!-- 语音波形动画 -->
      <div v-if="isSpeaking || isListening" class="voice-wave">
        <div class="wave-bar" v-for="i in 5" :key="i"></div>
      </div>
    </div>

    <!-- 控制面板 -->
    <div class="control-panel">
      <!-- 路线选择 -->
      <div class="route-selector">
        <h3>🗺️ 选择游览路线</h3>
        <div class="route-list">
          <div
            v-for="route in routes"
            :key="route.id"
            class="route-item"
            :class="{ active: currentRoute?.id === route.id }"
            @click="selectRoute(route)"
          >
            <div class="route-name">{{ route.name }}</div>
            <div class="route-info">
              <span>{{ route.waypoints.length }}个景点</span>
              <span>{{ route.duration }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 当前路线进度 -->
      <div v-if="currentRoute" class="route-progress">
        <h3>📍 当前进度</h3>
        <div class="progress-bar">
          <div class="progress-fill" :style="{ width: `${progress}%` }"></div>
        </div>
        <div class="waypoint-list">
          <div
            v-for="(wp, index) in currentRoute.waypoints"
            :key="wp.id"
            class="waypoint-item"
            :class="{
              completed: index < currentWaypointIndex,
              current: index === currentWaypointIndex,
              upcoming: index > currentWaypointIndex
            }"
          >
            <div class="waypoint-icon">
              <span v-if="index < currentWaypointIndex">✅</span>
              <span v-else-if="index === currentWaypointIndex">📍</span>
              <span v-else>⭕</span>
            </div>
            <div class="waypoint-info">
              <div class="waypoint-name">{{ wp.name }}</div>
              <div v-if="index === currentWaypointIndex && distanceToNext" class="waypoint-distance">
                距离: {{ distanceToNext.toFixed(0) }}米
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 语音交互 -->
      <div class="voice-interaction">
        <h3>💬 语音交互</h3>
        <div class="interaction-buttons">
          <button
            class="btn-voice"
            @click="toggleVoiceInput"
            :class="{ recording: isRecording }"
            :disabled="!currentRoute"
          >
            {{ isRecording ? '⏹️ 停止录音' : '🎤 语音提问' }}
          </button>
          <button
            class="btn-stop"
            @click="stopSpeaking"
            :disabled="!isSpeaking"
          >
            ⏹️ 停止播报
          </button>
        </div>

        <!-- 对话历史 -->
        <div v-if="conversationHistory.length > 0" class="conversation-history">
          <div
            v-for="(msg, index) in conversationHistory"
            :key="index"
            class="message"
            :class="msg.role"
          >
            <div class="message-content">{{ msg.content }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useCampusStore } from '@/store';
import { tourRoutes, calculateDistance, checkArrival } from '@/utils/tourRoutes';

const campusStore = useCampusStore();

// 状态
const routes = ref(tourRoutes);
const currentRoute = ref(null);
const currentWaypointIndex = ref(0);
const isSpeaking = ref(false);
const isListening = ref(false);
const isRecording = ref(false);
const isBlinking = ref(false);
const distanceToNext = ref(null);
const conversationHistory = ref([]);

// 音频相关
let currentAudio = null;
let mediaRecorder = null;
let audioChunks = [];
let locationWatcher = null;

// 计算进度
const progress = computed(() => {
  if (!currentRoute.value) return 0;
  return (currentWaypointIndex.value / currentRoute.value.waypoints.length) * 100;
});

// 选择路线
const selectRoute = (route) => {
  if (currentRoute.value?.id === route.id) {
    // 取消选择
    stopTour();
  } else {
    // 开始新路线
    startTour(route);
  }
};

// 开始游览
const startTour = (route) => {
  currentRoute.value = route;
  currentWaypointIndex.value = 0;
  conversationHistory.value = [];

  // 开始监听位置
  startLocationTracking();

  // 欢迎语
  const welcomeText = `欢迎开始${route.name}！本次游览将带您参观${route.waypoints.length}个景点，预计用时${route.duration}。让我们开始吧！`;
  speakText(welcomeText, false);
};

// 停止游览
const stopTour = () => {
  stopLocationTracking();
  stopSpeaking();
  currentRoute.value = null;
  currentWaypointIndex.value = 0;
  distanceToNext.value = null;
};

// 开始位置追踪
const startLocationTracking = () => {
  if (!navigator.geolocation) {
    alert('您的浏览器不支持定位功能');
    return;
  }

  locationWatcher = navigator.geolocation.watchPosition(
    (position) => {
      const { latitude, longitude } = position.coords;

      // 更新当前位置到store
      campusStore.setCurrentLocation({ latitude, longitude });

      // 检查是否到达下一个地点
      checkWaypointArrival(latitude, longitude);
    },
    (error) => {
      console.error('定位错误:', error);
    },
    {
      enableHighAccuracy: true,
      maximumAge: 1000,
      timeout: 5000
    }
  );
};

// 停止位置追踪
const stopLocationTracking = () => {
  if (locationWatcher) {
    navigator.geolocation.clearWatch(locationWatcher);
    locationWatcher = null;
  }
};

// 检查是否到达地点
const checkWaypointArrival = (currentLat, currentLon) => {
  if (!currentRoute.value || currentWaypointIndex.value >= currentRoute.value.waypoints.length) {
    return;
  }

  const waypoint = currentRoute.value.waypoints[currentWaypointIndex.value];
  const distance = calculateDistance(currentLat, currentLon, waypoint.latitude, waypoint.longitude);

  distanceToNext.value = distance;

  // 检查是否到达
  if (checkArrival(currentLat, currentLon, waypoint.latitude, waypoint.longitude, waypoint.arrivalRadius)) {
    onWaypointArrived(waypoint);
  }
};

// 到达地点时的处理
const onWaypointArrived = async (waypoint) => {
  console.log('到达地点:', waypoint.name);

  if (waypoint.autoPlay) {
    // 使用大模型生成讲解内容
    await generateAndSpeak(waypoint);
  }

  // 移动到下一个地点
  currentWaypointIndex.value++;

  // 检查是否完成所有地点
  if (currentWaypointIndex.value >= currentRoute.value.waypoints.length) {
    const endText = '恭喜您完成了本次游览！希望您对校园有了更深入的了解。';
    speakText(endText, false);
    setTimeout(() => {
      stopTour();
    }, 5000);
  }
};

// 生成并播报讲解
const generateAndSpeak = async (waypoint) => {
  try {
    // 使用DeepSeek生成精致的讲解
    const response = await fetch('http://localhost:3000/api/voice/generate-attraction-intro', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        attractionName: waypoint.name,
        description: waypoint.description,
        useAI: true
      })
    });

    const result = await response.json();

    if (result.success) {
      await speakText(result.data.text, true);
    } else {
      // 降级使用原始描述
      await speakText(waypoint.description, true);
    }
  } catch (error) {
    console.error('生成讲解失败:', error);
    await speakText(waypoint.description, true);
  }
};

// 语音播报
const speakText = async (text, useBaiduTTS = true) => {
  stopSpeaking();

  isSpeaking.value = true;

  // 添加到对话历史
  conversationHistory.value.push({
    role: 'assistant',
    content: text
  });

  try {
    if (useBaiduTTS) {
      // 使用百度语音合成，使用store中的设置
      const response = await fetch('http://localhost:3000/api/voice/text-to-speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: text,
          voice: campusStore.selectedVoiceType, // 使用用户选择的语音
          speed: campusStore.voiceSpeed, // 使用用户设置的语速
          pitch: campusStore.voicePitch, // 使用用户设置的音调
          volume: Math.round(campusStore.volume / 100 * 15) // 使用用户设置的音量
        })
      });

      const result = await response.json();

      if (result.success) {
        currentAudio = new Audio('http://localhost:3000' + result.data.audioUrl);
        currentAudio.volume = campusStore.volume / 100; // 设置音频音量
        currentAudio.onended = () => {
          isSpeaking.value = false;
        };
        await currentAudio.play();
        return;
      }
    }

    // 降级到浏览器语音
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = campusStore.voiceSpeed / 5 * 0.9; // 根据用户设置调整语速
    utterance.pitch = campusStore.voicePitch / 5; // 根据用户设置调整音调
    utterance.volume = campusStore.volume / 100; // 根据用户设置调整音量
    utterance.onend = () => {
      isSpeaking.value = false;
    };
    speechSynthesis.speak(utterance);
  } catch (error) {
    console.error('语音播报失败:', error);
    isSpeaking.value = false;
  }
};

// 停止播报
const stopSpeaking = () => {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio = null;
  }
  if (speechSynthesis.speaking) {
    speechSynthesis.cancel();
  }
  isSpeaking.value = false;
};

// 语音输入
const toggleVoiceInput = () => {
  if (isRecording.value) {
    stopRecording();
  } else {
    startRecording();
  }
};

// 开始录音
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
      await processVoiceInput(audioBlob);
      stream.getTracks().forEach(track => track.stop());
    };

    mediaRecorder.start();
    isRecording.value = true;
    isListening.value = true;
  } catch (error) {
    alert('无法访问麦克风：' + error.message);
  }
};

// 停止录音
const stopRecording = () => {
  if (mediaRecorder && isRecording.value) {
    mediaRecorder.stop();
    isRecording.value = false;
    isListening.value = false;
  }
};

// 处理语音输入
const processVoiceInput = async (audioBlob) => {
  try {
    // 1. 语音识别
    const formData = new FormData();
    formData.append('audio', audioBlob, 'recording.wav');

    const sttResponse = await fetch('http://localhost:3000/api/voice/speech-to-text', {
      method: 'POST',
      body: formData
    });

    const sttResult = await sttResponse.json();

    if (!sttResult.success) {
      alert('语音识别失败：' + sttResult.error);
      return;
    }

    const userText = sttResult.data.text;

    // 添加到对话历史
    conversationHistory.value.push({
      role: 'user',
      content: userText
    });

    // 2. 使用DeepSeek生成回答
    const chatResponse = await fetch('http://localhost:3000/api/voice/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: userText,
        context: conversationHistory.value.slice(-6), // 保留最近3轮对话
        systemPrompt: `你是一个校园虚拟导游，正在带领游客参观${currentRoute.value?.name || '校园'}。请用简洁、友好的语言回答游客的问题。回答控制在100字以内。`
      })
    });

    const chatResult = await chatResponse.json();

    if (chatResult.success) {
      // 3. 播报回答
      await speakText(chatResult.data.reply, true);
    } else {
      alert('AI回答失败：' + chatResult.error);
    }
  } catch (error) {
    alert('处理失败：' + error.message);
  }
};

// 眨眼动画
const startBlinking = () => {
  setInterval(() => {
    isBlinking.value = true;
    setTimeout(() => {
      isBlinking.value = false;
    }, 200);
  }, 3000);
};

onMounted(() => {
  startBlinking();
});

onUnmounted(() => {
  stopTour();
});
</script>

<style scoped>
.virtual-guide-3d {
  position: fixed;
  right: 20px;
  bottom: 20px;
  display: flex;
  gap: 20px;
  z-index: 1000;
}

/* 3D虚拟人物 */
.guide-avatar {
  width: 150px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.avatar-container {
  position: relative;
  width: 120px;
  height: 160px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 20px;
  padding: 15px;
  box-shadow: 0 8px 30px rgba(102, 126, 234, 0.4);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.avatar-3d {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.avatar-head {
  width: 60px;
  height: 60px;
  background: #ffe4c4;
  border-radius: 50%;
  position: relative;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.2);
}

.avatar-face {
  position: absolute;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.eyes {
  display: flex;
  gap: 15px;
}

.eye {
  width: 8px;
  height: 8px;
  background: #333;
  border-radius: 50%;
  transition: all 0.2s;
}

.eye.blink {
  height: 2px;
}

.mouth {
  width: 20px;
  height: 10px;
  border: 2px solid #333;
  border-top: none;
  border-radius: 0 0 20px 20px;
  transition: all 0.3s;
}

.mouth.speaking {
  animation: speak 0.3s infinite;
}

@keyframes speak {
  0%, 100% { height: 10px; }
  50% { height: 15px; }
}

.avatar-body {
  width: 40px;
  height: 50px;
  background: white;
  border-radius: 10px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.guide-avatar.speaking .avatar-container {
  animation: pulse 1.5s infinite;
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}

.status-indicator {
  margin-top: 8px;
  padding: 6px 12px;
  background: white;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  color: #667eea;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.voice-wave {
  display: flex;
  gap: 4px;
  align-items: center;
  height: 30px;
}

.wave-bar {
  width: 4px;
  background: #667eea;
  border-radius: 2px;
  animation: wave 0.8s infinite ease-in-out;
}

.wave-bar:nth-child(1) { animation-delay: 0s; }
.wave-bar:nth-child(2) { animation-delay: 0.1s; }
.wave-bar:nth-child(3) { animation-delay: 0.2s; }
.wave-bar:nth-child(4) { animation-delay: 0.3s; }
.wave-bar:nth-child(5) { animation-delay: 0.4s; }

@keyframes wave {
  0%, 100% { height: 10px; }
  50% { height: 25px; }
}

/* 控制面板 */
.control-panel {
  width: 350px;
  max-height: 600px;
  background: white;
  border-radius: 16px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.15);
  overflow-y: auto;
  padding: 20px;
}

.control-panel h3 {
  margin: 0 0 15px 0;
  font-size: 16px;
  color: #333;
}

.route-selector {
  margin-bottom: 20px;
}

.route-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.route-item {
  padding: 12px;
  background: #f8f9fa;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.3s;
  border: 2px solid transparent;
}

.route-item:hover {
  background: #e9ecef;
  transform: translateX(5px);
}

.route-item.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-color: #667eea;
}

.route-name {
  font-weight: 600;
  margin-bottom: 5px;
}

.route-info {
  font-size: 12px;
  opacity: 0.8;
  display: flex;
  gap: 10px;
}

.route-progress {
  margin-bottom: 20px;
  padding: 15px;
  background: #f8f9fa;
  border-radius: 10px;
}

.progress-bar {
  height: 8px;
  background: #e0e0e0;
  border-radius: 4px;
  overflow: hidden;
  margin-bottom: 15px;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #667eea, #764ba2);
  transition: width 0.5s;
}

.waypoint-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.waypoint-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px;
  border-radius: 8px;
  transition: all 0.3s;
}

.waypoint-item.completed {
  opacity: 0.6;
}

.waypoint-item.current {
  background: #e3f2fd;
  border-left: 3px solid #667eea;
}

.waypoint-icon {
  font-size: 18px;
}

.waypoint-info {
  flex: 1;
}

.waypoint-name {
  font-weight: 600;
  font-size: 14px;
}

.waypoint-distance {
  font-size: 12px;
  color: #667eea;
  margin-top: 2px;
}

.voice-interaction {
  margin-bottom: 20px;
}

.interaction-buttons {
  display: flex;
  gap: 10px;
  margin-bottom: 15px;
}

.btn-voice,
.btn-stop {
  flex: 1;
  padding: 12px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 600;
  transition: all 0.3s;
}

.btn-voice {
  background: linear-gradient(135deg, #2ed573 0%, #26de81 100%);
  color: white;
}

.btn-voice.recording {
  background: linear-gradient(135deg, #ff4757 0%, #ff6348 100%);
  animation: pulse-btn 1s infinite;
}

@keyframes pulse-btn {
  0%, 100% { box-shadow: 0 4px 12px rgba(255, 71, 87, 0.3); }
  50% { box-shadow: 0 6px 20px rgba(255, 71, 87, 0.6); }
}

.btn-stop {
  background: #6c757d;
  color: white;
}

.btn-voice:hover:not(:disabled),
.btn-stop:hover:not(:disabled) {
  transform: translateY(-2px);
}

.btn-voice:disabled,
.btn-stop:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.conversation-history {
  max-height: 200px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.message {
  padding: 10px;
  border-radius: 8px;
  font-size: 13px;
  line-height: 1.5;
}

.message.user {
  background: #e3f2fd;
  align-self: flex-end;
  max-width: 80%;
}

.message.assistant {
  background: #f8f9fa;
  align-self: flex-start;
  max-width: 80%;
  border-left: 3px solid #667eea;
}
</style>
