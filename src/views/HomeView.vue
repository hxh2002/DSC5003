<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import HomeHero from '@/components/home/HomeHero.vue';
import EntryCard from '@/components/entry/EntryCard.vue';
import EmptyState from '@/components/EmptyState.vue';
import AppIcon from '@/components/AppIcon.vue';
import StarRating from '@/components/StarRating.vue';
import UserAvatar from '@/components/UserAvatar.vue';
import { siteStats, listEntries, latestPublicComments, areaCounts } from '@/services/entries.service.js';
import { useTaxonomy } from '@/composables/useTaxonomy.js';
import { formatPrice, formatScore, formatRelative } from '@/lib/format.js';
import { errorMessage } from '@/lib/errors.js';

const { categories, load: loadTaxonomy } = useTaxonomy();
const stats = ref(null);
const sections = reactive([
  { key: 'featured', index: '01 · Featured', title: '精选', type: 'rail', more: { path: '/explore', query: { sort: 'recent' } }, empty: '精选推荐正在整理中。' },
  { key: 'nearby', index: '02 · Nearby', title: '离校最近', type: 'rail', more: { path: '/explore', query: { sort: 'distance', km: 10 } }, empty: '暂无离校 10 公里内的推荐。' },
  { key: 'ranking', index: '03 · Top Rated', title: '高分榜', type: 'ranking', more: { path: '/explore', query: { sort: 'rating' } }, empty: '还没有评分，等你留下第一份评价。' },
  { key: 'comments', index: '04 · Field Notes', title: '最新评论', type: 'comments', empty: '还没有公开评论，来分享你的探店发现。' },
  { key: 'recent', index: '05 · Latest', title: '最新推荐信', type: 'rail', more: { path: '/explore', query: { sort: 'recent' } }, empty: '还没有推荐信，来写下第一封吧。' },
  { key: 'areas', index: '06 · Districts', title: '按商圈', type: 'areas', more: '/explore', empty: '暂无已收录推荐的商圈。' }
].map((section) => ({ ...section, rows: [], loading: true, error: '' })));
const specimen = computed(() => sections[0].rows[0] || sections[2].rows[0] || sections[4].rows[0] || null);
const recommend = { kind: 'recommend', limit: 8 };
const queries = {
  featured: () => listEntries({ ...recommend, featured: true }),
  nearby: () => listEntries({ ...recommend, sort: 'distance', kmMax: 10 }),
  ranking: () => listEntries({ ...recommend, sort: 'rating', limit: 10 }),
  comments: () => latestPublicComments({ limit: 4 }),
  recent: () => listEntries({ ...recommend, sort: 'recent' }),
  areas: () => areaCounts()
};

async function loadSection(section) {
  section.loading = true;
  section.error = '';
  try {
    const result = await queries[section.key]();
    const rows = Array.isArray(result) ? result : result.rows;
    section.rows = section.key === 'ranking' ? rows.filter((entry) => Number(entry.rating_count) > 0).slice(0, 5) : rows;
  } catch (e) {
    section.rows = [];
    section.error = errorMessage(e);
  } finally {
    section.loading = false;
  }
}

onMounted(async () => {
  await Promise.allSettled([
    loadTaxonomy(),
    siteStats().then((value) => { stats.value = value; }),
    ...sections.map(loadSection)
  ]);
});
</script>

