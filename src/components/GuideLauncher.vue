<template>
  <div class="guide-launcher">
    <button class="guide-bot" type="button" @click="open = !open" :class="{ active: open }">
      <span class="bot-head"></span>
      <span class="bot-eye left"></span>
      <span class="bot-eye right"></span>
      <span class="bot-mouth"></span>
    </button>

    <transition name="float">
      <div v-if="open" class="guide-menu">
        <div class="menu-header">
          <p class="eyebrow">Guide Mode</p>
          <h4>校园讲解助手</h4>
        </div>

        <p class="menu-copy">
          {{ selectedAttraction ? `当前聚焦：${selectedAttraction.name}` : '先点一个景点，再让助手开始讲解。' }}
        </p>

        <button class="menu-action primary" type="button" @click="$emit('guide')">
          快速讲解
        </button>

        <button class="menu-action" type="button" @click="$emit('toggle-3d')">
          {{ use3D ? '关闭 3D 人物' : '启用 3D 人物' }}
        </button>

        <p v-if="guideText" class="transcript">{{ guideText }}</p>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { ref } from 'vue';

defineProps({
  use3D: {
    type: Boolean,
    default: false
  },
  selectedAttraction: {
    type: Object,
    default: null
  },
  guideText: {
    type: String,
    default: ''
  }
});

defineEmits(['toggle-3d', 'guide']);

const open = ref(false);
</script>

<style scoped>
.guide-launcher {
  position: fixed;
  right: 24px;
  bottom: 28px;
  z-index: 40;
}

.guide-bot {
  position: relative;
  width: 78px;
  height: 78px;
  border: none;
  border-radius: 28px;
  cursor: pointer;
  background:
    radial-gradient(circle at 30% 25%, #fef3dc, transparent 24%),
    linear-gradient(145deg, #d96f41, #6c9a8b);
  box-shadow: 0 18px 35px rgba(44, 53, 49, 0.28);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.guide-bot:hover,
.guide-bot.active {
  transform: translateY(-3px);
  box-shadow: 0 24px 42px rgba(44, 53, 49, 0.34);
}

.bot-head,
.bot-eye,
.bot-mouth {
  position: absolute;
  display: block;
}

.bot-head {
  inset: 14px;
  border-radius: 24px;
  background: rgba(249, 244, 237, 0.95);
}

.bot-eye {
  top: 31px;
  width: 9px;
  height: 9px;
  background: #23413b;
  border-radius: 50%;
}

.bot-eye.left {
  left: 26px;
}

.bot-eye.right {
  right: 26px;
}

.bot-mouth {
  left: 28px;
  right: 28px;
  bottom: 24px;
  height: 8px;
  border-radius: 999px;
  background: linear-gradient(90deg, #d96f41, #cba267);
}

.guide-menu {
  position: absolute;
  right: 0;
  bottom: 96px;
  width: min(320px, calc(100vw - 32px));
  padding: 1rem;
  border-radius: 24px;
  background: rgba(253, 250, 245, 0.97);
  border: 1px solid rgba(53, 81, 74, 0.12);
  box-shadow: 0 24px 46px rgba(42, 49, 46, 0.22);
}

.menu-header h4,
.menu-copy,
.transcript {
  margin: 0;
}

.eyebrow {
  margin: 0 0 0.35rem;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  font-size: 0.7rem;
  color: #8c6436;
}

.menu-header h4 {
  color: #1f1814;
}

.menu-copy {
  margin-top: 0.6rem;
  line-height: 1.6;
  color: #5a4b41;
}

.menu-action {
  width: 100%;
  margin-top: 0.8rem;
  padding: 0.85rem 1rem;
  border: none;
  border-radius: 18px;
  background: rgba(108, 154, 139, 0.12);
  color: #27574d;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

.menu-action.primary {
  background: #d96f41;
  color: #fff9f0;
}

.transcript {
  margin-top: 0.85rem;
  padding: 0.8rem;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.88);
  color: #44514c;
  line-height: 1.65;
  max-height: 140px;
  overflow: auto;
}

.float-enter-active,
.float-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.float-enter-from,
.float-leave-to {
  opacity: 0;
  transform: translateY(12px);
}
</style>
