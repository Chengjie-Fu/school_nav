<template>
  <section class="recommend-panel" :class="{ compact: compactMode }">
    <div class="panel-heading">
      <div>
        <p class="eyebrow">Smart Picks</p>
        <h3>按距离推荐的 5 个景点</h3>
      </div>
      <button class="refresh-btn" type="button" @click="$emit('refresh')">刷新推荐</button>
    </div>

    <div v-if="loading" class="panel-state">
      <p>正在根据你的位置重算推荐...</p>
    </div>

    <div v-else-if="!hasLocation" class="panel-state">
      <p>先点击地图中的“定位我”，这里会自动生成最近的景点清单。</p>
    </div>

    <div v-else-if="items.length" class="card-list">
      <button
        v-for="item in items"
        :key="item.id"
        type="button"
        class="spot-card"
        :class="{ active: item.id === selectedId }"
        @click="$emit('select', item)"
      >
        <div class="spot-main">
          <p class="spot-category">{{ item.category || '校园景点' }}</p>
          <h4>{{ item.name }}</h4>
          <p class="spot-desc">{{ item.description || '已收录到校园导览库，可点击查看地图位置。' }}</p>
        </div>
        <div class="spot-meta">
          <span class="distance">{{ formatDistance(item.distance) }}</span>
          <span class="action">查看地图</span>
        </div>
      </button>
    </div>

    <div v-else class="panel-state">
      <p>暂时还没有可推荐的景点数据。</p>
    </div>
  </section>
</template>

<script setup>
defineProps({
  items: {
    type: Array,
    default: () => []
  },
  loading: {
    type: Boolean,
    default: false
  },
  hasLocation: {
    type: Boolean,
    default: false
  },
  selectedId: {
    type: [Number, String],
    default: null
  },
  compactMode: {
    type: Boolean,
    default: false
  }
});

defineEmits(['refresh', 'select']);

function formatDistance(value) {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return '等待定位';
  }
  return `${value.toFixed(2)} km`;
}
</script>

<style scoped>
.recommend-panel {
  height: 100%;
  display: flex;
  flex-direction: column;
  border-radius: 28px;
  padding: 1.3rem;
  background:
    radial-gradient(circle at top right, rgba(252, 205, 153, 0.28), transparent 32%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.96), rgba(246, 242, 233, 0.95));
  border: 1px solid rgba(121, 101, 74, 0.12);
  box-shadow: 0 24px 60px rgba(78, 58, 35, 0.12);
}

.recommend-panel.compact {
  padding: 1rem;
}

.panel-heading {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  align-items: flex-start;
  margin-bottom: 1rem;
}

.eyebrow {
  margin: 0 0 0.35rem;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  font-size: 0.72rem;
  color: #9b6b35;
}

.panel-heading h3 {
  margin: 0;
  font-size: 1.3rem;
  color: #2e2219;
}

.refresh-btn {
  border: none;
  border-radius: 999px;
  padding: 0.75rem 1rem;
  background: #2e7d6d;
  color: #fff8ef;
  font-weight: 700;
  cursor: pointer;
}

.card-list {
  display: grid;
  gap: 0.85rem;
  overflow: auto;
}

.spot-card {
  border: none;
  border-radius: 22px;
  padding: 1rem;
  background: rgba(255, 251, 247, 0.96);
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  text-align: left;
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
  border: 1px solid transparent;
}

.spot-card:hover,
.spot-card.active {
  transform: translateY(-2px);
  box-shadow: 0 18px 32px rgba(61, 40, 18, 0.12);
  border-color: rgba(46, 125, 109, 0.28);
}

.spot-main h4 {
  margin: 0.2rem 0 0.45rem;
  font-size: 1rem;
  color: #1f1814;
}

.spot-category {
  margin: 0;
  color: #9b6b35;
  font-size: 0.78rem;
  font-weight: 700;
}

.spot-desc {
  margin: 0;
  color: #69584a;
  line-height: 1.5;
  font-size: 0.9rem;
}

.spot-meta {
  min-width: 86px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: flex-end;
  gap: 0.5rem;
}

.distance {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 86px;
  padding: 0.45rem 0.7rem;
  border-radius: 999px;
  background: #f0d6b4;
  color: #5d3916;
  font-weight: 700;
  font-size: 0.82rem;
}

.action {
  color: #2e7d6d;
  font-size: 0.82rem;
  font-weight: 700;
}

.panel-state {
  flex: 1;
  display: grid;
  place-items: center;
  text-align: center;
  color: #69584a;
  line-height: 1.7;
  padding: 1.5rem;
  border-radius: 22px;
  background: rgba(255, 251, 247, 0.92);
}

@media (max-width: 900px) {
  .panel-heading {
    flex-direction: column;
  }

  .spot-card {
    flex-direction: column;
  }

  .spot-meta {
    min-width: 0;
    align-items: flex-start;
  }
}
</style>
