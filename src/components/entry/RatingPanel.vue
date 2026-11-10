<script setup>
import { computed } from 'vue';
import StarRating from '@/components/StarRating.vue';
import { formatScore } from '@/lib/format.js';
import { RATING_DIMENSIONS } from '@/lib/constants.js';
const props = defineProps({ entry: { type: Object, required: true }, distribution: { type: Array, default: () => [0, 0, 0, 0, 0] } });
const maxBar = computed(() => Math.max(...props.distribution, 1));
const bars = computed(() => [5, 4, 3, 2, 1].map((score) => ({ score, n: props.distribution[score - 1] || 0 })));
const dims = computed(() => RATING_DIMENSIONS.map((d) => ({ ...d, value: props.entry[`${d.key}_avg`] })).filter((d) => d.value != null));
</script>

<template>
  <div class="summary">
    <div v-if="entry.rating_count" class="top">
      <div class="big"><span class="avg serif">{{ formatScore(entry.rating_avg) }}</span><StarRating :value="Number(entry.rating_avg)" :size="16" /><span class="count">{{ entry.rating_count }} 人打分</span></div>
      <ul class="dist" aria-label="评分分布"><li v-for="bar in bars" :key="bar.score"><span class="mono lbl">{{ bar.score }}</span><span class="track"><span class="fill" :style="{ width: `${bar.n / maxBar * 100}%` }" /></span><span class="mono n">{{ bar.n }}</span></li></ul>
    </div>
    <div v-else class="none"><span class="avg serif muted">—</span><span class="count">暂无评分</span></div>
    <ul v-if="dims.length" class="dims"><li v-for="d in dims" :key="d.key"><span class="dim-lbl">{{ d.label }}</span><span class="meter"><span class="meter-fill" :style="{ width: `${Number(d.value) / 5 * 100}%` }" /></span><span class="mono dim-v">{{ formatScore(d.value) }}</span></li></ul>
  </div>
</template>

<style scoped>
.summary { display: flex; flex-direction: column; gap: 18px; }
.top { display: grid; grid-template-columns: auto minmax(0,1fr); align-items: center; gap: 20px; }
.big, .none { display: flex; flex-direction: column; align-items: center; gap: 6px; }
.none { flex-direction: row; gap: 12px; }
.avg { letter-spacing: -.03em; font-size: 3.5rem; font-weight: 700; line-height: .95; }
.count { font-size: var(--fs-xs); color: var(--ink-3); }
.dist { display: flex; flex-direction: column; gap: 5px; margin: 0; padding: 0; list-style: none; }
.dist li { display: grid; grid-template-columns: 12px 1fr 26px; align-items: center; gap: 8px; font-size: 11px; }
.lbl, .n { color: var(--ink-3); }
.n { text-align: right; }
.track, .meter { height: 6px; background: var(--surface-2); border-radius: 4px; overflow: hidden; }
.fill, .meter-fill { display: block; height: 100%; background: var(--star); border-radius: 4px; transform-origin: 0; animation: grow .7s var(--ease-out) both; }
.meter-fill { background: var(--accent); }
@keyframes grow { from { transform: scaleX(0); } }
.dims { display: flex; flex-direction: column; gap: 8px; margin: 0; padding: 14px 0 0; border-top: 1px dashed var(--line); list-style: none; }
.dims li { display: grid; grid-template-columns: 52px 1fr 30px; align-items: center; gap: 10px; }
.dim-lbl { font-size: var(--fs-xs); color: var(--ink-2); }
.dim-v { font-size: var(--fs-xs); text-align: right; font-weight: 600; }
</style>
