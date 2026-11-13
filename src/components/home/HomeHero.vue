<script setup>
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import AppIcon from '@/components/AppIcon.vue';
import BrandLogo from '@/components/BrandLogo.vue';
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
const topCategories = computed(() => props.categories.slice(0, 8));

function submit() {
  const query = q.value.trim();
  router.push({ path: '/explore', query: query ? { q: query } : {} });
}
</script>

<template>
  <section class="hero">
    <div class="hero-main">
      <div class="lockup rise">
        <BrandLogo :height="26" />
        <span class="lockup-line" aria-hidden="true" />
        <span class="eyebrow">Food Research Programme</span>
      </div>

      <h1 class="headline rise" style="--i: 1">诚实研究<span class="accent">城食</span></h1>
      <p lang="en" class="tagline rise" style="--i: 1">True reviews. For CityUers.</p>

      <form class="search rise" style="--i: 2" role="search" @submit.prevent="submit">
        <AppIcon name="search" :size="20" class="search-ico" />
        <input v-model="q" class="search-input" type="search" enterkeyhint="search" placeholder="店名、品类、商圈…" aria-label="搜索" />
        <button class="btn btn-ink search-btn" type="submit">搜索</button>
      </form>

      <div v-if="topCategories.length" class="cats rise" style="--i: 3">
        <RouterLink v-for="c in topCategories" :key="c.id" :to="{ path: '/explore', query: { cat: c.id } }" class="chip">
          <span class="dot" :style="{ background: `oklch(var(--cover-ink-l) 0.12 ${c.hue})` }" />{{ c.name }}
        </RouterLink>
      </div>

      <div class="ctas rise" style="--i: 4">
        <RouterLink to="/submit" class="btn btn-primary btn-lg"><AppIcon name="pen" :size="18" />写推荐信</RouterLink>
        <RouterLink to="/pick" class="btn btn-lg"><AppIcon name="dice" :size="18" />今天吃什么</RouterLink>
      </div>

      <p v-if="stats" class="log mono rise" style="--i: 5">
        <span class="log-tag">LOG</span>
        <span>已收录 <b><CountUp :value="stats.entries || 0" /></b> 家</span>
        <span class="sep">·</span>
        <span><b><CountUp :value="stats.researchers || 0" /></b> 位研究员</span>
        <span class="sep">·</span>
        <span><b><CountUp :value="stats.ratings || 0" /></b> 条评价</span>
      </p>
    </div>

    <RouterLink v-if="specimen" :to="`/entry/${specimen.id}`" class="specimen rise" style="--i: 3" aria-label="精选标本">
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
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  align-items: center;
  gap: clamp(32px, 6vw, 88px);
  padding: clamp(40px, 7vw, 96px) 0 clamp(32px, 5vw, 64px);
}
.hero-main {
  display: flex;
  flex-direction: column;
  gap: 24px;
  min-width: 0;
}
.lockup {
  display: flex;
  align-items: center;
  gap: 12px;
  opacity: 0.82;
}
.lockup-line {
  width: 28px;
  height: 1px;
  background: var(--line-strong);
}
.headline {
  font-size: clamp(2rem, 6vw, 4.75rem);
  font-weight: 700;
  line-height: 1.12;
  letter-spacing: -0.02em;
  white-space: nowrap;
}
.tagline {
  margin-top: -12px;
  font-size: var(--fs-sm);
  color: var(--ink-2);
}
.accent {
  color: var(--accent);
}
.search {
  position: relative;
  display: flex;
  align-items: center;
  max-width: 560px;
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
.search-ico {
  position: absolute;
  left: 20px;
  color: var(--ink-3);
}
.search-input {
  flex: 1;
  min-width: 0;
  height: 100%;
  border: 0;
  background: none;
  font-size: 17px;
  outline: none;
}
.search-input::-webkit-search-cancel-button {
  display: none;
}
.search-btn {
  height: 46px;
  padding: 0 22px;
}
.cats {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.cats .chip {
  height: 36px;
}
.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}
.ctas {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.log {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 10px;
  font-size: var(--fs-sm);
  color: var(--ink-2);
}
.log b {
  color: var(--ink);
  font-weight: 700;
}
.log-tag {
  padding: 1px 6px;
  border: 1px solid var(--line-strong);
  border-radius: 4px;
  font-size: 10px;
  letter-spacing: 0.14em;
  color: var(--ink-3);
}
.sep {
  color: var(--ink-3);
}

/* 标本卡堆叠 */
.specimen {
  position: relative;
  justify-self: center;
  width: min(100%, 340px);
  aspect-ratio: 3 / 4;
}
.sheet {
  position: absolute;
  inset: 0;
  border-radius: var(--radius-lg);
  transition: transform var(--dur-slow) var(--ease-out);
}
.back {
  background: var(--surface-3);
  transform: rotate(7deg) translate(14px, 6px);
}
.mid {
  background: var(--surface-2);
  border: 1px solid var(--line);
  transform: rotate(-4deg) translate(-10px, 4px);
}
.front {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transform: rotate(1.5deg);
  box-shadow: var(--shadow-3);
}
.specimen:hover .front {
  transform: rotate(0deg) translateY(-6px);
}
.specimen:hover .back {
  transform: rotate(10deg) translate(22px, 8px);
}
.specimen:hover .mid {
  transform: rotate(-7deg) translate(-18px, 6px);
}
.sheet-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 16px 18px;
}
.sheet-name {
  font-size: var(--fs-lg);
  line-height: 1.3;
}
.sheet-score {
  font-size: var(--fs-sm);
  color: var(--star);
}
.sheet-stamp {
  position: absolute;
  right: 14px;
  bottom: 18px;
  animation: stamp-in 600ms var(--ease-out) 500ms both;
}

@media (max-width: 899px) {
  /* 顶栏已有校徽，窄屏只保留栏目名，避免重复与换行 */
  .lockup > :not(.eyebrow) {
    display: none;
  }
  .hero {
    grid-template-columns: 1fr;
    padding-top: 28px;
  }
  .specimen {
    display: none;
  }
  .search {
    height: 54px;
    padding-left: 46px;
  }
  .search-ico {
    left: 16px;
  }
  .search-btn {
    height: 42px;
    padding: 0 16px;
  }
  .cats {
    flex-wrap: nowrap;
    overflow-x: auto;
    margin-inline: calc(-1 * clamp(16px, 4vw, 40px));
    padding-inline: clamp(16px, 4vw, 40px);
    scrollbar-width: none;
  }
  .cats::-webkit-scrollbar {
    display: none;
  }
  .ctas .btn {
    flex: 1;
  }
}
</style>
