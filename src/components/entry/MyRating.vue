<script setup>
import { computed, ref, watch } from 'vue';
import StarRating from '@/components/StarRating.vue';
import { RATING_DIMENSIONS } from '@/lib/constants.js';
const props = defineProps({ rating: Object, saving: Boolean });
const emit = defineEmits(['save', 'remove']);
const draft = ref({ score: 0, taste: 0, value: 0, vibe: 0 });
const expanded = ref(false);
const words = ['', '踩雷', '一般', '还行', '推荐', '封神'];
function reset() {
  const r = props.rating;
  draft.value = { score: r?.score || 0, taste: r?.taste || 0, value: r?.value || 0, vibe: r?.vibe || 0 };
  expanded.value = !!(r?.taste || r?.value || r?.vibe);
}
watch(() => props.rating, reset, { immediate: true, deep: true });
const changed = computed(() => ['score', 'taste', 'value', 'vibe'].some((key) => (draft.value[key] || 0) !== (props.rating?.[key] || 0)));
function save() {
  if (!draft.value.score || !changed.value || props.saving) return;
  const r = draft.value;
  emit('save', { score: r.score, taste: r.taste || null, value: r.value || null, vibe: r.vibe || null });
}
</script>

<template>
  <div class="mine">
    <div class="head"><span class="eyebrow">我的评分</span><span v-if="rating" class="badge badge-ok">已评</span></div>
    <div class="score-row"><StarRating v-model="draft.score" interactive :size="30" /><Transition name="word" mode="out-in"><span :key="draft.score" class="word serif" :class="`s${draft.score}`">{{ words[draft.score] || '点星打分' }}</span></Transition></div>
    <button v-if="!expanded" type="button" class="more-btn" @click="expanded = true">+ 分项打分</button>
    <Transition name="fade"><ul v-if="expanded" class="dims"><li v-for="d in RATING_DIMENSIONS" :key="d.key"><span class="dim-lbl">{{ d.label }}</span><StarRating v-model="draft[d.key]" interactive :size="18" /></li></ul></Transition>
    <div class="actions"><button v-if="rating" type="button" class="btn btn-ghost btn-sm" :disabled="saving" @click="emit('remove')">撤回</button><span class="spacer" /><button v-if="rating && changed" type="button" class="btn btn-ghost btn-sm" :disabled="saving" @click="reset">还原</button><button type="button" class="btn btn-primary btn-sm" :disabled="!draft.score || !changed || saving" @click="save">{{ saving ? '保存中' : rating ? '更新' : '提交评分' }}</button></div>
  </div>
</template>

<style scoped>
.mine { display: flex; flex-direction: column; gap: 10px; }
.head { display: flex; justify-content: space-between; align-items: center; }
.score-row { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; }
.score-row :deep(.stars) { margin-left: -4px; }
.word { min-width: 4em; font-size: var(--fs-lg); color: var(--ink-3); font-weight: 700; }
.word.s1 { color: var(--danger); }
.word.s2, .word.s3 { color: var(--amber); }
.word.s4, .word.s5 { color: var(--accent); }
.word.s5 { text-shadow: 0 0 18px color-mix(in srgb, var(--accent) 40%, transparent); }
.word-enter-active { transition: opacity .2s var(--ease-out), transform .36s var(--ease-spring); }
.word-leave-active { transition: opacity .12s, transform .12s; }
.word-enter-from { opacity: 0; transform: translateY(8px) scale(.8); }
.word-leave-to { opacity: 0; transform: translateY(-6px); }
.more-btn { align-self: flex-start; min-height: 32px; padding: 0; font-size: var(--fs-xs); color: var(--ink-3); background: none; border: 0; font-weight: 600; }
.more-btn:hover { color: var(--accent); }
.dims { display: flex; flex-direction: column; gap: 2px; margin: 0; padding: 0; list-style: none; }
.dims li { display: flex; align-items: center; gap: 12px; }
.dim-lbl { width: 52px; font-size: var(--fs-xs); color: var(--ink-2); }
.actions { display: flex; align-items: center; gap: 8px; padding-top: 4px; }
</style>
