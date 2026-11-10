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
const pool = ref([]), loading = ref(true), error = ref(''), state = ref('idle'), phase = ref('idle'), tick = ref(null), tickKey = ref(0), picked = ref(null), chosenStick = ref(3), resultEl = ref(null), progress = ref(0);
let frame, debounce, request = 0, drawRequest = 0, previous;
const hasFilters = computed(() => Object.values(filters.value).some(v => v != null));
const phaseLabel = computed(() => ({ idle:'一餐一签，好好吃饭', charging:'让选择，轻一点', shaking:'摇一摇，寻找今日好味', slowing:'好味道，就要出现', revealing:'你的今日好味', done:'今日好味，已为你选好' })[phase.value]);
function stopDraw() { cancelAnimationFrame(frame); drawRequest++; }
async function fetchPool() {
  const current = ++request;
  stopDraw();
  loading.value = true; error.value = ''; picked.value = null; tick.value = null; state.value = 'idle'; phase.value = 'idle'; progress.value = 0;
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
async function roll() {
  if (loading.value || !pool.value.length || state.value === 'drawing') return;
  stopDraw();
  const current = drawRequest;
  const final = random(previous);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  state.value = 'drawing'; phase.value = 'charging'; progress.value = 0;
  picked.value = null; tick.value = null; chosenStick.value = Math.floor(Math.random()*sticks.length);
  async function finish() {
    if (current !== drawRequest) return;
    previous = final.id; tick.value = final; tickKey.value++;
    picked.value = final; state.value = 'done'; phase.value = 'done'; progress.value = 1;
    await nextTick();
    if (current === drawRequest && resultEl.value?.getBoundingClientRect().bottom > window.innerHeight) resultEl.value.scrollIntoView({ behavior:reduced ? 'auto' : 'smooth', block:'nearest' });
  }
  if (reduced) { await finish(); return; }
  let start, lastTick = -Infinity, finalShown = false;
  function animate(now) {
    if (current !== drawRequest) return;
    start ??= now;
    const elapsed = now - start;
    progress.value = Math.min(elapsed / 3250, 1);
    phase.value = elapsed < 300 ? 'charging' : elapsed < 1800 ? 'shaking' : elapsed < 2600 ? 'slowing' : 'revealing';
    if (elapsed >= 3250) { finish(); return; }
    if (elapsed >= 2600) {
      if (!finalShown) { tick.value = final; tickKey.value++; finalShown = true; }
    } else if (elapsed >= 300 && elapsed - lastTick >= 75 + Math.pow(Math.max(0, (elapsed - 1200) / 1400), 2) * 240) {
      tick.value = random(tick.value?.id); tickKey.value++; lastTick = elapsed;
    }
    frame = requestAnimationFrame(animate);
  }
  frame = requestAnimationFrame(animate);
}
function keydown(e) { if (e.code === 'Space' && !e.repeat && e.target === document.body) { e.preventDefault(); roll(); } }
onMounted(() => { load().catch(() => {}); fetchPool(); window.addEventListener('keydown', keydown); });
onBeforeUnmount(() => { request++; stopDraw(); clearTimeout(debounce); window.removeEventListener('keydown', keydown); });
const meta = computed(() => {
  const e = picked.value;
  return e ? [e.category_name && {icon:'bowl',text:e.category_name}, (e.district_name || e.area) && {icon:'compass',text:e.district_name || e.area}, e.drive_km != null && {icon:'car',text:[formatKm(e.drive_km), e.drive_min != null && `${e.drive_min} 分钟`].filter(Boolean).join(' · ')}, e.price != null && {icon:'wallet',text:`${formatPrice(e.price)}/人`}, e.delivery && {icon:'bike',text:e.delivery_spot ? `外卖 · ${e.delivery_spot}` : '可外卖'}].filter(Boolean) : [];
});
</script>
<template>
  <div class="pick container">
    <header class="head"><span class="eyebrow">Daily Draw · 抽签</span><h1>今天吃什么</h1></header>
    <div class="layout">
      <section class="conditions panel" aria-label="条件" :inert="state === 'drawing'">
        <div v-for="group in groups" :key="group.key" class="cond"><span class="eyebrow">{{ group.label }}</span><div class="segmented" role="radiogroup" :aria-label="group.label"><button v-for="[value, label] in group.options" :key="label" type="button" role="radio" :aria-checked="filters[group.key] === value" @click="select(group.key, value)">{{ label }}</button></div></div>
        <div v-if="categories.length" class="cond"><span class="eyebrow">品类</span><div class="cats"><button class="chip chip-sm" :aria-pressed="filters.cat === null" @click="select('cat', null)">全部</button><button v-for="c in categories" :key="c.id" class="chip chip-sm" :aria-pressed="filters.cat === c.id" @click="select('cat', c.id)">{{ c.name }}</button></div></div>
        <p class="pool mono"><span v-if="loading" class="skeleton pool-skel" /><template v-else>签筒里 <b>{{ pool.length }}</b> 支签</template></p>
      </section>
      <section class="stage" :class="[state, `phase-${phase}`]" :aria-busy="state === 'drawing'">
        <EmptyState v-if="error && !loading" icon="refresh" title="签筒打不开" :text="error"><button class="btn" @click="fetchPool">重试</button></EmptyState>
        <EmptyState v-else-if="!loading && !pool.length" icon="dice" title="没有符合条件的店"><button v-if="hasFilters" class="btn" @click="reset">放宽条件</button></EmptyState>
        <template v-else>
          <div class="stage-caption"><span class="caption-line" /><span>{{ phaseLabel }}</span><span class="caption-line" /></div>
          <div class="tube-wrap" aria-hidden="true">
            <div class="halo halo-outer" /><div class="halo halo-inner" />
            <div class="celebration"><i v-for="i in 12" :key="i" :style="{ '--angle':`${i * 30}deg`, '--delay':`${i % 3 * 35}ms` }" /></div>
            <div class="tube-shadow" />
            <div class="tube-float"><div class="tube">
              <span v-for="(stick, i) in sticks" :key="i" class="stick" :class="{ chosen:i === chosenStick }" :style="{ '--h':`${stick.h}px`, '--r':`${stick.r}deg`, '--x':`${(i-3)*13}px`, '--delay':`${i * -47}ms`, '--lift':`${8 + i % 3 * 5}px` }"><span class="stick-mark">吉</span></span>
              <span class="tube-body"><span class="tube-rim" /><span class="tube-label serif">签<small>今日好味</small></span><span class="tube-foot" /></span>
            </div></div>
          </div>
          <div class="ticker" :class="{ settled:state === 'done' || phase === 'revealing' }" aria-hidden="true"><template v-if="tick"><span class="mono tick-no">{{ phase === 'revealing' || state === 'done' ? '今日之选' : '好味寻觅中' }} · No.{{ String(tick.id).padStart(3, '0') }}</span><span :key="tickKey" class="serif tick-name">{{ tick.name }}</span></template><span v-else class="serif tick-name idle-name">摇一签，交给天意</span></div>
          <div class="draw-control"><button class="btn btn-primary btn-lg draw-btn" :disabled="loading || state === 'drawing' || !pool.length" @click="roll"><AppIcon :name="state === 'done' ? 'refresh' : 'dice'" :size="20" />{{ state === 'drawing' ? '好味酝酿中…' : state === 'done' ? '再抽一签' : '抽一支好味签' }}</button><span class="draw-hint">{{ state === 'drawing' ? '不着急，让好味道自己出现' : state === 'done' ? '听天意，也听自己的心意' : '点击抽签，也可按空格键' }}</span></div>
          <div class="draw-progress" aria-hidden="true"><span :style="{ transform:`scaleX(${progress})` }" /></div>
        </template>
      </section>
      <span class="sr-only" role="status" aria-live="polite">{{ state === 'drawing' ? '正在抽签，请稍候' : picked ? `抽签结果：${picked.name}` : '' }}</span>
      <Transition name="reveal"><section v-if="picked" :key="picked.id" ref="resultEl" class="result card"><div class="result-cover"><EntryCover :entry="picked" ratio="16 / 9" /><span class="stamp result-stamp">就它</span></div><div class="result-body"><span class="eyebrow result-eyebrow">YOUR DAILY PICK · 今日好味</span><h2 class="result-name">{{ picked.name }}</h2><div v-if="picked.rating_count" class="result-score"><StarRating :value="Number(picked.rating_avg)" :size="14" /><b class="mono">{{ formatScore(picked.rating_avg) }}</b><span class="muted">{{ picked.rating_count }} 人</span></div><ul v-if="meta.length" class="result-meta"><li v-for="m in meta" :key="m.icon"><AppIcon :name="m.icon" :size="15" />{{ m.text }}</li></ul><p v-if="picked.letter" class="result-letter serif clamp-3">{{ picked.letter }}</p><div class="result-actions"><RouterLink :to="`/entry/${picked.id}`" class="btn btn-primary btn-lg"><AppIcon name="check" :size="18" />就它了</RouterLink><button class="btn btn-lg" @click="roll"><AppIcon name="refresh" :size="18" />再抽一次</button></div></div></section></Transition>
    </div>
  </div>
</template>
<style scoped>
.pick { padding-top:clamp(24px,5vw,56px); }
.head { display:flex; flex-direction:column; gap:6px; margin-bottom:clamp(20px,3vw,32px); }
.head h1 { font-size:var(--fs-2xl); }
.layout { display:grid; grid-template:"cond stage" "cond result" 1fr / 320px minmax(0,1fr); align-items:start; gap:24px clamp(24px,4vw,48px); }
.conditions { grid-area:cond; display:flex; flex-direction:column; gap:18px; position:sticky; top:calc(var(--nav-h) + 20px); transition:opacity .3s; }
.conditions[inert] { opacity:.6; }
.cond { display:flex; flex-direction:column; gap:8px; }
.segmented { display:grid; grid-auto-columns:1fr; grid-auto-flow:column; padding:3px; border:1px solid var(--line); border-radius:var(--radius-pill); background:var(--surface-2); }
.segmented button { height:36px; border:0; border-radius:var(--radius-pill); background:none; color:var(--ink-2); font-size:var(--fs-sm); font-weight:600; transition:background-color var(--dur),color var(--dur-fast),box-shadow var(--dur); }
.segmented button[aria-checked=true] { background:var(--surface); color:var(--ink); box-shadow:var(--shadow-1); }
.cats { display:flex; flex-wrap:wrap; gap:6px; }.cats .chip { height:30px; }
.pool { border-top:1px dashed var(--line); font-size:var(--fs-sm); color:var(--ink-3); padding-top:12px; }.pool b { color:var(--accent); font-size:var(--fs-md); }.pool-skel { display:inline-block; width:110px; height:16px; }
.stage { grid-area:stage; position:relative; isolation:isolate; overflow:hidden; display:flex; flex-direction:column; justify-content:center; align-items:center; gap:20px; min-height:520px; padding:28px 24px; border:1px solid var(--line-strong); border-radius:var(--radius-xl); background:radial-gradient(ellipse at 50% 38%,var(--accent-wash),transparent 72%),var(--bg-elev); transition:border-color .5s; }
.stage.done { border-color:color-mix(in srgb,var(--accent) 45%,var(--line)); }
.stage-caption { display:flex; align-items:center; justify-content:center; gap:12px; color:var(--ink-3); font-size:12px; letter-spacing:.16em; min-height:20px; }
.caption-line { width:24px; height:1px; background:var(--line-strong); }
.tube-wrap { position:relative; display:flex; align-items:flex-end; justify-content:center; width:280px; height:250px; flex-shrink:0; }
.halo { position:absolute; top:18px; left:50%; width:218px; height:218px; border:1px solid color-mix(in srgb,var(--amber) 16%,transparent); border-radius:50%; transform:translateX(-50%); pointer-events:none; transition:opacity .5s,transform .8s var(--ease-out); }
.halo-inner { width:174px; height:174px; top:40px; border-style:dashed; opacity:.6; }
.drawing .halo-outer { animation:halo-breathe 1.2s ease-in-out infinite; }
.phase-revealing .halo, .done .halo { transform:translateX(-50%) scale(1.12); opacity:.35; }
.tube-shadow { position:absolute; bottom:-7px; width:142px; height:18px; border-radius:50%; background:radial-gradient(ellipse,color-mix(in srgb,var(--ink) 19%,transparent),transparent 70%); transform:scaleX(1); }
.tube-float { position:relative; width:120px; height:158px; animation:float 4s ease-in-out infinite; }
.tube { transform-origin:50% 90%; width:120px; height:158px; position:relative; }
.drawing .tube-float, .done .tube-float { animation:none; }
.phase-charging .tube { animation:charge .3s var(--ease-out) both; }
.phase-shaking .tube { animation:shake .24s ease-in-out infinite; }
.phase-slowing .tube { animation:settle .8s ease-out both; }
.phase-revealing .tube { animation:release .65s var(--ease-out) both; }
.phase-shaking .tube-shadow { animation:shadow-shake .24s ease-in-out infinite; }
.stick { position:absolute; bottom:42px; left:50%; width:10px; height:var(--h); margin-left:-5px; background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--amber) 18%,transparent)),linear-gradient(to bottom,var(--accent) 0 17px,var(--amber-soft) 17px); border:1px solid color-mix(in srgb,var(--amber) 50%,transparent); transform-origin:50% 100%; transform:translateX(var(--x)) rotate(var(--r)); border-radius:3px 3px 1px 1px; }
.stick-mark { position:absolute; top:23px; left:0; width:100%; text-align:center; font-family:var(--font-serif); font-size:8px; color:var(--amber); }
.phase-shaking .stick { animation:stick-rattle .24s ease-in-out var(--delay) infinite; }
.phase-slowing .stick { animation:stick-rattle .4s ease-in-out var(--delay) 2; }
.phase-revealing .stick.chosen, .done .stick.chosen { z-index:2; height:140px; animation:draw-stick .65s var(--ease-out) both; }
.tube-body { position:absolute; inset:0; z-index:1; display:grid; place-items:center; background:repeating-linear-gradient(90deg,transparent 0 15px,color-mix(in srgb,var(--accent-ink) 14%,transparent) 16px 17px),linear-gradient(90deg,color-mix(in srgb,var(--ink) 18%,transparent),transparent 32%,color-mix(in srgb,var(--accent-contrast) 9%,transparent) 50%,transparent 70%,color-mix(in srgb,var(--ink) 24%,transparent)),var(--accent); box-shadow:var(--shadow-2),inset 1px 0 0 color-mix(in srgb,var(--accent-contrast) 28%,transparent); border-radius:12px 12px 26px 26px; }
.tube-rim { position:absolute; top:0; left:-3px; right:-3px; height:12px; border-radius:6px; background:var(--accent); border-top:3px solid color-mix(in srgb,var(--amber) 65%,var(--accent)); box-shadow:0 3px 5px color-mix(in srgb,var(--ink) 18%,transparent),inset 0 -2px 0 var(--accent-ink); }
.tube-foot { position:absolute; bottom:12px; left:6px; right:6px; height:5px; border-block:1px solid color-mix(in srgb,var(--amber-soft) 45%,transparent); border-radius:0 0 12px 12px; }
.tube-label { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px; width:54px; height:78px; background:var(--accent-contrast); color:var(--accent-ink); border:3px double color-mix(in srgb,var(--amber) 65%,var(--accent-contrast)); box-shadow:0 3px 7px color-mix(in srgb,var(--ink) 12%,transparent); border-radius:5px; font-size:32px; line-height:1; font-weight:800; transform:rotate(-3deg); }
.tube-label small { font-size:8px; letter-spacing:.12em; font-weight:400; }
.celebration { position:absolute; left:50%; top:115px; width:0; height:0; pointer-events:none; }
.celebration i { position:absolute; width:5px; height:10px; border-radius:2px; background:var(--accent); opacity:0; }
.celebration i:nth-child(even) { background:var(--amber); width:4px; height:4px; border-radius:50%; }
.phase-revealing .celebration i { animation:celebrate .85s var(--ease-out) var(--delay) both; }
.ticker { display:flex; flex-direction:column; justify-content:center; align-items:center; gap:7px; padding:12px 20px; width:min(100%,440px); height:88px; text-align:center; border-radius:var(--radius-md); background:color-mix(in srgb,var(--surface) 85%,transparent); border:1px solid var(--line); transition:border-color .4s,box-shadow .4s,background-color .4s; overflow:hidden; }
.ticker.settled { border-color:color-mix(in srgb,var(--accent) 55%,var(--line)); box-shadow:0 0 0 4px color-mix(in srgb,var(--accent) 7%,transparent); background:var(--surface); }
.tick-no { letter-spacing:.1em; color:var(--ink-3); font-size:10px; }
.tick-name { display:block; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:var(--fs-lg); font-weight:700; line-height:1.5; animation:tick-in .16s var(--ease-out) both; }
.idle-name { color:var(--ink-3); font-weight:400; animation:none; }
.settled .tick-name { color:var(--accent); animation:name-reveal .6s var(--ease-out) both; }
.draw-control { display:flex; flex-direction:column; align-items:center; gap:10px; width:100%; }
.draw-btn { min-width:220px; height:52px; font-size:var(--fs-md); transition:transform .2s,box-shadow .2s; }
.draw-btn:not(:disabled):hover { transform:translateY(-2px); box-shadow:0 6px 18px color-mix(in srgb,var(--accent) 22%,transparent); }
.draw-btn:not(:disabled):active { transform:translateY(1px) scale(.97); }
.draw-hint { color:var(--ink-3); font-size:11px; letter-spacing:.04em; }
.draw-progress { position:absolute; bottom:0; left:0; right:0; height:3px; opacity:0; transition:opacity .3s; }
.drawing .draw-progress { opacity:1; }
.draw-progress span { display:block; width:100%; height:100%; background:var(--accent); transform-origin:left; }
.result { grid-area:result; display:grid; grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr); overflow:hidden; scroll-margin-block:calc(var(--nav-h) + 24px) 96px; }
.result-cover { min-height:100%; position:relative; overflow:hidden; }.result-cover :deep(.cover) { height:100%; }
.result-stamp { font-size:var(--fs-lg); background:color-mix(in srgb,var(--surface) 90%,transparent); animation:stamp-land .65s var(--ease-out) .28s both; padding:6px 14px; position:absolute; bottom:16px; right:16px; }
.result-body { display:flex; flex-direction:column; gap:12px; padding:clamp(18px,3vw,28px); }.result-eyebrow { color:var(--accent); font-size:10px; }.result-name { font-size:var(--fs-xl); }.result-score { display:flex; align-items:center; gap:8px; font-size:var(--fs-sm); }.result-meta { display:flex; flex-wrap:wrap; gap:6px 16px; list-style:none; margin:0; padding:0; font-size:var(--fs-sm); color:var(--ink-2); }.result-meta li { display:inline-flex; align-items:center; gap:5px; }.result-letter { border-left:2px solid var(--accent-soft); color:var(--ink-2); padding-left:12px; line-height:1.8; }.result-actions { display:flex; flex-wrap:wrap; gap:10px; margin-top:auto; padding-top:6px; }.result-actions .btn { flex:1; min-width:140px; }
.reveal-enter-active { transition:opacity .5s var(--ease-out),transform .65s var(--ease-out); }.reveal-leave-active { position:absolute; visibility:hidden; transition:opacity .1s; }.reveal-enter-from { opacity:0; transform:translateY(24px) scale(.98); }.reveal-leave-to { opacity:0; }
.reveal-enter-active .result-body > * { animation:detail-in .5s var(--ease-out) .12s both; }.reveal-enter-active .result-body > :nth-child(n+3) { animation-delay:.22s; }.reveal-enter-active .result-actions { animation-delay:.3s; }
@keyframes float { 0%,100% { transform:translateY(0) rotate(-2deg); } 50% { transform:translateY(-7px) rotate(1deg); } }
@keyframes charge { 0% { transform:translateY(0); } 70% { transform:translateY(5px) rotate(-5deg); } 100% { transform:translateY(0) rotate(-8deg); } }
@keyframes shake { 0%,100% { transform:rotate(-8deg) translateX(-2px); } 50% { transform:rotate(8deg) translateX(2px) translateY(-4px); } }
@keyframes settle { 0% { transform:rotate(-8deg); } 22% { transform:rotate(7deg) translateY(-3px); } 48% { transform:rotate(-5deg); } 72% { transform:rotate(3deg); } 100% { transform:rotate(0); } }
@keyframes release { 0% { transform:translateY(0); } 30% { transform:translateY(5px); } 65% { transform:translateY(-3px); } 100% { transform:translateY(0); } }
@keyframes stick-rattle { 0%,100% { transform:translateX(var(--x)) rotate(var(--r)); } 50% { transform:translateX(var(--x)) translateY(calc(-1 * var(--lift))) rotate(calc(var(--r) + 3deg)); } }
@keyframes draw-stick { 0% { transform:translateX(var(--x)) rotate(var(--r)); } 60% { transform:translateX(0) translateY(-99px) rotate(5deg); } 80% { transform:translateX(0) translateY(-88px) rotate(-2deg); } 100% { transform:translateX(0) translateY(-90px) rotate(0); } }
@keyframes halo-breathe { 0%,100% { opacity:.35; transform:translateX(-50%) scale(.98); } 50% { opacity:.9; transform:translateX(-50%) scale(1.07); } }
@keyframes shadow-shake { 0%,100% { transform:translateX(-5px) scaleX(.94); opacity:.7; } 50% { transform:translateX(5px) scaleX(1.06); opacity:1; } }
@keyframes celebrate { 0% { opacity:0; transform:rotate(var(--angle)) translateY(-45px) scale(.5); } 18% { opacity:1; } 100% { opacity:0; transform:rotate(var(--angle)) translateY(-135px) rotate(80deg) scale(.3); } }
@keyframes tick-in { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:translateY(0); } }
@keyframes name-reveal { from { opacity:.4; transform:translateY(6px) scale(.96); } to { opacity:1; transform:translateY(0) scale(1); } }
@keyframes stamp-land { 0% { opacity:0; transform:scale(1.6) rotate(-18deg); } 65% { opacity:1; transform:scale(.94) rotate(-9deg); } 100% { opacity:1; transform:scale(1) rotate(-9deg); } }
@keyframes detail-in { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
@media (max-width:1100px) { .result { grid-template-columns:1fr; } }
@media (max-width:899px) { .layout { grid-template-rows:none; grid-template-columns:minmax(0,1fr); grid-template-areas:"cond" "stage" "result"; gap:16px; }.conditions { gap:14px; padding:16px; position:static; }.cats { scrollbar-width:none; flex-wrap:nowrap; margin-inline:-16px; padding-inline:16px; overflow-x:auto; }.cats::-webkit-scrollbar { display:none; }.cats .chip { flex-shrink:0; }.stage { gap:16px; min-height:480px; padding:24px 16px; }.tube-wrap { width:250px; height:230px; }.tube-float { zoom:.9; }.halo-outer { width:200px; height:200px; }.halo-inner { width:156px; height:156px; }.draw-btn { width:100%; max-width:360px; }.stage-caption { font-size:11px; letter-spacing:.1em; } }
@media (orientation:landscape) and (max-height:520px) { .stage { min-height:0; gap:12px; }.tube-wrap { height:195px; }.tube-float { zoom:.8; } }
@media (prefers-reduced-motion:reduce) { .stage *, .result *, .reveal-enter-active, .reveal-leave-active { animation:none !important; transition:none !important; }.done .stick.chosen { transform:translateX(0) translateY(-90px); }.reveal-enter-from { transform:none; }.draw-btn:not(:disabled):hover, .draw-btn:not(:disabled):active { transform:none; } }
</style>
