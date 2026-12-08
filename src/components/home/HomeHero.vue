<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import AppIcon from '@/components/AppIcon.vue';
import EntryCover from '@/components/EntryCover.vue';
import CountUp from './CountUp.vue';
import { formatScore, serialNo } from '@/lib/format.js';

const props = defineProps({
  stats: Object,
  categories: { type: Array, default: () => [] },
  specimen: Object
});

const router = useRouter();
const q = ref('');
const categoryPage = ref(0);
const categoryRail = ref(null);
const hovered = ref(false);
const focused = ref(false);
const paused = ref(false);
const reducedMotion = ref(false);
const pageVisible = ref(false);
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const categoryPages = computed(() => {
  const top = props.categories.slice(0, 8);
  return Array.from({ length: Math.ceil(top.length / 2) }, (_, i) => top.slice(i * 2, i * 2 + 2));
});
const visibleCategories = computed(() => categoryPages.value[categoryPage.value] ?? categoryPages.value[0]);

watch([categoryPages, categoryPage, paused, hovered, focused, pageVisible, reducedMotion], (_, __, onCleanup) => {
  if (categoryPages.value.length < 2 || paused.value || hovered.value || focused.value || !pageVisible.value || reducedMotion.value) return;
  const timer = window.setTimeout(() => {
    categoryPage.value = (categoryPage.value + 1) % categoryPages.value.length;
  }, 6500);
  onCleanup(() => window.clearTimeout(timer));
});

function syncMotion() { reducedMotion.value = motion.matches; }
function syncPage() { pageVisible.value = !document.hidden; }
onMounted(() => {
  syncMotion();
  syncPage();
  motion.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', syncPage);
});
onUnmounted(() => {
  motion.removeEventListener('change', syncMotion);
  document.removeEventListener('visibilitychange', syncPage);
});

function submit() {
  const query = q.value.trim();
  router.push({ path: '/explore', query: query ? { q: query } : {} });
}
</script>

<template>
  <section class="hero">
    <div class="hero-main">
      <div class="intro rise">
        <div class="intro-copy">
          <h1 class="headline">诚实研究<span class="accent">城食</span></h1>
          <p lang="en" class="tagline">True reviews. For CityUers.</p>
        </div>
        <nav
          v-if="visibleCategories?.length"
          ref="categoryRail"
          class="cats"
          aria-label="快速浏览美食品类"
          @pointerenter="hovered = $event.pointerType === 'mouse'"
          @pointerleave="hovered = false"
          @focusin="focused = true"
          @focusout="focused = categoryRail.contains($event.relatedTarget)"
        >
          <div class="cat-window">
            <Transition name="cat-slide" mode="out-in">
              <div :key="visibleCategories[0].id" class="cat-page">
                <RouterLink v-for="c in visibleCategories" :key="c.id" :to="{ path: '/explore', query: { cat: c.id } }" class="chip" :title="c.name">
                  <span class="dot" :style="{ background: `oklch(var(--cover-ink-l) 0.12 ${c.hue})` }" aria-hidden="true" />
                  <span class="cat-name">{{ c.name }}</span>
                </RouterLink>
              </div>
            </Transition>
          </div>
          <button v-if="categoryPages.length > 1" type="button" class="cat-toggle" :aria-label="reducedMotion ? '下一组品类' : paused ? '继续轮播品类' : '暂停轮播品类'" @click="reducedMotion ? categoryPage = (categoryPage + 1) % categoryPages.length : paused = !paused">
            <AppIcon v-if="reducedMotion" name="chevronRight" :size="12" />
            <svg v-else viewBox="0 0 16 16" width="12" height="12" fill="currentColor" aria-hidden="true">
              <path v-if="paused" d="M5 3l8 5-8 5z" />
              <path v-else d="M5 3h2v10H5zm4 0h2v10H9z" />
            </svg>
          </button>
        </nav>
      </div>

      <form class="search rise" style="--i: 1" role="search" @submit.prevent="submit">
        <AppIcon name="search" :size="20" class="search-ico" />
        <input v-model="q" class="search-input" type="search" enterkeyhint="search" placeholder="店名、品类、商圈…" aria-label="搜索" />
        <button class="btn btn-ink search-btn" type="submit">搜索</button>
      </form>

      <p v-if="stats" class="log mono rise" style="--i: 2">
        <span class="log-tag">LOG</span>
        <span>已收录 <b><CountUp :value="stats.entries || 0" /></b> 家</span>
        <span class="sep">·</span>
        <span><b><CountUp :value="stats.researchers || 0" /></b> 位研究员</span>
        <span class="sep">·</span>
        <span><b><CountUp :value="stats.ratings || 0" /></b> 条评价</span>
      </p>
      <div class="hero-ad"><slot /></div>
    </div>

    <RouterLink v-if="specimen" :to="`/entry/${specimen.id}`" class="specimen rise" style="--i: 2" aria-label="精选标本">
      <span class="sheet back" aria-hidden="true" />
      <span class="sheet mid" aria-hidden="true" />
      <span class="sheet front card">
        <EntryCover :entry="specimen" ratio="4 / 3.4" />
        <span class="sheet-body">
          <span class="eyebrow">{{ serialNo(specimen.id) }} · {{ specimen.category_name || '标本' }}</span>
          <strong class="serif sheet-name">{{ specimen.name }}</strong>
          <span v-if="specimen.rating_count" class="mono sheet-score">★ {{ formatScore(specimen.rating_avg) }}</span>
        </span>
        <span class="stamp sheet-stamp">精选</span>
      </span>
    </RouterLink>
  </section>
