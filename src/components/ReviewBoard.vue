<template>
  <section class="review-board">
    <div class="review-header">
      <div>
        <p class="eyebrow">Community</p>
        <h3>评论区</h3>
      </div>
      <span class="count">{{ comments.length }} 条</span>
    </div>

    <div class="review-list">
      <article v-for="comment in comments" :key="comment.id" class="review-card">
        <div class="review-meta">
          <div>
            <h4>{{ comment.user_name || '访客' }}</h4>
            <p>{{ comment.attraction_name || '校园随手记' }}</p>
          </div>
          <time>{{ formatTime(comment.created_at) }}</time>
        </div>
        <p class="review-content">{{ comment.content }}</p>
        <img
          v-if="comment.image_url"
          class="review-image"
          :src="getAssetUrl(comment.image_url)"
          alt="评论配图"
        />
      </article>

      <div v-if="!comments.length" class="empty-state">
        <p>还没有评论，欢迎留下第一条校园体验。</p>
      </div>
    </div>

    <form class="composer" @submit.prevent="submit">
      <div class="field-row">
        <input v-model.trim="form.userName" type="text" maxlength="24" placeholder="昵称" />
        <select v-model="form.attractionId">
          <option value="">选择关联景点</option>
          <option v-for="item in attractions" :key="item.id" :value="String(item.id)">
            {{ item.name }}
          </option>
        </select>
      </div>

      <textarea
        v-model.trim="form.content"
        rows="4"
        maxlength="280"
        placeholder="写下你的观感、建议，或上传一张现场照片。"
      ></textarea>

      <div class="composer-footer">
        <label class="upload-btn">
          <input type="file" accept="image/*" @change="handleFileChange" />
          <span>{{ form.image ? '已选择图片' : '上传图片' }}</span>
        </label>
        <button class="submit-btn" type="submit" :disabled="submitting || !canSubmit">
          {{ submitting ? '提交中...' : '发布评论' }}
        </button>
      </div>

      <div v-if="previewUrl" class="preview-wrap">
        <img :src="previewUrl" alt="图片预览" />
        <button type="button" class="clear-btn" @click="clearImage">移除图片</button>
      </div>
    </form>
  </section>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { getAssetUrl } from '@/api/client';

const props = defineProps({
  comments: {
    type: Array,
    default: () => []
  },
  attractions: {
    type: Array,
    default: () => []
  },
  selectedAttractionId: {
    type: [Number, String],
    default: ''
  },
  submitting: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(['submit']);

const form = reactive({
  userName: '',
  attractionId: '',
  content: '',
  image: null
});
const previewUrl = ref('');

watch(
  () => props.selectedAttractionId,
  (value) => {
    if (value && !form.attractionId) {
      form.attractionId = String(value);
    }
  },
  { immediate: true }
);

const canSubmit = computed(() => form.content && form.attractionId);

function handleFileChange(event) {
  const [file] = event.target.files || [];
  form.image = file || null;
  previewUrl.value = file ? URL.createObjectURL(file) : '';
}

function clearImage() {
  form.image = null;
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value);
  }
  previewUrl.value = '';
}

function submit() {
  if (!canSubmit.value) return;

  emit('submit', {
    userName: form.userName || '访客',
    attractionId: form.attractionId,
    content: form.content,
    image: form.image
  });

  form.content = '';
  form.image = null;
  clearImage();
}

function formatTime(value) {
  if (!value) return '刚刚';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${date.getMonth() + 1}月${date.getDate()}日 ${String(date.getHours()).padStart(
    2,
    '0'
  )}:${String(date.getMinutes()).padStart(2, '0')}`;
}
</script>

<style scoped>
.review-board {
  height: 100%;
  display: grid;
  grid-template-rows: auto 1fr auto;
  gap: 1rem;
  padding: 1.3rem;
  border-radius: 28px;
  background:
    radial-gradient(circle at 10% 10%, rgba(102, 180, 161, 0.24), transparent 24%),
    linear-gradient(180deg, rgba(252, 255, 252, 0.97), rgba(238, 246, 243, 0.95));
  border: 1px solid rgba(46, 125, 109, 0.12);
  box-shadow: 0 24px 60px rgba(35, 89, 76, 0.12);
}

.review-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.eyebrow {
  margin: 0 0 0.35rem;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  font-size: 0.72rem;
  color: #2e7d6d;
}

.review-header h3 {
  margin: 0;
  color: #18332f;
  font-size: 1.3rem;
}

.count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 64px;
  padding: 0.45rem 0.7rem;
  border-radius: 999px;
  background: rgba(46, 125, 109, 0.1);
  color: #25685a;
  font-weight: 700;
}

.review-list {
  overflow: auto;
  display: grid;
  gap: 0.85rem;
}

.review-card,
.empty-state {
  padding: 1rem;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.94);
}

.review-meta {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 0.75rem;
}

.review-meta h4,
.review-meta p,
.review-content {
  margin: 0;
}

.review-meta h4 {
  color: #15302b;
}

.review-meta p,
.review-meta time {
  color: #64837b;
  font-size: 0.82rem;
}

.review-content {
  color: #35514a;
  line-height: 1.7;
}

.review-image {
  width: 100%;
  margin-top: 0.9rem;
  border-radius: 18px;
  object-fit: cover;
  max-height: 180px;
}

.composer {
  display: grid;
  gap: 0.8rem;
  padding: 1rem;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.92);
}

.field-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.7rem;
}

.composer input,
.composer select,
.composer textarea {
  width: 100%;
  border: 1px solid rgba(53, 81, 74, 0.14);
  border-radius: 16px;
  padding: 0.85rem 1rem;
  font: inherit;
  background: #fbfefd;
  color: #18332f;
}

.composer textarea {
  resize: vertical;
  min-height: 110px;
}

.composer-footer {
  display: flex;
  justify-content: space-between;
  gap: 0.8rem;
}

.upload-btn,
.submit-btn,
.clear-btn {
  border: none;
  border-radius: 999px;
  font: inherit;
  font-weight: 700;
}

.upload-btn {
  position: relative;
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.8rem 1rem;
  background: rgba(46, 125, 109, 0.1);
  color: #25685a;
  cursor: pointer;
}

.upload-btn input {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
}

.submit-btn {
  padding: 0.8rem 1.2rem;
  background: #c46c3a;
  color: #fff8ef;
  cursor: pointer;
}

.submit-btn:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.preview-wrap {
  display: flex;
  align-items: center;
  gap: 0.8rem;
}

.preview-wrap img {
  width: 92px;
  height: 92px;
  object-fit: cover;
  border-radius: 18px;
}

.clear-btn {
  padding: 0.7rem 1rem;
  background: rgba(196, 108, 58, 0.12);
  color: #a14f22;
  cursor: pointer;
}

.empty-state {
  display: grid;
  place-items: center;
  text-align: center;
  color: #64837b;
  min-height: 150px;
}

@media (max-width: 900px) {
  .field-row,
  .composer-footer {
    grid-template-columns: 1fr;
    flex-direction: column;
  }
}
</style>
