<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import AppIcon from '@/components/AppIcon.vue';
import EntryCover from '@/components/EntryCover.vue';
import EmptyState from '@/components/EmptyState.vue';
import StarRating from '@/components/StarRating.vue';
import { useTaxonomy } from '@/composables/useTaxonomy.js';
import { listEntries } from '@/services/entries.service.js';
import { errorMessage } from '@/lib/errors.js';
import { formatKm, formatPrice, formatScore } from '@/lib/format.js';
const { categories, load } = useTaxonomy();
const groups = [
  { key: 'mode', label: '方式', options: [[null, '都行'], ['dine_in', '到店'], ['delivery', '外卖']] },
  { key: 'km', label: '最远', options: [[null, '不限'], [2, '2km'], [10, '10km'], [30, '30km']] },
  { key: 'price', label: '人均上限', options: [[null, '不限'], [20, '¥20'], [50, '¥50'], [100, '¥100']] }
];
const sticks = [{ h:118,r:-14 },{ h:132,r:-8 },{ h:124,r:-3 },{ h:140,r:2 },{ h:120,r:7 },{ h:130,r:12 },{ h:112,r:17 }];
const filters = ref({ mode:null, km:null, price:null, cat:null });
const pool = ref([]), loading = ref(true), error = ref(''), state = ref('idle'), tick = ref(null), tickKey = ref(0), picked = ref(null), chosenStick = ref(3), resultEl = ref(null);
let timer, debounce, request = 0, previous;
const hasFilters = computed(() => Object.values(filters.value).some(v => v != null));
async function fetchPool() {
  const current = ++request;
  loading.value = true; error.value = ''; picked.value = null; tick.value = null; state.value = 'idle';
  try {
    const f = filters.value;
    const res = await listEntries({ kind:'recommend', mode:f.mode, kmMax:f.km, priceMax:f.price, categoryId:f.cat, sort:'recent', limit:200 });
    if (current === request) pool.value = res.rows;
  } catch (e) { if (current === request) { error.value = errorMessage(e); pool.value = []; } }
  finally { if (current === request) loading.value = false; }
}
watch(filters, () => { clearTimeout(debounce); loading.value = true; debounce = setTimeout(fetchPool, 200); }, { deep:true });
function select(key, value) { if (state.value !== 'drawing') filters.value[key] = filters.value[key] === value && value !== null ? null : value; }
function reset() { filters.value = { mode:null, km:null, price:null, cat:null }; }
function random(exclude) { const choices = pool.value.filter(e => e.id !== exclude); const rows = choices.length ? choices : pool.value; return rows[Math.floor(Math.random() * rows.length)]; }
function roll() {
  if (loading.value || !pool.value.length || state.value === 'drawing') return;
  clearTimeout(timer);
  const final = random(previous); previous = final.id;
  state.value = 'drawing'; picked.value = null; chosenStick.value = Math.floor(Math.random()*sticks.length);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const total = reduced ? 1 : Math.min(26, Math.max(8, pool.value.length*3)); let count = 0;
  function step() {
    count++; tick.value = count >= total ? final : random(tick.value?.id); tickKey.value++;
    if (count >= total) { timer = setTimeout(async () => { picked.value = final; state.value = 'done'; await nextTick(); if (resultEl.value?.getBoundingClientRect().bottom > window.innerHeight) resultEl.value.scrollIntoView({ behavior:reduced ? 'auto' : 'smooth', block:'nearest' }); }, reduced ? 0 : 380); }
    else timer = setTimeout(step, 50 + (count/total)**2.6*320);
  }
  step();
}
function keydown(e) { if (e.code === 'Space' && e.target === document.body) { e.preventDefault(); roll(); } }
onMounted(() => { load().catch(() => {}); fetchPool(); window.addEventListener('keydown', keydown); });
onBeforeUnmount(() => { request++; clearTimeout(timer); clearTimeout(debounce); window.removeEventListener('keydown', keydown); });
const meta = computed(() => {
  const e = picked.value;
  return e ? [e.category_name && {icon:'bowl',text:e.category_name}, (e.district_name || e.area) && {icon:'compass',text:e.district_name || e.area}, e.drive_km != null && {icon:'car',text:[formatKm(e.drive_km), e.drive_min != null && `${e.drive_min} 分钟`].filter(Boolean).join(' · ')}, e.price != null && {icon:'wallet',text:`${formatPrice(e.price)}/人`}, e.delivery && {icon:'bike',text:e.delivery_spot ? `外卖 · ${e.delivery_spot}` : '可外卖'}].filter(Boolean) : [];
});
</script>
<template>
  <div class="pick container">
    <header class="head"><span class="eyebrow">Daily Draw · 抽签</span><h1>今天吃什么</h1></header>
    <div class="layout">
      <section class="conditions panel" aria-label="条件">
        <div v-for="group in groups" :key="group.key" class="cond"><span class="eyebrow">{{ group.label }}</span><div class="segmented" role="radiogroup" :aria-label="group.label"><button v-for="[value, label] in group.options" :key="label" type="button" role="radio" :aria-checked="filters[group.key] === value" @click="select(group.key, value)">{{ label }}</button></div></div>
        <div v-if="categories.length" class="cond"><span class="eyebrow">品类</span><div class="cats"><button class="chip chip-sm" :aria-pressed="filters.cat === null" @click="select('cat', null)">全部</button><button v-for="c in categories" :key="c.id" class="chip chip-sm" :aria-pressed="filters.cat === c.id" @click="select('cat', c.id)">{{ c.name }}</button></div></div>
        <p class="pool mono"><span v-if="loading" class="skeleton pool-skel" /><template v-else>签筒里 <b>{{ pool.length }}</b> 支签</template></p>
      </section>
      <section class="stage" :class="state" aria-live="polite">
        <EmptyState v-if="error && !loading" icon="refresh" title="签筒打不开" :text="error"><button class="btn" @click="fetchPool">重试</button></EmptyState>
        <EmptyState v-else-if="!loading && !pool.length" icon="dice" title="没有符合条件的店"><button v-if="hasFilters" class="btn" @click="reset">放宽条件</button></EmptyState>
        <template v-else>
          <div class="tube-wrap" aria-hidden="true"><div class="tube" :class="{ shaking: state === 'drawing' }"><span v-for="(stick, i) in sticks" :key="i" class="stick" :class="{ out:state === 'done' && i === chosenStick }" :style="{ '--h':`${stick.h}px`, '--r':`${stick.r}deg`, '--x':`${(i-3)*13}px` }" /><span class="tube-body"><span class="tube-label serif">签</span></span></div></div>
          <div class="ticker" :class="{ settled:state === 'done' }"><template v-if="tick"><span :key="`s${tickKey}`" class="mono tick-no">No.{{ String(tick.id).padStart(3, '0') }}</span><span :key="`n${tickKey}`" class="serif tick-name">{{ tick.name }}</span></template><span v-else class="serif tick-name idle-name">摇一签，交给天意</span></div>
          <button v-if="state !== 'done'" class="btn btn-primary btn-lg draw-btn" :disabled="loading || state === 'drawing' || !pool.length" @click="roll"><AppIcon name="dice" :size="20" />{{ state === 'drawing' ? '抽签中…' : '抽签' }}</button>
        </template>
      </section>
      <Transition name="reveal"><section v-if="picked" :key="picked.id" ref="resultEl" class="result card"><div class="result-cover"><EntryCover :entry="picked" ratio="16 / 9" /><span class="stamp result-stamp">就它</span></div><div class="result-body"><h2 class="result-name">{{ picked.name }}</h2><div v-if="picked.rating_count" class="result-score"><StarRating :value="Number(picked.rating_avg)" :size="14" /><b class="mono">{{ formatScore(picked.rating_avg) }}</b><span class="muted">{{ picked.rating_count }} 人</span></div><ul v-if="meta.length" class="result-meta"><li v-for="m in meta" :key="m.icon"><AppIcon :name="m.icon" :size="15" />{{ m.text }}</li></ul><p v-if="picked.letter" class="result-letter serif clamp-3">{{ picked.letter }}</p><div class="result-actions"><RouterLink :to="`/entry/${picked.id}`" class="btn btn-primary btn-lg"><AppIcon name="check" :size="18" />就它了</RouterLink><button class="btn btn-lg" @click="roll"><AppIcon name="refresh" :size="18" />再抽一次</button></div></div></section></Transition>
    </div>
  </div>
