<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import HomeHero from '@/components/home/HomeHero.vue';
import HomeAdCarousel from '@/components/home/HomeAdCarousel.vue';
import EntryCard from '@/components/entry/EntryCard.vue';
import EmptyState from '@/components/EmptyState.vue';
import AppIcon from '@/components/AppIcon.vue';
import StarRating from '@/components/StarRating.vue';
import UserAvatar from '@/components/UserAvatar.vue';
import { siteStats, listEntries, latestPublicComments, areaCounts } from '@/services/entries.service.js';
import { useTaxonomy } from '@/composables/useTaxonomy.js';
import { formatPrice, formatScore, formatRelative } from '@/lib/format.js';

const { categories, load: loadTaxonomy } = useTaxonomy();
const stats = ref(null);
const loading = ref(true);
const failed = ref(false);
const sections = reactive([
  { key: 'featured', index: '01 · Featured', title: '精选', type: 'rail', more: { path: '/explore', query: { sort: 'recent' } } },
  { key: 'nearby', index: '02 · Nearby', title: '离校最近', type: 'rail', more: { path: '/explore', query: { sort: 'distance', km: 10 } } },
  { key: 'ranking', index: '03 · Top Rated', title: '高分榜', type: 'ranking', more: { path: '/explore', query: { sort: 'rating' } } },
  { key: 'comments', index: '04 · Field Notes', title: '最新评论', type: 'comments' },
  { key: 'recent', index: '05 · Latest', title: '最新推荐信', type: 'rail', more: { path: '/explore', query: { sort: 'recent' } } },
  { key: 'areas', index: '06 · Districts', title: '按商圈', type: 'areas', more: '/explore' }
].map((section) => ({ ...section, rows: [] })));
const specimen = computed(() => sections[0].rows[0] || sections[2].rows[0] || sections[4].rows[0] || null);
const groups = computed(() => {
  const visible = (section) => section.rows.length || (loading.value && section.key === 'featured');
  if (loading.value) return [[sections[0]]];
  return [[sections[0]], [sections[1]], [sections[2], sections[3]], [sections[4]], [sections[5]]]
    .map((group) => group.filter(visible)).filter((group) => group.length);
});
const recommend = { kind: 'recommend', limit: 8 };
const queries = [
  () => listEntries({ ...recommend, featured: true }),
  () => listEntries({ ...recommend, sort: 'distance', kmMax: 10 }),
  () => listEntries({ ...recommend, sort: 'rating', limit: 10 }),
  () => latestPublicComments({ limit: 6 }),
  () => listEntries({ ...recommend, sort: 'newest' }),
  () => areaCounts()
];

async function load() {
  loading.value = true;
  failed.value = false;
  loadTaxonomy().catch(() => {});
  const results = await Promise.allSettled([siteStats(), ...queries.map((query) => query())]);
  stats.value = results[0].status === 'fulfilled' ? results[0].value : null;
  sections.forEach((section, index) => {
    const result = results[index + 1];
    const value = result.status === 'fulfilled' ? result.value : [];
    const rows = Array.isArray(value) ? value : value.rows;
    section.rows = section.key === 'ranking' ? rows.filter((entry) => entry.rating_count > 0).slice(0, 5) : rows;
  });
  failed.value = results.every((result) => result.status === 'rejected');
  loading.value = false;
}
onMounted(load);
</script>