<template>
  <div class="home container">
    <HomeHero :stats="stats" :categories="categories" :specimen="specimen" />

    <div class="sections">
      <section v-for="section in sections" :key="section.key" class="section" :class="`section-${section.type}`" :aria-labelledby="`home-${section.key}`" :aria-busy="section.loading">
        <header class="section-head">
          <div class="titles">
            <span class="eyebrow">{{ section.index }}</span>
            <h2 :id="`home-${section.key}`">{{ section.title }}</h2>
          </div>
          <RouterLink v-if="section.more" :to="section.more" class="more">全部 <AppIcon name="arrowLeft" :size="16" style="transform: rotate(180deg)" /></RouterLink>
        </header>

        <div v-if="section.loading" :class="section.type === 'rail' ? 'rail' : 'loading-list'" role="status" :aria-label="`正在加载${section.title}`">
          <div v-for="i in (section.type === 'rail' ? 4 : 3)" :key="i" class="skel-card" aria-hidden="true">
            <div v-if="section.type === 'rail'" class="skeleton skel-cover" />
            <div class="skel-body"><div class="skeleton skel-line" /><div class="skeleton skel-line long" /></div>
          </div>
        </div>
        <EmptyState v-else-if="section.error" icon="refresh" title="暂时没加载出来" :text="section.error">
          <button class="btn" @click="loadSection(section)">重试</button>
        </EmptyState>
        <EmptyState v-else-if="!section.rows.length" :title="`暂无${section.title}`" :text="section.empty" />

        <div v-else-if="section.type === 'rail'" class="rail">
          <div v-for="(entry, i) in section.rows" :key="entry.id" class="rail-item rise" :style="{ '--i': i }">
            <EntryCard :entry="entry" />
          </div>
        </div>

        <ol v-else-if="section.type === 'ranking'" class="ranking">
          <li v-for="(entry, i) in section.rows" :key="entry.id">
            <RouterLink :to="`/entry/${entry.id}`" class="rank-row" :class="{ top: i === 0 }">
              <span class="rank serif">{{ String(i + 1).padStart(2, '0') }}</span>
              <span class="rank-info">
                <strong class="rank-name serif">{{ entry.name }}</strong>
                <span class="rank-meta"><span>{{ entry.category_name }}</span><span>{{ entry.district_name }}</span><span v-if="formatPrice(entry.price)">{{ formatPrice(entry.price) }}/人</span></span>
              </span>
              <span class="score">
                <span class="avg serif">{{ formatScore(entry.rating_avg) }}</span>
                <span class="stars-line"><StarRating :value="Number(entry.rating_avg)" :size="12" /><span class="mono count">{{ entry.rating_count }}</span></span>
              </span>
            </RouterLink>
          </li>
        </ol>

        <div v-else-if="section.type === 'comments'" class="quotes">
          <RouterLink v-for="comment in section.rows" :key="comment.id" :to="`/entry/${comment.entry_id}#comments`" class="quote" :class="{ avoid: comment.entry_kind === 'avoid' }">
            <span class="mark serif" aria-hidden="true">“</span>
            <p class="quote-body clamp-3">{{ comment.body }}</p>
            <footer class="quote-foot">
              <UserAvatar :src="comment.author_avatar" :name="comment.author_name" :size="26" />
              <span class="who"><strong>{{ comment.author_name }}</strong><span class="on">评 <em>{{ comment.entry_name }}</em></span></span>
              <time class="quote-time mono" :datetime="comment.created_at">{{ formatRelative(comment.created_at) }}</time>
            </footer>
          </RouterLink>
        </div>

        <div v-else class="tiles">
          <RouterLink v-for="(area, i) in section.rows" :key="area.area" :to="{ path: '/explore', query: { area: area.area } }" class="tile">
            <span class="mono tile-index">{{ String(i + 1).padStart(2, '0') }}</span>
            <span class="area serif">{{ area.area }}</span>
            <span class="tile-count"><b class="mono">{{ area.count }}</b> 家</span>
          </RouterLink>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.sections { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); column-gap: clamp(24px, 4vw, 56px); }
