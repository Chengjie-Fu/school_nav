<template>
  <section class="guide-dock">
    <div class="dock-header">
      <div>
        <p class="eyebrow">3D Narrator</p>
        <h3>3D 人物讲解</h3>
      </div>
      <button class="close-btn" type="button" @click="$emit('close')">收起</button>
    </div>

    <div class="avatar-stage" :class="{ speaking }">
      <div class="avatar-shadow"></div>
      <div class="avatar">
        <div class="head">
          <span class="eye left"></span>
          <span class="eye right"></span>
          <span class="mouth"></span>
        </div>
        <div class="body"></div>
      </div>
      <p class="status">{{ speaking ? '正在讲解中' : '等待下一次触发' }}</p>
    </div>

    <div class="script-box">
      <h4>当前讲解</h4>
      <p>{{ guideText || '点开右下角小机器人，或在这里选择一个景点开始解说。' }}</p>
    </div>

    <div class="mini-list">
      <button
        v-for="item in guides"
        :key="item.id"
        type="button"
        class="mini-item"
        @click="$emit('guide', item)"
      >
        <strong>{{ item.name }}</strong>
        <span>{{ typeof item.distance === 'number' ? `${item.distance.toFixed(2)} km` : '景点讲解' }}</span>
      </button>
    </div>
  </section>
</template>

<script setup>
defineProps({
  guideText: {
    type: String,
    default: ''
  },
  guides: {
    type: Array,
    default: () => []
  },
  speaking: {
    type: Boolean,
    default: false
  }
});

defineEmits(['close', 'guide']);
</script>

<style scoped>
.guide-dock {
  height: 100%;
  display: grid;
  grid-template-rows: auto auto auto 1fr;
  gap: 0.9rem;
  padding: 1rem;
  border-radius: 28px;
  background:
    radial-gradient(circle at top, rgba(120, 150, 214, 0.2), transparent 26%),
    linear-gradient(180deg, rgba(246, 250, 255, 0.98), rgba(236, 242, 250, 0.95));
  border: 1px solid rgba(74, 104, 168, 0.12);
  box-shadow: 0 24px 50px rgba(60, 86, 121, 0.12);
}

.dock-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
}

.eyebrow {
  margin: 0 0 0.35rem;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  font-size: 0.72rem;
  color: #4b6fba;
}

.dock-header h3,
.script-box h4,
.script-box p,
.status {
  margin: 0;
}

.dock-header h3 {
  color: #1f2f4d;
  font-size: 1.2rem;
}

.close-btn {
  border: none;
  border-radius: 999px;
  padding: 0.7rem 0.95rem;
  background: rgba(75, 111, 186, 0.12);
  color: #34579c;
  font-weight: 700;
  cursor: pointer;
}

.avatar-stage {
  position: relative;
  min-height: 132px;
  display: grid;
  place-items: center;
  border-radius: 22px;
  background: linear-gradient(180deg, #eaf1ff, #d9e6f6);
  overflow: hidden;
}

.avatar-shadow {
  position: absolute;
  bottom: 20px;
  width: 84px;
  height: 18px;
  border-radius: 999px;
  background: rgba(32, 57, 96, 0.14);
  filter: blur(8px);
}

.avatar {
  position: relative;
  z-index: 1;
  display: grid;
  gap: 10px;
  justify-items: center;
}

.head {
  position: relative;
  width: 58px;
  height: 58px;
  border-radius: 50%;
  background: linear-gradient(180deg, #fff2df, #f6d9ba);
  box-shadow: inset 0 -8px 10px rgba(217, 111, 65, 0.12);
}

.eye,
.mouth {
  position: absolute;
  display: block;
}

.eye {
  top: 23px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #26416a;
}

.eye.left {
  left: 17px;
}

.eye.right {
  right: 17px;
}

.mouth {
  left: 19px;
  right: 19px;
  bottom: 14px;
  height: 7px;
  border-radius: 999px;
  background: #d96f41;
}

.body {
  width: 78px;
  height: 58px;
  border-radius: 22px 22px 14px 14px;
  background: linear-gradient(180deg, #4b6fba, #7a9ce2);
}

.avatar-stage.speaking .head,
.avatar-stage.speaking .body {
  animation: bob 1.2s ease-in-out infinite;
}

.status {
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 10px;
  text-align: center;
  color: #4363aa;
  font-weight: 700;
  font-size: 0.82rem;
}

.script-box {
  padding: 0.9rem;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
}

.script-box h4 {
  color: #21345b;
  margin-bottom: 0.45rem;
}

.script-box p {
  color: #4d607f;
  line-height: 1.65;
}

.mini-list {
  display: grid;
  gap: 0.7rem;
  overflow: auto;
}

.mini-item {
  border: none;
  border-radius: 18px;
  padding: 0.85rem 0.95rem;
  text-align: left;
  background: rgba(255, 255, 255, 0.94);
  color: #21345b;
  cursor: pointer;
  display: grid;
  gap: 0.2rem;
}

.mini-item span {
  color: #4b6fba;
  font-size: 0.82rem;
}

@keyframes bob {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-4px);
  }
}
</style>
