<script setup>
import { onMounted, ref } from 'vue';
import HomeHero from '@/components/home/HomeHero.vue';
import EntryCard from '@/components/entry/EntryCard.vue';
import EmptyState from '@/components/EmptyState.vue';
import AppIcon from '@/components/AppIcon.vue';
import { siteStats, featuredEntry, listEntries } from '@/services/entries.service.js';
import { useTaxonomy } from '@/composables/useTaxonomy.js';
import { errorMessage } from '@/lib/errors.js';

const { categories, load: loadTaxonomy } = useTaxonomy();
const stats = ref(null);
const specimen = ref(null);
const recent = ref([]);
const loading = ref(true);
const error = ref('');

onMounted(async () => {
  try {
    await loadTaxonomy();
    const [s, f, r] = await Promise.all([
      siteStats().catch(() => null),
      featuredEntry().catch(() => null),
      listEntries({ kind: 'recommend', sort: 'recent', limit: 6 })
    ]);
    stats.value = s;
    specimen.value = f;
    recent.value = r.rows;
  } catch (e) {
    error.value = errorMessage(e);
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="home">
    <div class="container">
      <HomeHero :stats="stats" :categories="categories" :specimen="specimen" />
    </div>

    <section class="recent">
      <div class="container">
        <header class="sec-head">
          <span class="eyebrow">Latest · 最新收录</span>
          <RouterLink to="/explore" class="more">全部 <AppIcon name="arrowLeft" :size="14" style="transform: rotate(180deg)" /></RouterLink>
        </header>

        <div v-if="loading" class="grid">
          <div v-for="i in 6" :key="i" class="skel-card">
            <div class="skeleton" style="aspect-ratio: 4/3" />
            <div class="skel-b"><div class="skeleton" style="height: 16px; width: 60%" /><div class="skeleton" style="height: 20px; width: 90%" /></div>
          </div>
        </div>

        <EmptyState v-else-if="error" icon="refresh" title="加载失败" :text="error">
          <button class="btn" @click="location.reload()">刷新</button>
        </EmptyState>

        <div v-else class="grid">
          <EntryCard v-for="e in recent" :key="e.id" :entry="e" />
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.recent { padding: clamp(32px, 5vw, 64px) 0; background: var(--bg-elev); }
.sec-head { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 24px; }
.more { display: inline-flex; align-items: center; gap: 4px; font-size: var(--fs-sm); color: var(--accent-ink); font-weight: 600; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 18px; }
.skel-card { display: flex; flex-direction: column; gap: 12px; padding: 12px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-lg); }
.skel-b { display: flex; flex-direction: column; gap: 8px; }
@media (max-width: 899px) { .grid { grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr)); gap: 14px; } }
</style>