.section { min-width: 0; padding-block: clamp(28px, 4vw, 48px); }
.section-rail, .section-areas { grid-column: 1 / -1; }
.section-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; padding-bottom: 14px; margin-bottom: 20px; border-bottom: 1px solid var(--line); }
.titles { display: flex; flex-direction: column; gap: 4px; }
h2 { font-size: var(--fs-xl); }
.more { display: inline-flex; align-items: center; gap: 4px; min-height: 40px; font-size: var(--fs-sm); color: var(--ink-2); font-weight: 600; }
.more:hover { color: var(--accent); }
.rail { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 20px; }
.rail-item { display: flex; min-width: 0; }
.rail-item > .entry-card { flex: 1; }
.skel-card { overflow: hidden; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-lg); }
.skel-cover { aspect-ratio: 4 / 3; }
.skel-body { display: flex; flex-direction: column; gap: 10px; padding: 16px; }
.skel-line { height: 14px; width: 40%; }
.skel-line.long { width: 80%; height: 18px; }
.loading-list { display: grid; gap: 14px; }
.ranking { list-style: none; padding: 0; margin: 0; border-top: 1px solid var(--line); }
.ranking li { border-bottom: 1px solid var(--line); }
.rank-row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: clamp(14px, 3vw, 28px); align-items: center; padding: 16px 8px; border-radius: var(--radius-sm); }
.rank-row:hover { background: var(--surface); }
.rank { width: 1.6em; color: var(--ink-3); font-size: clamp(2rem, 1.4rem + 2vw, 3rem); font-style: italic; font-weight: 700; line-height: 1; }
.top .rank { color: var(--accent); }
.rank-info { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.rank-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--fs-md); }
.rank-meta { display: flex; flex-wrap: wrap; gap: 2px 12px; font-size: var(--fs-xs); color: var(--ink-3); }
.score { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; }
.avg { font-size: var(--fs-xl); font-weight: 700; line-height: 1; }
.stars-line { display: inline-flex; align-items: center; gap: 6px; }
.count { color: var(--ink-3); font-size: 11px; }
.quotes { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr)); gap: 14px; }
.quote { position: relative; display: flex; flex-direction: column; gap: 14px; min-width: 0; padding: 26px 20px 16px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-lg); transition: transform var(--dur) var(--ease-out), box-shadow var(--dur) var(--ease-out); }
.quote:hover { transform: translateY(-2px); box-shadow: var(--shadow-2); }
.mark { position: absolute; top: -6px; left: 14px; color: var(--accent); opacity: .5; font-size: 64px; line-height: 1; }
.avoid .mark { color: var(--danger); }
.quote-body { font-family: var(--font-serif); font-size: var(--fs-md); line-height: 1.7; }
.quote-foot { display: flex; align-items: center; gap: 10px; min-width: 0; margin-top: auto; padding-top: 12px; border-top: 1px dashed var(--line-strong); }
.who { display: flex; flex: 1; flex-direction: column; min-width: 0; line-height: 1.35; font-size: var(--fs-sm); }
.on { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--ink-3); font-size: var(--fs-xs); }
.on em { color: var(--ink-2); font-style: normal; }
.quote-time { color: var(--ink-3); white-space: nowrap; font-size: 11px; }
.tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; }
.tile { position: relative; display: flex; flex-direction: column; gap: 6px; overflow: hidden; min-height: 112px; padding: 14px 16px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-md); transition: border-color var(--dur-fast), transform var(--dur) var(--ease-out); }
.tile::after { content: ''; position: absolute; bottom: -24px; right: -24px; width: 72px; height: 72px; border: 1px solid var(--line-strong); border-radius: 50%; box-shadow: 0 0 0 10px var(--surface), 0 0 0 11px var(--line); }
.tile:hover { border-color: var(--accent); transform: translateY(-2px); }
.tile-index { color: var(--ink-3); font-size: 11px; }
.area { font-size: var(--fs-lg); font-weight: 700; z-index: 1; }
.tile-count { margin-top: auto; color: var(--ink-3); font-size: var(--fs-xs); z-index: 1; }
.tile-count b { color: var(--accent); font-size: var(--fs-sm); }
@media (max-width: 899px) {
  .sections { grid-template-columns: minmax(0, 1fr); }
  .rail { grid-template-columns: none; grid-auto-columns: min(74vw, 280px); grid-auto-flow: column; gap: 14px; overflow-x: auto; margin-inline: calc(-1 * clamp(16px, 4vw, 40px)); padding: 4px clamp(16px, 4vw, 40px) 12px; scroll-padding-inline: clamp(16px, 4vw, 40px); scroll-snap-type: x mandatory; overscroll-behavior-x: contain; scrollbar-width: none; }
  .rail::-webkit-scrollbar { display: none; }
  .rail-item, .rail > .skel-card { scroll-snap-align: start; }
}
@media (max-width: 520px) {
  .tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .stars-line :deep(.rating) { display: none; }
}
</style>
