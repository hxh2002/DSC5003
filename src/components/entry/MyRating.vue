<script setup>
import { ref, watch } from 'vue';
import StarRating from '@/components/StarRating.vue';
import { RATING_DIMENSIONS } from '@/lib/constants.js';

const props = defineProps({
  rating: Object,
  saving: Boolean
});
const emit = defineEmits(['save', 'remove']);

const score = ref(props.rating?.score ?? 0);
const dims = ref({
  taste: props.rating?.taste ?? 0,
  value: props.rating?.value ?? 0,
  vibe: props.rating?.vibe ?? 0
});

watch(() => props.rating, (r) => {
  score.value = r?.score ?? 0;
  dims.value = { taste: r?.taste ?? 0, value: r?.value ?? 0, vibe: r?.vibe ?? 0 };
}, { deep: true });

const canSave = () => score.value > 0;

function save() {
  if (!canSave() || props.saving) return;
  emit('save', { score: score.value, ...dims.value });
}
</script>

<template>
  <div class="my-rating">
    <div class="head">
      <span class="label">我的评分</span>
      <button v-if="rating" class="link-btn" :disabled="saving" @click="$emit('remove')">撤回</button>
    </div>
    <div class="score-row">
      <StarRating v-model:value="score" :read-only="false" :size="26" />
      <span class="num mono">{{ score || '—' }}</span>
    </div>
    <div class="dims">
      <div v-for="d in RATING_DIMENSIONS" :key="d.key" class="dim">
        <span class="dim-label">{{ d.label }}</span>
        <StarRating v-model:value="dims[d.key]" :read-only="false" :size="16" />
      </div>
    </div>
    <button class="btn btn-primary btn-sm btn-block" :disabled="!canSave() || saving" @click="save">
      {{ saving ? '提交中…' : rating ? '更新评分' : '提交评分' }}
    </button>
  </div>
</template>

<style scoped>
.my-rating { display: flex; flex-direction: column; gap: 12px; padding-top: 4px; }
.head { display: flex; align-items: center; justify-content: space-between; }
.label { font-size: var(--fs-sm); font-weight: 600; }
.link-btn { border: 0; background: none; color: var(--ink-3); font-size: var(--fs-xs); cursor: pointer; }
.link-btn:hover { color: var(--danger); }
.score-row { display: flex; align-items: center; gap: 10px; }
.num { font-size: var(--fs-lg); font-weight: 700; color: var(--accent); }
.dims { display: flex; flex-direction: column; gap: 8px; }
.dim { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.dim-label { font-size: var(--fs-xs); color: var(--ink-2); }
</style>
