<script setup>
import { computed } from 'vue';
import StarRating from '@/components/StarRating.vue';
import { formatScore } from '@/lib/format.js';
import { RATING_DIMENSIONS } from '@/lib/constants.js';

const props = defineProps({
  entry: { type: Object, required: true },
  distribution: { type: Array, default: () => [0, 0, 0, 0, 0] }
});

const total = computed(() => props.distribution.reduce((a, b) => a + b, 0));
const maxBar = computed(() => Math.max(...props.distribution, 1));
</script>

<template>
  <div class="rating-panel">
    <div class="summary">
      <div class="score">
        <span class="num serif">{{ formatScore(entry.rating_avg) }}</span>
        <StarRating :value="Number(entry.rating_avg)" :size="14" />
        <span class="count muted">{{ entry.rating_count || 0 }} 条评价</span>
      </div>
      <div class="dist">
        <div v-for="(n, i) in distribution" :key="i" class="bar-row">
          <span class="lvl">{{ 5 - i }}</span>
          <div class="bar"><div class="fill" :style="{ width: `${(n / maxBar) * 100}%` }" /></div>
          <span class="cnt">{{ n }}</span>
        </div>
      </div>
    </div>
    <div v-if="entry.rating_count" class="dims">
      <div v-for="d in RATING_DIMENSIONS" :key="d.key" class="dim">
        <span class="label">{{ d.label }}</span>
        <span class="val mono">{{ formatScore(entry[`${d.key}_avg`]) }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.rating-panel { display: flex; flex-direction: column; gap: 16px; }
.summary { display: flex; gap: 20px; align-items: center; }
.score { display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 80px; }
.score .num { font-size: 36px; font-weight: 700; color: var(--accent); line-height: 1; }
.count { font-size: var(--fs-xs); }
.dist { flex: 1; display: flex; flex-direction: column; gap: 4px; }
.bar-row { display: flex; align-items: center; gap: 8px; font-size: var(--fs-xs); color: var(--ink-3); }
.lvl { width: 12px; text-align: center; }
.bar { flex: 1; height: 6px; background: var(--surface-2); border-radius: 3px; overflow: hidden; }
.fill { height: 100%; background: var(--star); border-radius: 3px; transition: width 400ms var(--ease-out); }
.cnt { width: 20px; text-align: right; }
.dims { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; padding-top: 12px; border-top: 1px solid var(--line); }
.dim { display: flex; flex-direction: column; gap: 2px; text-align: center; }
.label { font-size: var(--fs-xs); color: var(--ink-3); }
.val { font-size: var(--fs-sm); font-weight: 600; }
</style>
