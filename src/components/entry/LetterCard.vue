<script setup>
import { computed } from 'vue';
import { formatDate } from '@/lib/format.js';
const props = defineProps({ entry: { type: Object, required: true } });
const avoid = computed(() => props.entry.kind === 'avoid');
const paragraphs = computed(() => (props.entry.letter || '').split(/\n+/).map((p) => p.trim()).filter(Boolean));
</script>

<template>
  <div class="letter-wrap">
    <article class="paper" :class="{ avoid }">
      <header class="paper-head"><span class="eyebrow">{{ avoid ? 'Warning Note' : 'Letter of Recommendation' }}</span><span class="eyebrow">{{ formatDate(entry.created_at) }}</span></header>
      <p class="salute serif">{{ avoid ? '各位研究员：' : '致各位饭友：' }}</p>
      <div v-if="paragraphs.length" class="body serif"><p v-for="(p, i) in paragraphs" :key="i">{{ p }}</p></div>
      <p v-else class="body serif blank">（信纸还空着）</p>
      <footer class="sign serif"><span>—— 研究员 <RouterLink v-if="entry.author_id" :to="`/u/${entry.author_id}`" class="author">{{ entry.author_name || '匿名' }}</RouterLink><span v-else class="author">群友</span></span><span class="mono date">{{ formatDate(entry.created_at) }}</span></footer>
    </article>
    <aside v-if="entry.tips" class="note"><span class="note-tape" aria-hidden="true" /><span class="note-title serif">备注</span><p>{{ entry.tips }}</p></aside>
  </div>
</template>

<style scoped>
.letter-wrap { display: flex; flex-direction: column; gap: 20px; position: relative; }
.paper { position: relative; background: repeating-linear-gradient(to bottom, transparent 0 calc(2em - 1px), color-mix(in srgb, var(--line) 70%, transparent) calc(2em - 1px) 2em), var(--surface); border: 1px solid var(--line); border-radius: var(--radius-md); box-shadow: var(--shadow-1); font-size: var(--fs-md); background-position: 0 1.3em; padding: clamp(22px,4vw,40px) clamp(20px,4vw,44px) clamp(20px,3vw,32px); line-height: 2; }
.paper::before { content: ''; position: absolute; top: 0; bottom: 0; left: clamp(12px,2.4vw,26px); width: 1px; background: color-mix(in srgb, var(--accent) 35%, transparent); }
.paper.avoid::before { background: color-mix(in srgb, var(--danger) 45%, transparent); }
.paper.avoid { background: repeating-linear-gradient(to bottom, transparent 0 calc(2em - 1px), color-mix(in srgb, var(--danger) 14%, transparent) calc(2em - 1px) 2em), color-mix(in srgb, var(--danger-soft) 40%, var(--surface)); }
.paper-head { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 8px; line-height: 1.6; }
.salute { font-weight: 700; }
.body p { text-indent: 2em; white-space: pre-wrap; word-break: break-word; }
.blank { color: var(--ink-3); }
.sign { display: flex; flex-direction: column; align-items: flex-end; margin-top: 12px; line-height: 1.8; }
.author { border-bottom: 1px solid; font-weight: 700; }
a.author:hover { color: var(--accent); }
.date { font-size: var(--fs-xs); color: var(--ink-3); }
.note { position: relative; align-self: flex-start; background: var(--amber-soft); max-width: min(100%,380px); color: var(--ink); box-shadow: var(--shadow-2); font-size: var(--fs-base); border-radius: 2px 2px 14px; margin-left: clamp(0px,3vw,28px); padding: 22px 20px 18px; line-height: 1.7; transform: rotate(-1.2deg); }
.note-tape { position: absolute; top: -10px; left: 50%; margin-left: -36px; width: 72px; height: 20px; background: color-mix(in srgb, var(--surface) 65%, transparent); border: 1px solid color-mix(in srgb, var(--line-strong) 50%, transparent); transform: rotate(3deg); }
.note-title { display: block; color: var(--amber); margin-bottom: 4px; font-weight: 700; }
.note p { white-space: pre-wrap; word-break: break-word; }
</style>
