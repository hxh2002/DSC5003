<script setup>
import { computed } from 'vue';
import AppIcon from './AppIcon.vue';
import UserAvatar from './UserAvatar.vue';
import EmptyState from './EmptyState.vue';
import { toast } from '@/composables/useToast.js';
import { formatDate } from '@/lib/format.js';
const props = defineProps({ account: { type:Object, required:true } });
const code = computed(() => props.account.invite_code || '');
const url = computed(() => `${window.location.origin}/register?code=${encodeURIComponent(code.value)}`);
const used = computed(() => props.account.invited_count || 0);
const quota = computed(() => props.account.invite_quota || 0);
const left = computed(() => Math.max(0, quota.value-used.value));
const progress = computed(() => quota.value ? Math.min(100,used.value/quota.value*100) : 100);
const canShare = typeof navigator.share === 'function';
async function copy(value, label) {
  try { await navigator.clipboard.writeText(value); }
  catch {
    const input = document.createElement('textarea'); input.value = value; input.setAttribute('readonly',''); input.style.position='fixed'; input.style.opacity='0'; document.body.appendChild(input); input.select();
    const ok = document.execCommand('copy'); input.remove();
    if (!ok) { toast.error('复制失败'); return; }
  }
  toast.success(`${label}已复制`);
}
async function share() { try { await navigator.share({ title:'美食研究计划 · 邀请',text:`邀请码 ${code.value}`,url:url.value }); } catch(e) { if (e?.name !== 'AbortError') await copy(url.value,'邀请链接'); } }
</script>
<template>
  <div class="invite"><div class="ticket" :class="{ empty:left === 0 }"><div class="stub-main"><span class="eyebrow">Invitation · 邀请函</span><div class="code mono" aria-label="邀请码"><span v-for="(digit,i) in code" :key="i" class="digit" :style="{ '--i':i }">{{ digit }}</span></div><div class="actions"><button class="btn btn-sm" @click="copy(code,'邀请码')"><AppIcon name="copy" :size="14" />复制邀请码</button><button class="btn btn-sm" :disabled="!left" @click="copy(url,'邀请链接')"><AppIcon name="link" :size="14" />复制链接</button><button v-if="canShare" class="btn btn-primary btn-sm" :disabled="!left" @click="share"><AppIcon name="share" :size="14" />分享</button></div></div><div class="perf" aria-hidden="true" /><div class="stub-side"><span class="eyebrow">剩余</span><strong class="left mono">{{ left }}</strong><span class="mono of">{{ used }} / {{ quota }}</span><span v-if="!left" class="stamp done">已满</span></div></div>
    <div class="quota"><div class="quota-bar" role="progressbar" :aria-valuenow="used" :aria-valuemax="quota" aria-valuemin="0"><span :style="{ width:`${progress}%` }" /></div><span class="mono quota-text">已邀请 {{ used }} 人 · 名额 {{ quota }}</span></div>
    <section><h3 class="list-title">已邀请的研究员</h3><ul v-if="account.invitees?.length" class="list"><li v-for="(person,i) in account.invitees" :key="person.id" class="rise" :style="{ '--i':i }"><RouterLink :to="`/u/${person.id}`" class="person"><UserAvatar :src="person.avatar_url" :name="person.display_name" :size="36" /><span class="person-name">{{ person.display_name }}</span><span class="mono muted date">{{ formatDate(person.created_at) }}</span></RouterLink></li></ul><EmptyState v-else icon="users" title="还没有人用你的邀请码" /></section>
  </div>
</template>
<style scoped>
.invite { display:flex; flex-direction:column; gap:20px; }.ticket { display:grid; grid-template-columns:minmax(0,1fr) auto auto; border-radius:var(--radius-lg); background:radial-gradient(circle at 0 50%,var(--bg) 0 12px,transparent 12.5px),radial-gradient(circle at 100% 50%,var(--bg) 0 12px,transparent 12.5px),linear-gradient(135deg,var(--accent-wash),var(--surface) 60%); border:1px solid var(--line); box-shadow:var(--shadow-2); position:relative; overflow:hidden; }.stub-main { display:flex; flex-direction:column; gap:14px; min-width:0; padding:24px 20px 22px 32px; }.code { display:flex; flex-wrap:wrap; gap:6px; color:var(--accent-ink); font-size:clamp(1.5rem,1rem + 2.4vw,2.5rem); font-weight:700; }.digit { display:inline-grid; place-items:center; border-radius:var(--radius-xs); background:var(--surface); border:1px solid var(--line); width:1.15em; height:1.45em; box-shadow:var(--shadow-1); animation:rise var(--dur-slow) var(--ease-out) both; animation-delay:calc(var(--i)*50ms); }.digit:nth-child(4) { margin-right:.3em; }.actions { display:flex; flex-wrap:wrap; gap:8px; }.actions .btn { height:40px; }.perf { border-left:2px dashed var(--line-strong); width:0; margin:16px 0; }.stub-side { display:flex; flex-direction:column; justify-content:center; align-items:center; gap:2px; min-width:112px; padding:20px 28px 20px 22px; position:relative; }.left { color:var(--ink); font-size:2.5rem; line-height:1; }.of { font-size:var(--fs-xs); color:var(--ink-3); }.done { font-size:var(--fs-xs); animation:stamp-in .52s var(--ease-spring) both; padding:2px 6px; position:absolute; top:12px; right:10px; }.quota { display:flex; align-items:center; gap:12px; }.quota-bar { background:var(--surface-3); border-radius:6px; flex:1; height:6px; overflow:hidden; }.quota-bar span { display:block; border-radius:inherit; background:var(--accent); height:100%; transition:width .6s var(--ease-out); }.quota-text { font-size:var(--fs-xs); color:var(--ink-3); white-space:nowrap; }.list-title { font-size:var(--fs-md); margin-bottom:8px; }.list { display:grid; grid-template-columns:repeat(auto-fill,minmax(240px,1fr)); gap:8px; margin:0; padding:0; list-style:none; }.person { display:flex; align-items:center; gap:12px; padding:10px 14px; border:1px solid var(--line); border-radius:var(--radius-md); background:var(--surface); min-height:56px; transition:border-color var(--dur-fast),transform var(--dur-fast) var(--ease-out); }.person:hover { border-color:var(--line-strong); transform:translateY(-1px); }.person-name { text-overflow:ellipsis; white-space:nowrap; flex:1; min-width:0; font-weight:600; overflow:hidden; }.date { font-size:var(--fs-xs); }
@media (max-width:599px) { .ticket { background:linear-gradient(135deg,var(--accent-wash),var(--surface) 60%); grid-template-columns:1fr; }.stub-main { padding:22px 20px 18px; }.perf { border-left:0; border-top:2px dashed var(--line-strong); width:auto; height:0; margin:0 16px; }.stub-side { flex-direction:row; justify-content:flex-start; gap:10px; padding:14px 20px; }.left { font-size:1.75rem; }.actions .btn { flex:1; } }
</style>
