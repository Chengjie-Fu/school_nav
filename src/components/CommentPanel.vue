<template>
  <div class="comment-panel" :class="{ show: campusStore.commentPanelVisible }">
    <div class="comment-header">
      <h3>💬 校园评论</h3>
      <button class="close-btn" @click="campusStore.setCommentPanelVisible(false)">×</button>
    </div>
    <div class="comment-list">
      <div class="comment-item" v-for="(item, index) in campusStore.comments" :key="index">
        <div class="comment-user">
          <span>{{ item.user }}</span>
          <span class="comment-time">{{ item.time }}</span>
        </div>
        <div class="comment-content">{{ item.content }}</div>
      </div>
    </div>
    <div class="comment-input-area">
      <textarea 
        class="comment-input" 
        v-model="commentContent" 
        rows="3" 
        placeholder="写下您的评论..."
      ></textarea>
      <button class="submit-btn" @click="submitComment">发表评论</button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useCampusStore } from '@/store';

const commentContent = ref('');
const campusStore = useCampusStore();

// 提交评论
const submitComment = () => {
  const content = commentContent.value.trim();
  if (!content) return alert('请输入评论内容');
  campusStore.addComment(content);
  commentContent.value = '';
  alert('评论发表成功！');
};
</script>

<style scoped>
.comment-panel {
  position: absolute;
  left: 0;
  top: 0;
  width: 380px;
  height: 100%;
  background: white;
  box-shadow: 4px 0 30px rgba(0, 0, 0, 0.12);
  z-index: 200;
  display: none;
  flex-direction: column;
  animation: slideInLeft 0.3s ease;
}

.comment-panel.show {
  display: flex;
}

@keyframes slideInLeft {
  from { transform: translateX(-100%); }
  to { transform: translateX(0); }
}

.comment-header {
  padding: 24px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.comment-header h3 {
  font-size: 18px;
  font-weight: 700;
  margin: 0;
}

.close-btn {
  background: rgba(255, 255, 255, 0.2);
  border: none;
  color: white;
  font-size: 26px;
  cursor: pointer;
  padding: 4px 10px;
  border-radius: 6px;
  transition: all 0.2s ease;
}

.close-btn:hover {
  background: rgba(255, 255, 255, 0.3);
  transform: rotate(90deg);
}

.comment-list {
  flex: 1;
  overflow-y: auto;
  padding: 15px;
  background: #f8f9fa;
}

.comment-item {
  background: white;
  padding: 16px;
  margin-bottom: 12px;
  border-radius: 10px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  border-left: 3px solid #667eea;
  transition: all 0.2s ease;
}

.comment-item:hover {
  transform: translateX(4px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
}

.comment-user {
  font-weight: 600;
  color: #667eea;
  margin-bottom: 8px;
  display: flex;
  justify-content: space-between;
  font-size: 14px;
}

.comment-time {
  font-size: 11px;
  color: #999;
  font-weight: normal;
}

.comment-content {
  color: #444;
  line-height: 1.6;
  font-size: 14px;
}

.comment-input-area {
  padding: 20px;
  background: white;
  border-top: 1px solid #eee;
}

.comment-input {
  width: 100%;
  padding: 12px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  resize: none;
  font-family: inherit;
  margin-bottom: 12px;
  font-size: 14px;
  transition: border-color 0.2s ease;
}

.comment-input:focus {
  outline: none;
  border-color: #667eea;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
}

.submit-btn {
  width: 100%;
  padding: 12px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 15px;
  font-weight: 600;
  transition: all 0.3s ease;
}

.submit-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}
</style>