<template>
  <div class="home container">
    <HomeHero :stats="stats" :categories="categories" :specimen="specimen">
      <HomeAdCarousel />
    </HomeHero>
    <EmptyState v-if="failed" icon="refresh" title="暂时没加载出来">
      <button class="btn" @click="load">重试</button>
    </EmptyState>
    <template v-else>
      <div v-for="group in groups" :key="group.map((section) => section.key).join('-')" :class="{ split: group.some((section) => section.type === 'ranking' || section.type === 'comments'), single: group.length === 1 }">
        <section v-for="section in group" :key="section.key" class="section" :aria-labelledby="`home-${section.key}`" :aria-busy="loading">
          <header class="section-head">
            <div class="titles">
              <span class="eyebrow">{{ section.index }}</span>
              <h2 :id="`home-${section.key}`">{{ section.title }}</h2>
            </div>
            <RouterLink v-if="section.more" :to="section.more" class="more">全部 <AppIcon name="arrowRight" :size="16" /></RouterLink>
          </header>

          <div v-if="loading" class="rail" role="status" :aria-label="`正在加载${section.title}`">
            <div v-for="i in 4" :key="i" class="rail-item skel" aria-hidden="true">
              <div class="skeleton skel-cover" />
              <div class="skel-body"><div class="skeleton" style="height: 14px; width: 40%" /><div class="skeleton" style="height: 18px; width: 80%" /><div class="skeleton" style="height: 12px; width: 60%" /></div>
            </div>
          </div>
          <div v-else-if="section.type === 'rail'" class="rail">
            <div v-for="(entry, i) in section.rows" :key="entry.id" class="rail-item rise" :style="{ '--i': i }">
              <EntryCard :entry="entry" />
            </div>
          </div>

          <ol v-else-if="section.type === 'ranking'" class="ranking">
            <li v-for="(entry, i) in section.rows" :key="entry.id" class="rise" :style="{ '--i': i }">
              <RouterLink :to="`/entry/${entry.id}`" class="rank-row" :class="{ top: i === 0 }">
                <span class="rank serif">{{ String(i + 1).padStart(2, '0') }}</span>
                <span class="rank-info">
                  <strong class="rank-name serif">{{ entry.name }}</strong>
                  <span class="rank-meta"><span v-if="entry.category_name">{{ entry.category_name }}</span><span v-if="entry.district_name">{{ entry.district_name }}</span><span v-if="entry.price != null">{{ formatPrice(entry.price) }}/人</span></span>
                </span>
                <span class="score">
                  <span class="avg serif">{{ formatScore(entry.rating_avg) }}</span>
                  <span class="stars-line"><StarRating :value="Number(entry.rating_avg)" :size="12" /><span class="mono count">{{ entry.rating_count }}</span></span>
                </span>
              </RouterLink>
            </li>
          </ol>

          <div v-else-if="section.type === 'comments'" class="quotes">
            <RouterLink v-for="(comment, i) in section.rows.slice(0, 4)" :key="comment.id" :to="`/entry/${comment.entry_id}#comments`" class="quote rise" :class="{ avoid: comment.entry_kind === 'avoid' }" :style="{ '--i': i }">
              <span class="mark serif" aria-hidden="true">“</span>
              <p class="quote-body clamp-3">{{ comment.body }}</p>
              <footer class="quote-foot">
                <UserAvatar :src="comment.author_avatar" :name="comment.author_name" :size="26" />
                <span class="who"><span class="quote-name">{{ comment.author_name }}</span><span class="on">评 <em>{{ comment.entry_name }}</em></span></span>
                <span class="quote-time mono">{{ formatRelative(comment.created_at) }}</span>
              </footer>
            </RouterLink>
          </div>

          <div v-else class="tiles">
            <RouterLink v-for="(area, i) in section.rows" :key="area.area" :to="{ path: '/explore', query: { area: area.area } }" class="tile rise" :style="{ '--i': i }">
              <span class="mono tile-index">{{ String(i + 1).padStart(2, '0') }}</span>
              <span class="area serif">{{ area.area }}</span>
              <span class="tile-count"><b class="mono">{{ area.count }}</b> 家</span>
            </RouterLink>
          </div>
        </section>
      </div>
    </template>
  </div>
</template>

