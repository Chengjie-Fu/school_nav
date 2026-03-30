<template>
  <div>
    <div class="overlay" :class="{ show: visible }" @click="close"></div>
    <div class="ai-answer-modal" :class="{ show: visible }">
      <div class="modal-header">
        <h3>🤖 AI智能回答</h3>
        <button class="close-btn" @click="close">×</button>
      </div>

      <div class="modal-body">
        <!-- 用户问题 -->
        <div class="question-section">
          <div class="label">您的问题：</div>
          <div class="question-text">{{ question }}</div>
        </div>

        <!-- AI回答 -->
        <div class="answer-section">
          <div class="label">AI回答：</div>
          <div v-if="loading" class="loading">
            <div class="spinner"></div>
            <span>AI正在思考中...</span>
          </div>
          <div v-else-if="answer" class="answer-text">
            {{ displayedAnswer }}
            <span v-if="isTyping" class="cursor">|</span>
          </div>
          <div v-else-if="error" class="error-text">
            ⚠️ {{ error }}
          </div>
        </div>

        <!-- 语音播放控制 -->
        <div v-if="answer && !loading" class="voice-controls">
          <button class="voice-btn" @click="toggleVoice" :disabled="isGeneratingVoice">
            {{ isGeneratingVoice ? '⏳ 生成中...' : (isPlaying ? '⏸️ 暂停' : '🔊 播放语音') }}
          </button>
          <button v-if="audioUrl" class="voice-btn stop-btn" @click="stopVoice">
            ⏹️ 停止
          </button>
        </div>

        <!-- 音频播放器 -->
        <audio
          v-if="audioUrl"
          ref="audioPlayer"
          :src="audioUrl"
          @play="isPlaying = true"
          @pause="isPlaying = false"
          @ended="isPlaying = false"
        ></audio>
      </div>

      <div class="modal-footer">
        <button class="btn-close" @click="close">关闭</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';
import { useCampusStore } from '@/store';

const campusStore = useCampusStore();

const props = defineProps({
  visible: Boolean,
  question: String
});

const emit = defineEmits(['close']);

const answer = ref('');
const displayedAnswer = ref('');
const loading = ref(false);
const error = ref('');
const isTyping = ref(false);
const audioUrl = ref('');
const isPlaying = ref(false);
const isGeneratingVoice = ref(false);
const audioPlayer = ref(null);

// 监听visible变化，自动获取答案
watch(() => props.visible, async (newVal) => {
  if (newVal && props.question) {
    await getAnswer();
  }
});

// 获取AI答案
const getAnswer = async () => {
  loading.value = true;
  error.value = '';
  answer.value = '';
  displayedAnswer.value = '';
  audioUrl.value = '';

  try {
    const response = await fetch('http://localhost:3000/api/voice/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: props.question,
        systemPrompt: '你是一个校园智能助手。用户会搜索校园相关的内容，可能是地点、设施、服务等。请用简洁、友好的语言回答用户的问题。如果用户搜索的是地点名称（如"图书馆"、"食堂"），请介绍该地点的位置、功能和特色。回答控制在150字以内。'
      })
    });

    const result = await response.json();

    if (result.success) {
      answer.value = result.data.reply;
      // 打字机效果
      await typeText(result.data.reply);
    } else {
      error.value = result.error || '获取回答失败';
    }
  } catch (err) {
    error.value = '网络错误：' + err.message;
  } finally {
    loading.value = false;
  }
};

// 打字机效果
const typeText = (text) => {
  return new Promise((resolve) => {
    isTyping.value = true;
    displayedAnswer.value = '';
    let i = 0;

    const typeChar = () => {
      if (i < text.length) {
        displayedAnswer.value += text.charAt(i);
        i++;
        setTimeout(typeChar, 30);
      } else {
        isTyping.value = false;
        resolve();
      }
    };

    typeChar();
  });
};

// 切换语音播放
const toggleVoice = async () => {
  if (audioUrl.value) {
    // 已有音频，直接播放/暂停
    if (isPlaying.value) {
      audioPlayer.value.pause();
    } else {
      audioPlayer.value.play();
    }
  } else {
    // 生成语音
    await generateVoice();
  }
};

