<script setup>
import { onBeforeUnmount, ref } from 'vue';
import { toast } from '@/composables/useToast.js';
import { errorMessage } from '@/lib/errors.js';
const props = defineProps({ email: { type: String, required: true }, title: { type: String, default: '去邮箱看看' }, resend: Function });
const seconds = ref(60);
const busy = ref(false);
let timer;
function countdown() {
  seconds.value = 60;
  clearInterval(timer);
  timer = setInterval(() => { seconds.value--; if (seconds.value <= 0) clearInterval(timer); }, 1000);
}
countdown();
onBeforeUnmount(() => clearInterval(timer));
async function resend() {
  if (!props.resend || busy.value || seconds.value > 0) return;
  busy.value = true;
  try { await props.resend(); toast.success('已重新发送'); countdown(); }
  catch (e) { toast.error(errorMessage(e)); }
  finally { busy.value = false; }
}
</script>
<template>
  <div class="sent">
    <svg class="envelope" viewBox="0 0 160 120" aria-hidden="true">
      <rect class="env-back" x="16" y="34" width="128" height="80" rx="8" />
      <g class="letter"><rect x="30" y="40" width="100" height="66" rx="4" /><path d="M44 56h56M44 66h72M44 76h40" /></g>
      <path class="env-front" d="M16 50v56a8 8 0 0 0 8 8h112a8 8 0 0 0 8-8V50L80 86z" />
      <path class="env-flap" d="M16 42a8 8 0 0 1 8-8h112a8 8 0 0 1 8 8L80 78z" />
    </svg>
    <span class="stamp sent-stamp">已寄出</span>
    <h2>{{ title }}</h2><p class="mono addr">{{ email }}</p>
    <div class="actions"><slot /><button v-if="props.resend" type="button" class="btn btn-ghost" :disabled="busy || seconds > 0" @click="resend">{{ seconds > 0 ? `重新发送 · ${seconds}s` : '重新发送' }}</button></div>
  </div>
</template>
<style scoped>
.sent { text-align: center; display: flex; flex-direction: column; align-items: center; gap: 10px; position: relative; }
.envelope { width: 168px; height: auto; animation: bob 4s var(--ease-in-out) 1.4s infinite alternate; margin-bottom: 8px; overflow: visible; }
.env-back { fill: var(--surface-3); }
.letter rect { fill: var(--surface); stroke: var(--line-strong); }
.letter path { stroke: var(--line-strong); stroke-width: 3px; stroke-linecap: round; }
.letter { animation: slide-in .7s var(--ease-out) .15s both; }
.env-front { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.5px; stroke-linejoin: round; }
.env-flap { fill: var(--accent-wash); stroke: var(--accent); stroke-width: 1.5px; stroke-linejoin: round; transform-box: fill-box; transform-origin: 50% 0; animation: flap .52s var(--ease-out) .8s both; }
.sent-stamp { position: absolute; top: 54px; right: calc(50% - 104px); font-size: var(--fs-xs); animation: stamp-in .52s var(--ease-spring) 1.2s both; padding: 2px 8px; }
h2 { font-size: var(--fs-xl); }
.addr { color: var(--ink-2); font-size: var(--fs-sm); word-break: break-all; }
.actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 12px; }
@keyframes slide-in { from { opacity: 0; transform: translateY(-56px); } to { opacity: 1; transform: none; } }
@keyframes flap { from { transform: scaleY(-1); } to { transform: scaleY(1); } }
@keyframes bob { to { transform: translateY(-6px); } }
@media (prefers-reduced-motion: reduce) { .envelope, .letter, .env-flap, .sent-stamp { animation: none; } }
</style>