<style scoped>
.section { min-width: 0; padding-block: clamp(28px, 4vw, 48px); }
.split { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: clamp(24px, 4vw, 56px); }
.split.single { grid-template-columns: 1fr; }
.section-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; padding-bottom: 14px; margin-bottom: 20px; border-bottom: 1px solid var(--line); }
.titles { display: flex; flex-direction: column; gap: 4px; }
h2 { font-size: var(--fs-xl); }
.more { display: inline-flex; align-items: center; gap: 4px; min-height: 40px; font-size: var(--fs-sm); color: var(--ink-2); font-weight: 600; transition: color var(--dur-fast), gap var(--dur-fast) var(--ease-out); }
.more:hover { color: var(--accent); gap: 8px; }
.rail { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 20px; }
.rail-item { display: flex; min-width: 0; }
.rail-item > .entry-card { flex: 1; }
.skel { flex-direction: column; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-lg); }
.skel-cover { aspect-ratio: 4 / 3; border-radius: var(--radius-lg) var(--radius-lg) 0 0; }
.skel-body { display: flex; flex-direction: column; gap: 10px; padding: 16px; }
.ranking { list-style: none; padding: 0; margin: 0; border-top: 1px solid var(--line); }
.ranking li { border-bottom: 1px solid var(--line); }
.rank-row { display: grid; grid-template-columns: auto 1fr auto; gap: clamp(14px, 3vw, 28px); align-items: center; padding: 16px 8px; border-radius: var(--radius-sm); transition: background-color var(--dur-fast), padding var(--dur) var(--ease-out); }
.rank-row:hover { background: var(--surface); padding-inline: 16px; }
.rank { width: 1.6em; color: var(--ink-3); font-variant-numeric: lining-nums; font-size: clamp(2rem, 1.4rem + 2vw, 3rem); font-style: italic; font-weight: 700; line-height: 1; }
.top .rank { color: var(--accent); }
.rank-info { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.rank-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--fs-md); }
.rank-meta { display: flex; flex-wrap: wrap; gap: 2px 12px; font-size: var(--fs-xs); color: var(--ink-3); }
.score { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; }
.avg { font-size: var(--fs-xl); font-weight: 700; line-height: 1; }
.stars-line { display: inline-flex; align-items: center; gap: 6px; }
.count { color: var(--ink-3); font-size: 11px; }
.quotes { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 14px; }
.quote { position: relative; display: flex; flex-direction: column; gap: 14px; min-width: 0; padding: 26px 20px 16px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-lg); transition: transform var(--dur) var(--ease-out), box-shadow var(--dur) var(--ease-out); }
.quote:hover { transform: translateY(-2px); box-shadow: var(--shadow-2); }
.mark { position: absolute; top: -6px; left: 14px; color: var(--accent); opacity: .5; font-size: 64px; line-height: 1; }
.avoid .mark { color: var(--danger); }
.quote-body { font-family: var(--font-serif); font-size: var(--fs-md); color: var(--ink); line-height: 1.7; }
.quote-foot { display: flex; align-items: center; gap: 10px; min-width: 0; margin-top: auto; padding-top: 12px; border-top: 1px dashed var(--line-strong); }
.who { display: flex; flex: 1; flex-direction: column; min-width: 0; line-height: 1.35; }
.quote-name { font-size: var(--fs-sm); font-weight: 600; }
.on { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--ink-3); font-size: var(--fs-xs); }
.on em { color: var(--ink-2); font-style: normal; }
.quote-time { color: var(--ink-3); white-space: nowrap; font-size: 11px; }
.tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; }
.tile { position: relative; display: flex; flex-direction: column; gap: 6px; overflow: hidden; min-height: 112px; padding: 14px 16px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-md); transition: border-color var(--dur-fast), transform var(--dur) var(--ease-out), background-color var(--dur-fast); }
.tile::after { content: ''; position: absolute; bottom: -24px; right: -24px; width: 72px; height: 72px; border: 1px solid var(--line-strong); border-radius: 50%; box-shadow: 0 0 0 10px var(--surface), 0 0 0 11px var(--line); transition: transform var(--dur-slow) var(--ease-out); }
.tile:hover { border-color: var(--accent); transform: translateY(-2px); }
.tile:hover::after { transform: scale(1.3); }
.tile-index { color: var(--ink-3); font-size: 11px; }
.area { font-size: var(--fs-lg); font-weight: 700; }
.tile-count { margin-top: auto; color: var(--ink-3); font-size: var(--fs-xs); }
.tile-count b { color: var(--accent); font-size: var(--fs-sm); }
@media (max-width: 899px) {
  .split { grid-template-columns: 1fr; gap: 0; }
  .rail { grid-template-columns: none; grid-auto-columns: min(74vw, 280px); grid-auto-flow: column; gap: 14px; overflow-x: auto; margin-inline: calc(-1 * clamp(16px, 4vw, 40px)); padding: 4px clamp(16px, 4vw, 40px) 12px; scroll-padding-inline: clamp(16px, 4vw, 40px); scroll-snap-type: x mandatory; overscroll-behavior-x: contain; scrollbar-width: none; }
  .rail::-webkit-scrollbar { display: none; }
  .rail-item { scroll-snap-align: start; }
}
@media (max-width: 520px) {
  .tiles { grid-template-columns: repeat(2, 1fr); }
  .stars-line :deep(.stars) { display: none; }
}
</style>