</template>

<style scoped>
.hero {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
  align-items: center;
  gap: clamp(38px, 6vw, 88px);
  padding: clamp(32px, 5vw, 68px) 0 10px;
}
.hero-main {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: clamp(14px, 2vw, 22px);
  min-width: 0;
  max-width: 680px;
}
.intro {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: clamp(8px, 2vw, 28px);
  min-height: 66px;
}
.headline {
  font-size: clamp(2.35rem, 4.45vw, 4.3rem);
  font-weight: 700;
  line-height: 1.12;
  letter-spacing: -0.02em;
  white-space: nowrap;
}
.tagline {
  margin-top: 7px;
  font-size: var(--fs-sm);
  color: var(--ink-2);
}
.accent { color: var(--accent); }
.cats { display: flex; align-items: center; justify-content: flex-end; gap: 2px; min-width: 0; }
.cat-window { min-width: 0; width: min(100%, 158px); height: 66px; overflow: hidden; padding: 3px; }
.cat-page { display: grid; justify-items: end; align-content: center; gap: 4px; height: 100%; }
.cat-page .chip { height: 28px; padding-inline: clamp(6px, 1.2vw, 12px); max-width: 100%; font-size: var(--fs-xs); }
.cat-page .chip:hover { border-color: var(--line-strong); color: var(--ink); }
.cat-name { overflow: hidden; text-overflow: ellipsis; }
.dot { width: 6px; height: 6px; flex: none; border-radius: 50%; }
.cat-toggle {
  display: grid;
  place-items: center;
  flex: 0 0 24px;
  height: 30px;
  padding: 0;
  border: 0;
  border-radius: var(--radius-pill);
  background: none;
  color: var(--ink-3);
  cursor: pointer;
}
.cat-toggle:hover { color: var(--accent-ink); background: var(--accent-wash); }
.cat-slide-enter-active, .cat-slide-leave-active { transition: opacity 360ms var(--ease-out), transform 360ms var(--ease-out); }
.cat-slide-enter-from { opacity: 0; transform: translateY(10px); }
.cat-slide-leave-to { opacity: 0; transform: translateY(-10px); }
.search {
  position: relative;
  display: flex;
  align-items: center;
  height: 60px;
  padding: 6px 6px 6px 52px;
  background: var(--surface);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-pill);
  box-shadow: var(--shadow-2);
  transition: border-color var(--dur-fast), box-shadow var(--dur-fast);
}
.search:focus-within {
  border-color: var(--accent);
  box-shadow: var(--shadow-2), 0 0 0 4px color-mix(in srgb, var(--accent) 14%, transparent);
}
.search-ico { position: absolute; left: 20px; color: var(--ink-3); }
.search-input { flex: 1; min-width: 0; height: 100%; border: 0; background: none; font-size: 17px; outline: none; }
.search-input::-webkit-search-cancel-button { display: none; }
.search-btn { height: 46px; padding: 0 22px; }
.log { display: flex; flex-wrap: wrap; align-items: center; gap: 4px clamp(4px, 1.4vw, 10px); font-size: var(--fs-xs); color: var(--ink-2); }
.log b { color: var(--ink); font-weight: 700; }
.log-tag { padding: 1px 6px; border: 1px solid var(--line-strong); border-radius: 4px; font-size: 10px; letter-spacing: 0.14em; color: var(--ink-3); }
.sep { color: var(--ink-3); }
.hero-ad { min-width: 0; margin-top: 4px; }

/* 标本卡堆叠 */
.specimen { position: relative; justify-self: center; width: min(83%, 288px); aspect-ratio: 3 / 4; }
.sheet { position: absolute; inset: 0; border-radius: var(--radius-lg); transition: transform var(--dur-slow) var(--ease-out); }
.back { background: var(--surface-3); transform: rotate(7deg) translate(14px, 6px); }
.mid { background: var(--surface-2); border: 1px solid var(--line); transform: rotate(-4deg) translate(-10px, 4px); }
.front { display: flex; flex-direction: column; overflow: hidden; transform: rotate(1.5deg); box-shadow: var(--shadow-3); }
.specimen:hover .front { transform: rotate(0deg) translateY(-6px); }
.specimen:hover .back { transform: rotate(10deg) translate(22px, 8px); }
.specimen:hover .mid { transform: rotate(-7deg) translate(-18px, 6px); }
.sheet-body { display: flex; flex-direction: column; gap: 6px; padding: 16px 18px; }
.sheet-name { font-size: var(--fs-lg); line-height: 1.3; }
.sheet-score { font-size: var(--fs-sm); color: var(--star); }
.sheet-stamp { position: absolute; right: 14px; bottom: 18px; animation: stamp-in 600ms var(--ease-out) 500ms both; }

@media (max-width: 899px) {
  .hero { grid-template-columns: minmax(0, 1fr); padding-top: 24px; }
  .hero-main { width: 100%; justify-self: center; }
  .headline { font-size: clamp(1.43rem, 7.9vw, 3.25rem); }
  .specimen { display: none; }
  .search { height: 54px; padding-left: 46px; }
  .search-ico { left: 16px; }
  .search-btn { height: 42px; padding: 0 16px; }
}
@media (max-width: 370px) {
  .headline { font-size: clamp(1.4rem, 7.45vw, 1.75rem); }
  .cat-page .chip { gap: 4px; font-size: 11px; }
}
@media (prefers-reduced-motion: reduce) {
  .cat-slide-enter-active, .cat-slide-leave-active { transition: none; }
}
</style>
