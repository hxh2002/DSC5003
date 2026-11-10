<script setup>
import { computed } from 'vue';
import EntryCard from './entry/EntryCard.vue';
import { formatPrice, formatKm } from '@/lib/format.js';
const props = defineProps({ entry: { type: Object, required: true }, authorName: String });
const avoid = computed(() => props.entry.kind === 'avoid');
const facts = computed(() => [props.entry.category_name, props.entry.district_name, formatPrice(props.entry.price) && `${formatPrice(props.entry.price)}/人`, formatKm(props.entry.drive_km) && `驾车 ${formatKm(props.entry.drive_km)}`, props.entry.hours].filter(Boolean));
const date = new Date().toISOString().slice(0, 10).replaceAll('-', '.');
</script>
<template>
  <div class="preview">
    <div class="card-wrap" inert><EntryCard :entry="entry" /></div>
    <article class="paper" :class="{ avoid }">
      <header class="paper-head"><span class="eyebrow">{{ avoid ? 'Field Warning' : 'Letter of Recommendation' }}</span><span class="mono serial">{{ entry.id ? `No.${String(entry.id).padStart(3, '0')}` : 'No.—' }}</span></header>
      <h3 class="title">{{ entry.name || '未命名' }}</h3><p v-if="facts.length" class="facts">{{ facts.join(' · ') }}</p>
      <p class="salute serif">{{ avoid ? '各位同学请注意：' : '致 城大（东莞）的同学们：' }}</p>
      <p v-if="entry.letter" class="body serif">{{ entry.letter }}</p><div v-else class="lines" aria-hidden="true"><span /><span /><span /></div>
      <p v-if="entry.tips" class="tips">附：{{ entry.tips }}</p>
      <ul v-if="entry.tag_names?.length" class="tags"><li v-for="tag in entry.tag_names" :key="tag">#{{ tag }}</li></ul>
      <footer class="sign"><span class="serif">研究员 {{ authorName || '—' }}</span><span class="mono muted">{{ date }}</span></footer>
    </article>
  </div>
</template>
<style scoped>
.preview { display: flex; flex-direction: column; gap: 16px; }
.paper { position: relative; border-radius: var(--radius-sm); border: 1px solid var(--line); background-color: var(--bg-elev); background-image: repeating-linear-gradient(180deg, transparent 0 27px, color-mix(in srgb, var(--line) 70%, transparent) 27px 28px); box-shadow: var(--shadow-2); padding: 22px 22px 18px; }
.paper:before { content: ''; position: absolute; inset: 0 auto 0 0; width: 4px; border-radius: var(--radius-sm) 0 0 var(--radius-sm); background: var(--accent); opacity: .7; }
.paper.avoid:before { background: var(--danger); }
.paper-head { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
.serial { font-size: var(--fs-xs); color: var(--ink-3); }
.title { margin-top: 6px; font-size: var(--fs-lg); word-break: break-word; }
.facts { margin-top: 4px; color: var(--ink-3); font-size: var(--fs-xs); }
.salute { margin-top: 16px; color: var(--ink-2); font-weight: 600; }
.body { white-space: pre-wrap; word-break: break-word; max-height: 336px; margin-top: 4px; line-height: 28px; overflow: hidden; mask-image: linear-gradient(#000 85%, transparent); }
.lines { display: flex; flex-direction: column; gap: 14px; margin-top: 12px; }
.lines span { height: 8px; background: var(--surface-2); border-radius: 4px; }
.lines span:last-child { width: 60%; }
.tips { margin-top: 12px; font-size: var(--fs-sm); color: var(--ink-2); white-space: pre-wrap; }
.tags { display: flex; flex-wrap: wrap; gap: 4px 10px; margin: 12px 0 0; padding: 0; list-style: none; font-size: var(--fs-xs); color: var(--accent-ink); }
.sign { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin-top: 18px; padding-top: 10px; border-top: 1px dashed var(--line-strong); font-size: var(--fs-sm); }
.sign .mono { font-size: var(--fs-xs); }
</style>