// 生成语音
const generateVoice = async () => {
  isGeneratingVoice.value = true;

  try {
    const response = await fetch('http://localhost:3000/api/voice/text-to-speech', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: answer.value,
        voice: campusStore.selectedVoiceType, // 使用用户选择的语音
        speed: campusStore.voiceSpeed, // 使用用户设置的语速
        pitch: campusStore.voicePitch, // 使用用户设置的音调
        volume: Math.round(campusStore.volume / 100 * 15) // 使用用户设置的音量
      })
    });

    const result = await response.json();

    if (result.success) {
      audioUrl.value = 'http://localhost:3000' + result.data.audioUrl;
      // 等待音频加载后自动播放
      setTimeout(() => {
        if (audioPlayer.value) {
          audioPlayer.value.volume = campusStore.volume / 100; // 设置音频音量
          audioPlayer.value.play();
        }
      }, 100);
    } else {
      alert('语音生成失败：' + result.error);
    }
  } catch (err) {
    alert('语音生成失败：' + err.message);
  } finally {
    isGeneratingVoice.value = false;
  }
};

// 停止语音
const stopVoice = () => {
  if (audioPlayer.value) {
    audioPlayer.value.pause();
    audioPlayer.value.currentTime = 0;
  }
  isPlaying.value = false;
};

// 关闭弹窗
const close = () => {
  stopVoice();
  emit('close');
};
</script>

<style scoped>
.overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.6);
  z-index: 1999;
  display: none;
}

.overlay.show {
  display: block;
}

.ai-answer-modal {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%) scale(0.9);
  width: 90%;
  max-width: 700px;
  max-height: 80vh;
  background: white;
  border-radius: 16px;
  box-shadow: 0 10px 50px rgba(0, 0, 0, 0.3);
  z-index: 2000;
  display: none;
  flex-direction: column;
  overflow: hidden;
  opacity: 0;
  transition: all 0.3s ease;
}

.ai-answer-modal.show {
  display: flex;
  opacity: 1;
  transform: translate(-50%, -50%) scale(1);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.modal-header h3 {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
}

.close-btn {
  background: rgba(255, 255, 255, 0.2);
  border: none;
  color: white;
  font-size: 28px;
  cursor: pointer;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.close-btn:hover {
  background: rgba(255, 255, 255, 0.3);
  transform: rotate(90deg);
}

.modal-body {
  flex: 1;
  padding: 24px;
  overflow-y: auto;
}

.question-section,
.answer-section {
  margin-bottom: 20px;
}

.label {
  font-size: 14px;
  font-weight: 600;
  color: #667eea;
  margin-bottom: 8px;
}

.question-text {
  padding: 12px 16px;
  background: #f8f9fa;
  border-radius: 8px;
  border-left: 4px solid #667eea;
  color: #333;
  line-height: 1.6;
}

.loading {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 20px;
  color: #666;
}

.spinner {
  width: 20px;
  height: 20px;
  border: 3px solid #f3f3f3;
  border-top: 3px solid #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.answer-text {
  padding: 16px;
  background: #e3f2fd;
  border-radius: 10px;
  color: #333;
  line-height: 1.8;
  font-size: 15px;
  min-height: 60px;
}

.cursor {
  animation: blink 1s infinite;
  color: #667eea;
  font-weight: bold;
}

@keyframes blink {
  0%, 100% { opacity: 1; }
  50% { opacity: 0; }
}

.error-text {
  padding: 16px;
  background: #fff3cd;
  border-radius: 8px;
  color: #856404;
}

.voice-controls {
  display: flex;
  gap: 12px;
  margin-top: 16px;
}

.voice-btn {
  flex: 1;
  padding: 12px 20px;
  background: linear-gradient(135deg, #2ed573 0%, #26de81 100%);
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 15px;
  font-weight: 600;
  transition: all 0.3s;
}

.voice-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(46, 213, 115, 0.4);
}

.voice-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.stop-btn {
  background: linear-gradient(135deg, #ff4757 0%, #ff6348 100%);
  flex: 0.5;
}

.stop-btn:hover:not(:disabled) {
  box-shadow: 0 4px 12px rgba(255, 71, 87, 0.4);
}

.modal-footer {
  padding: 16px 24px;
  border-top: 1px solid #eee;
  display: flex;
  justify-content: flex-end;
}

.btn-close {
  padding: 10px 24px;
  background: #6c757d;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 600;
  transition: all 0.2s;
}

.btn-close:hover {
  background: #5a6268;
}
</style>