</template>
<style scoped>
.pick { padding-top:clamp(24px,5vw,56px); }
.head { display:flex; flex-direction:column; gap:6px; margin-bottom:clamp(20px,3vw,32px); }
.head h1 { font-size:var(--fs-2xl); }
.layout { display:grid; grid-template:"cond stage" "cond result" 1fr / 320px minmax(0,1fr); align-items:start; gap:24px clamp(24px,4vw,48px); }
.conditions { grid-area:cond; display:flex; flex-direction:column; gap:18px; position:sticky; top:calc(var(--nav-h) + 20px); }
.cond { display:flex; flex-direction:column; gap:8px; }
.segmented { display:grid; grid-auto-columns:1fr; grid-auto-flow:column; padding:3px; border:1px solid var(--line); border-radius:var(--radius-pill); background:var(--surface-2); }
.segmented button { height:36px; border:0; border-radius:var(--radius-pill); background:none; color:var(--ink-2); font-size:var(--fs-sm); font-weight:600; transition:background-color var(--dur),color var(--dur-fast),box-shadow var(--dur); }
.segmented button[aria-checked=true] { background:var(--surface); color:var(--ink); box-shadow:var(--shadow-1); }
.cats { display:flex; flex-wrap:wrap; gap:6px; }.cats .chip { height:30px; }
.pool { border-top:1px dashed var(--line); font-size:var(--fs-sm); color:var(--ink-3); padding-top:12px; }.pool b { color:var(--accent); font-size:var(--fs-md); }.pool-skel { display:inline-block; width:110px; height:16px; }
.stage { grid-area:stage; display:flex; flex-direction:column; justify-content:center; align-items:center; gap:22px; min-height:380px; padding:clamp(24px,4vw,40px) 16px; border:1px dashed var(--line-strong); border-radius:var(--radius-xl); background:radial-gradient(ellipse at 50% 30%,var(--accent-wash),transparent 70%),var(--bg-elev); }
.tube-wrap { display:flex; align-items:flex-end; height:220px; }.tube { transform-origin:50% 100%; width:120px; height:150px; position:relative; }.tube.shaking { animation:shake .26s ease-in-out infinite; }
@keyframes shake { 0%,100% { transform:rotate(0); }25% { transform:rotate(-7deg) translateY(-3px); }75% { transform:rotate(7deg) translateY(-3px); } }
.stick { position:absolute; bottom:40px; left:50%; width:9px; height:var(--h); margin-left:-4.5px; background:linear-gradient(to bottom,var(--accent) 0 14px,var(--amber-soft) 14px); border:1px solid color-mix(in srgb,var(--amber) 40%,transparent); transform-origin:50% 100%; transform:translateX(var(--x)) rotate(var(--r)); transition:transform .62s var(--ease-spring); border-radius:3px 3px 1px 1px; }
.stick.out { transform:translateX(var(--x)) rotate(var(--r)) translateY(-64px); box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 25%,transparent); }
.tube-body { position:absolute; inset:0; z-index:1; display:grid; place-items:center; background:linear-gradient(90deg,color-mix(in srgb,var(--ink) 12%,transparent),transparent 30%,transparent 70%,color-mix(in srgb,var(--ink) 16%,transparent)),var(--accent); box-shadow:var(--shadow-2),inset 0 6px 0 color-mix(in srgb,var(--accent-ink) 60%,transparent); border-radius:10px 10px 22px 22px; }
.tube-label { display:grid; place-items:center; width:46px; height:60px; background:var(--accent-contrast); color:var(--accent-ink); border-radius:4px; font-size:28px; font-weight:800; }
.ticker { display:flex; flex-direction:column; align-items:center; gap:4px; padding:12px 20px; width:min(100%,520px); min-height:84px; text-align:center; border-radius:var(--radius-md); background:var(--surface); border:1px solid var(--line); transition:border-color var(--dur),box-shadow var(--dur); overflow:hidden; }.ticker.settled { border-color:var(--accent); box-shadow:0 0 0 4px color-mix(in srgb,var(--accent) 14%,transparent); }
.tick-no { letter-spacing:.1em; color:var(--ink-3); font-size:11px; animation:tick-in .14s var(--ease-out); }.tick-name { font-size:var(--fs-lg); font-weight:700; line-height:1.35; animation:tick-in .14s var(--ease-out); }.idle-name { color:var(--ink-3); margin-block:auto; font-weight:400; animation:none; }.settled .tick-name { color:var(--accent); animation:pop .42s var(--ease-spring); }
@keyframes tick-in { from { opacity:0; filter:blur(2px); transform:translateY(60%); } }
.draw-btn { min-width:180px; height:52px; font-size:var(--fs-md); }
.result { grid-area:result; display:grid; grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr); overflow:hidden; }.result-cover { min-height:100%; position:relative; }.result-cover :deep(.cover) { height:100%; }.result-stamp { font-size:var(--fs-lg); background:color-mix(in srgb,var(--surface) 82%,transparent); animation:stamp-in .6s var(--ease-out) .26s both; padding:6px 14px; position:absolute; bottom:16px; right:16px; }.result-body { display:flex; flex-direction:column; gap:12px; padding:clamp(18px,3vw,28px); }.result-name { font-size:var(--fs-xl); }.result-score { display:flex; align-items:center; gap:8px; font-size:var(--fs-sm); }.result-meta { display:flex; flex-wrap:wrap; gap:6px 16px; list-style:none; margin:0; padding:0; font-size:var(--fs-sm); color:var(--ink-2); }.result-meta li { display:inline-flex; align-items:center; gap:5px; }.result-letter { border-left:2px solid var(--accent-soft); color:var(--ink-2); padding-left:12px; line-height:1.8; }.result-actions { display:flex; flex-wrap:wrap; gap:10px; margin-top:auto; padding-top:6px; }.result-actions .btn { flex:1; min-width:140px; }
.reveal-enter-active { transition:opacity .36s var(--ease-out),transform .52s var(--ease-spring); }.reveal-leave-active { transition:opacity .16s var(--ease-out),transform .16s var(--ease-out); }.reveal-enter-from { opacity:0; transform:perspective(900px) translateY(28px) rotateX(18deg) scale(.96); }.reveal-leave-to { opacity:0; transform:scale(.98); }
@media (max-width:1100px) { .result { grid-template-columns:1fr; } }
@media (max-width:899px) { .layout { grid-template-rows:none; grid-template-columns:minmax(0,1fr); grid-template-areas:"cond" "stage" "result"; gap:16px; }.conditions { gap:14px; padding:16px; position:static; }.cats { scrollbar-width:none; flex-wrap:nowrap; margin-inline:-16px; padding-inline:16px; overflow-x:auto; }.cats::-webkit-scrollbar { display:none; }.cats .chip { flex-shrink:0; }.stage { gap:16px; min-height:0; }.tube-wrap { height:190px; }.tube { transform:scale(.9); }.tube.shaking { animation-name:shake-sm; }.draw-btn { width:100%; max-width:360px; } }
@keyframes shake-sm { 0%,100% { transform:scale(.9); }25% { transform:scale(.9) rotate(-7deg) translateY(-3px); }75% { transform:scale(.9) rotate(7deg) translateY(-3px); } }
@media (orientation:landscape) and (max-height:520px) { .tube-wrap { height:150px; }.stage { min-height:0; } }
</style>
