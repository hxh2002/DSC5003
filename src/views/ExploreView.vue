<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AppIcon from '@/components/AppIcon.vue';
import AppModal from '@/components/AppModal.vue';
import EmptyState from '@/components/EmptyState.vue';
import EntryCard from '@/components/entry/EntryCard.vue';
import FilterPanel from '@/components/explore/FilterPanel.vue';
import ActiveFilters from '@/components/explore/ActiveFilters.vue';
import { useTaxonomy } from '@/composables/useTaxonomy.js';
import { useViewport } from '@/composables/useViewport.js';
import { listEntries } from '@/services/entries.service.js';
import { DISTANCE_OPTIONS, PRICE_OPTIONS, SORT_OPTIONS } from '@/lib/constants.js';
import { errorMessage } from '@/lib/errors.js';

const props = defineProps({ kind: { type: String, default: 'recommend' } });

const PAGE = 24;
const VIEW_KEY = 'frp-explore-view';
const route = useRoute();
const router = useRouter();
const { wide } = useViewport();
const { categories, districts, tags, load: loadTaxonomy } = useTaxonomy();

const isAvoid = computed(() => props.kind === 'avoid');

// ---------- URL ⇄ 筛选 ----------
const str = (v) => (typeof v === 'string' ? v : Array.isArray(v) ? v[0] || '' : '');
const num = (v) => {
  const n = Number(str(v));
  return Number.isFinite(n) && n > 0 ? n : null;
};
const SORTS = SORT_OPTIONS.map((o) => o.value);

const filters = computed(() => {
  const q = route.query;
  const mode = str(q.mode);
  const sort = str(q.sort);
  return {
    q: str(q.q).trim(),
    cat: num(q.cat),
    district: num(q.district),
    area: str(q.area) || null,
    tags: str(q.tags).split(',').map(Number).filter((n) => Number.isFinite(n) && n > 0),
    mode: mode === 'dine_in' || mode === 'delivery' ? mode : null,
    price: num(q.price),
    km: num(q.km),
    sort: SORTS.includes(sort) ? sort : 'recent'
  };
});

function patch(changes) {
  // 离场过渡期间（防抖回调等）路由已切走，不能把查询参数写到新页面上
  if (route.name !== 'explore' && route.name !== 'avoid') return;
  const next = { ...filters.value, ...changes };
  const query = {};
  if (next.q) query.q = next.q;
  if (next.cat) query.cat = String(next.cat);
  if (next.area) query.area = next.area;
  if (next.district) query.district = String(next.district);
  if (next.tags?.length) query.tags = next.tags.join(',');
  if (next.mode) query.mode = next.mode;
  if (next.price) query.price = String(next.price);
  if (next.km) query.km = String(next.km);
  if (next.sort && next.sort !== 'recent') query.sort = next.sort;
  router.replace({ query });
}

const filterCount = computed(() => {
  const f = filters.value;
  return [f.cat, f.district, f.area, f.mode, f.price, f.km].filter(Boolean).length + f.tags.length;
});
const hasAnyFilter = computed(() => filterCount.value > 0 || Boolean(filters.value.q));

const labelOf = (list, id) => list.find((x) => x.id === id)?.name || `#${id}`;
const activeItems = computed(() => {
  const f = filters.value;
  const items = [];
  if (f.q) items.push({ key: 'q', label: `“${f.q}”` });
  if (f.mode) items.push({ key: 'mode', label: f.mode === 'delivery' ? '外卖' : '到店' });
  if (f.km) items.push({ key: 'km', label: DISTANCE_OPTIONS.find((o) => o.value === f.km)?.label || `${f.km}km 内` });
  if (f.price) items.push({ key: 'price', label: PRICE_OPTIONS.find((o) => o.value === f.price)?.label || `¥${f.price} 以内` });
  if (f.cat) items.push({ key: 'cat', label: labelOf(categories.value, f.cat) });
  if (f.area) items.push({ key: 'area', label: f.area });
  if (f.district) items.push({ key: 'district', label: labelOf(districts.value, f.district) });
  for (const id of f.tags) items.push({ key: 'tags', value: id, label: `# ${labelOf(tags.value, id)}` });
  return items;
});

function removeItem(it) {
  if (it.key === 'tags') patch({ tags: filters.value.tags.filter((t) => t !== it.value) });
  else if (it.key === 'q') {
    qInput.value = '';
    patch({ q: '' });
  } else if (it.key === 'area') patch({ area: null, district: null });
  else patch({ [it.key]: null });
}
function clearAll() {
  qInput.value = '';
  router.replace({ query: filters.value.sort !== 'recent' ? { sort: filters.value.sort } : {} });
}

// ---------- 搜索框（防抖） ----------
const qInput = ref(filters.value.q);
const searchEl = ref(null);
let debounce = 0;
watch(qInput, (v) => {
  clearTimeout(debounce);
  debounce = setTimeout(() => {
    if (v.trim() !== filters.value.q) patch({ q: v.trim() });
  }, 300);
});
watch(() => filters.value.q, (q) => {
  if (q !== qInput.value.trim()) qInput.value = q;
});
function submitSearch() {
  clearTimeout(debounce);
  if (qInput.value.trim() !== filters.value.q) patch({ q: qInput.value.trim() });
  searchEl.value?.blur();
}

// ---------- 快捷筛选（竖屏横滑） ----------
const quick = computed(() => {
  const f = filters.value;
  return [
    { id: 'dine', label: '到店', on: f.mode === 'dine_in', act: () => patch({ mode: f.mode === 'dine_in' ? null : 'dine_in' }) },
    { id: 'deli', label: '外卖', icon: 'bike', on: f.mode === 'delivery', act: () => patch({ mode: f.mode === 'delivery' ? null : 'delivery' }) },
    { id: 'km2', label: '2km 内', on: f.km === 2, act: () => patch({ km: f.km === 2 ? null : 2 }) },
    { id: 'km10', label: '10km 内', on: f.km === 10, act: () => patch({ km: f.km === 10 ? null : 10 }) },
    { id: 'p50', label: '¥50 以内', on: f.price === 50, act: () => patch({ price: f.price === 50 ? null : 50 }) },
    ...categories.value.slice(0, 8).map((c) => ({ id: `c${c.id}`, label: c.name, on: f.cat === c.id, act: () => patch({ cat: f.cat === c.id ? null : c.id }) }))
  ];
});

// ---------- 视图 ----------
const savedView = (() => { try { return localStorage.getItem(VIEW_KEY); } catch { return null; } })();
const view = ref(savedView === 'grid' || savedView === 'list' ? savedView : wide.value ? 'grid' : 'list');
watch(view, (v) => { try { localStorage.setItem(VIEW_KEY, v); } catch { /* ignore */ } });
const sheetOpen = ref(false);

// ---------- 数据 ----------
const rows = ref([]);
const count = ref(0);
const loading = ref(true);
const loadingMore = ref(false);
const error = ref('');
let seq = 0;

function query(offset) {
  const f = filters.value;
  return {
    kind: props.kind,
    q: f.q,
    categoryId: f.cat,
    districtId: f.district,
    area: f.area,
    tagIds: f.tags,
    mode: f.mode,
    priceMax: f.price,
    kmMax: f.km,
    sort: f.sort,
    limit: PAGE,
    offset
  };
}

async function reload() {
  const my = ++seq;
  loading.value = true;
  error.value = '';
  try {
    const res = await listEntries(query(0));
    if (my !== seq) return;
    rows.value = res.rows;
    count.value = res.count;
  } catch (e) {
    if (my !== seq) return;
    error.value = errorMessage(e);
    rows.value = [];
    count.value = 0;
  } finally {
    if (my === seq) loading.value = false;
  }
}

const hasMore = computed(() => rows.value.length < count.value);
async function loadMore() {
  if (loading.value || loadingMore.value || !hasMore.value) return;
  const my = seq;
  loadingMore.value = true;
  try {
    const res = await listEntries(query(rows.value.length));
    if (my !== seq) return;
    const seen = new Set(rows.value.map((r) => r.id));
    rows.value = [...rows.value, ...res.rows.filter((r) => !seen.has(r.id))];
    count.value = res.count;
  } catch (e) {
    error.value = errorMessage(e);
  } finally {
    loadingMore.value = false;
  }
}

const filterKey = computed(() => JSON.stringify(filters.value));
watch(filterKey, () => {
  if (route.name === 'explore' || route.name === 'avoid') reload();
});

// 无限滚动
const sentinel = ref(null);
let observer = null;
onMounted(async () => {
  loadTaxonomy().catch(() => {});
  reload();
  observer = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) loadMore();
  }, { rootMargin: '600px 0px' });
  if (sentinel.value) observer.observe(sentinel.value);
  if (route.query.focus) {
    await nextTick();
    searchEl.value?.focus();
  }
});
// 已在探索页时再次点顶栏搜索（同一路径不会重新挂载）
watch(() => route.query.focus, (f) => {
  if (f) nextTick(() => searchEl.value?.focus());
});
watch(sentinel, (el, old) => {
  if (old) observer?.unobserve(old);
  if (el) observer?.observe(el);
});
onBeforeUnmount(() => {
  observer?.disconnect();
  clearTimeout(debounce);
});
</script>

<template>
  <div class="explore" :class="{ avoid: isAvoid }">
    <header class="head" :class="{ 'head-avoid': isAvoid }">
      <div class="container head-inner">
        <span class="eyebrow">{{ isAvoid ? 'Caution · 避雷帖' : 'Index · 推荐信' }}</span>
        <h1 class="title">
          <AppIcon v-if="isAvoid" name="warning" :size="30" class="title-ico" />
          {{ isAvoid ? '避雷榜' : '探索' }}
        </h1>
      </div>
    </header>

    <!-- 搜索（竖屏吸顶） -->
    <div class="search-bar">
      <div class="container search-inner">
        <form class="search" role="search" @submit.prevent="submitSearch">
          <AppIcon name="search" :size="18" class="search-ico" />
          <input
            ref="searchEl"
            v-model="qInput"
            class="search-input"
            type="search"
            enterkeyhint="search"
            :placeholder="isAvoid ? '搜索避雷帖' : '店名、品类、商圈、标签…'"
            aria-label="搜索"
          />
          <button v-if="qInput" type="button" class="search-clear" aria-label="清除" @click="qInput = ''"><AppIcon name="x" :size="16" /></button>
        </form>
        <div class="quick">
          <button type="button" class="chip quick-filter" :class="{ 'is-active': filterCount }" @click="sheetOpen = true">
            <AppIcon name="sliders" :size="15" />筛选<b v-if="filterCount" class="mono">{{ filterCount }}</b>
          </button>
          <button v-for="c in quick" :key="c.id" type="button" class="chip" :aria-pressed="c.on" @click="c.act">
            <AppIcon v-if="c.icon" :name="c.icon" :size="14" />{{ c.label }}
          </button>
        </div>
      </div>
    </div>

    <div class="container layout">
      <aside class="sidebar" aria-label="筛选">
        <div class="side-head">
          <span class="eyebrow">筛选</span>
          <button v-if="filterCount" type="button" class="link-btn" @click="clearAll">清空</button>
        </div>
        <FilterPanel :filters="filters" @patch="patch" />
      </aside>

      <section class="results-col">
        <div class="toolbar">
          <p class="count">
            <template v-if="loading && !rows.length"><span class="skeleton count-skel" /></template>
            <template v-else>共 <b class="mono">{{ count }}</b> {{ isAvoid ? '条' : '家' }}</template>
          </p>
          <span class="spacer" />
          <label class="sort">
            <span class="sr-only">排序</span>
            <select class="select select-sm" :value="filters.sort" @change="patch({ sort: $event.target.value })">
              <option v-for="o in SORT_OPTIONS" :key="o.value" :value="o.value">{{ o.label }}</option>
            </select>
          </label>
          <div class="view-toggle" role="group" aria-label="显示方式">
            <button type="button" class="btn btn-ghost btn-icon btn-sm" :aria-pressed="view === 'grid'" aria-label="网格" @click="view = 'grid'"><AppIcon name="grid" :size="16" /></button>
            <button type="button" class="btn btn-ghost btn-icon btn-sm" :aria-pressed="view === 'list'" aria-label="列表" @click="view = 'list'"><AppIcon name="list" :size="16" /></button>
          </div>
        </div>

        <ActiveFilters :items="activeItems" class="active-filters" @remove="removeItem" @clear="clearAll" />

        <div class="progress" :class="{ on: loading && rows.length }" aria-hidden="true" />

        <!-- 骨架 -->
        <div v-if="loading && !rows.length" class="results" :class="`is-${view}`">
          <div v-for="i in 8" :key="i" class="skel-card">
            <div class="skeleton skel-cover" />
            <div class="skel-body">
              <div class="skeleton" style="height: 14px; width: 36%" />
              <div class="skeleton" style="height: 18px; width: 78%" />
              <div class="skeleton" style="height: 12px; width: 56%" />
            </div>
          </div>
        </div>

        <EmptyState v-else-if="error && !rows.length" icon="refresh" title="加载失败" :text="error">
          <button class="btn" @click="reload">重试</button>
        </EmptyState>

        <EmptyState
          v-else-if="!rows.length"
          :icon="hasAnyFilter ? 'search' : isAvoid ? 'shield' : 'bowl'"
          :title="hasAnyFilter ? '没有找到匹配的店' : isAvoid ? '暂无避雷帖' : '还没有推荐信'"
        >
          <button v-if="hasAnyFilter" class="btn" @click="clearAll">清空筛选</button>
          <RouterLink v-else to="/submit" class="btn btn-primary"><AppIcon name="pen" :size="16" />写一封</RouterLink>
        </EmptyState>

        <TransitionGroup v-else tag="div" name="res" class="results" :class="[`is-${view}`, { stale: loading }]">
          <div v-for="(e, i) in rows" :key="e.id" class="cell" :style="{ '--i': i % PAGE }">
            <EntryCard :entry="e" :layout="view === 'list' ? 'row' : 'card'" />
          </div>
        </TransitionGroup>

        <div v-if="rows.length && hasMore" ref="sentinel" class="more">
          <button class="btn" :disabled="loadingMore" @click="loadMore">
            <AppIcon v-if="loadingMore" name="refresh" :size="16" class="spin" />{{ loadingMore ? '加载中' : '加载更多' }}
          </button>
        </div>
        <p v-else-if="rows.length > PAGE" class="end mono">— END · {{ count }} —</p>
      </section>
    </div>

    <AppModal :open="sheetOpen" title="筛选" width="560px" @close="sheetOpen = false">
      <FilterPanel :filters="filters" show-sort @patch="patch" />
      <template #footer>
        <button class="btn btn-ghost" :disabled="!filterCount" @click="clearAll">清空</button>
        <button class="btn btn-primary sheet-go" @click="sheetOpen = false">
          查看 <span class="mono">{{ loading ? '…' : count }}</span> {{ isAvoid ? '条' : '家' }}
        </button>
      </template>
    </AppModal>
  </div>
</template>

<style scoped>
.explore {
  --sticky-top: calc(var(--nav-h) + env(safe-area-inset-top, 0px));
}
.head {
  padding: clamp(28px, 5vw, 56px) 0 clamp(16px, 3vw, 28px);
}
.head-inner {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.title {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: var(--fs-2xl);
}
.head-avoid {
  background:
    repeating-linear-gradient(-45deg, transparent 0 14px, color-mix(in srgb, var(--danger) 6%, transparent) 14px 28px),
    var(--danger-soft);
  border-bottom: 1px solid color-mix(in srgb, var(--danger) 25%, transparent);
  margin-bottom: clamp(16px, 3vw, 28px);
}
.head-avoid .title,
.head-avoid .eyebrow {
  color: var(--danger);
}

/* 搜索 */
.search-inner {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.search {
  position: relative;
  display: flex;
  align-items: center;
}
.search-ico {
  position: absolute;
  left: 16px;
  color: var(--ink-3);
  pointer-events: none;
}
.search-input {
  width: 100%;
  height: 48px;
  padding: 0 44px 0 44px;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-pill);
  background: var(--surface);
  font-size: 16px;
  outline: none;
  transition: border-color var(--dur-fast), box-shadow var(--dur-fast);
}
.search-input:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent) 14%, transparent);
}
.search-input::-webkit-search-cancel-button {
  display: none;
}
.search-clear {
  position: absolute;
  right: 4px;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: 50%;
  background: none;
  color: var(--ink-3);
}
.quick {
  display: none;
}

.layout {
  display: grid;
  grid-template-columns: 260px minmax(0, 1fr);
  gap: clamp(24px, 3vw, 48px);
  align-items: start;
  padding-top: 24px;
}
.sidebar {
  position: sticky;
  top: calc(var(--sticky-top) + 20px);
  max-height: calc(100dvh - var(--sticky-top) - 40px);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding-right: 6px;
  scrollbar-width: thin;
}
.side-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 32px;
  margin-bottom: 14px;
}
.link-btn {
  border: 0;
  background: none;
  font-size: var(--fs-xs);
  font-weight: 600;
  color: var(--accent);
}

.results-col {
  min-width: 0;
}
.toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 40px;
}
.count {
  font-size: var(--fs-sm);
  color: var(--ink-3);
}
.count b {
  color: var(--ink);
  font-size: var(--fs-md);
}
.count-skel {
  display: inline-block;
  width: 72px;
  height: 16px;
  vertical-align: middle;
}
.select-sm {
  min-height: 36px;
  height: 36px;
  padding: 0 34px 0 14px;
  border-radius: var(--radius-pill);
  font-size: var(--fs-sm);
}
.view-toggle {
  display: flex;
  padding: 2px;
  border-radius: var(--radius-pill);
  background: var(--surface-2);
}
.view-toggle .btn[aria-pressed='true'] {
  --btn-bg: var(--surface);
  box-shadow: var(--shadow-1);
}
.active-filters {
  margin-top: 12px;
}
.progress {
  height: 2px;
  margin: 12px 0 14px;
  border-radius: 2px;
  background: linear-gradient(90deg, transparent, var(--accent), transparent) no-repeat;
  background-size: 40% 100%;
  opacity: 0;
  transition: opacity var(--dur);
}
.progress.on {
  opacity: 1;
  animation: sweep 1s linear infinite;
}
@keyframes sweep {
  from {
    background-position: -40% 0;
  }
  to {
    background-position: 140% 0;
  }
}

.results {
  position: relative;
  display: grid;
  gap: 18px;
  transition: opacity var(--dur);
}
.results.is-grid {
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
}
.results.is-list {
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 420px), 1fr));
  gap: 12px;
}
.results.stale {
  opacity: 0.55;
  pointer-events: none;
}
.cell {
  display: flex;
  min-width: 0;
}
.cell > :deep(.entry-card) {
  flex: 1;
}
.res-enter-active {
  animation: rise var(--dur-slow) var(--ease-out) both;
  animation-delay: calc(var(--i, 0) * 30ms);
}
.res-move {
  transition: transform 320ms var(--ease-out);
}

.skel-card {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: var(--surface);
  overflow: hidden;
}
.skel-cover {
  aspect-ratio: 4 / 3;
  border-radius: 0;
}
.skel-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px;
}
.is-list .skel-card {
  flex-direction: row;
  height: 112px;
}
.is-list .skel-cover {
  width: 96px;
  aspect-ratio: auto;
}
.is-list .skel-body {
  flex: 1;
}

.more {
  display: flex;
  justify-content: center;
  padding: 32px 0 8px;
}
.end {
  padding: 32px 0 8px;
  text-align: center;
  font-size: var(--fs-xs);
  letter-spacing: 0.16em;
  color: var(--ink-3);
}
.spin {
  animation: spin 900ms linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
.sheet-go {
  flex: 1;
  max-width: 260px;
}

@media (max-width: 899px) {
  .explore {
    --sticky-top: calc(var(--nav-h-narrow) + env(safe-area-inset-top, 0px));
  }
  .head {
    padding-bottom: 12px;
  }
  .head-avoid {
    margin-bottom: 0;
    padding-bottom: 20px;
  }
  .search-bar {
    position: sticky;
    top: var(--sticky-top);
    z-index: 20;
    padding: 10px 0;
    background: color-mix(in srgb, var(--bg) 88%, transparent);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border-bottom: 1px solid color-mix(in srgb, var(--line) 70%, transparent);
  }
  .search-input {
    height: 44px;
  }
  .quick {
    display: flex;
    gap: 6px;
    overflow-x: auto;
    margin-inline: calc(-1 * clamp(16px, 4vw, 40px));
    padding-inline: clamp(16px, 4vw, 40px);
    scrollbar-width: none;
  }
  .quick::-webkit-scrollbar {
    display: none;
  }
  .quick .chip {
    height: 34px;
    flex-shrink: 0;
  }
  .quick-filter b {
    display: inline-grid;
    place-items: center;
    min-width: 18px;
    height: 18px;
    padding: 0 4px;
    border-radius: 9px;
    background: var(--accent);
    color: var(--accent-contrast);
    font-size: 11px;
  }
  .layout {
    grid-template-columns: 1fr;
    padding-top: 14px;
  }
  .sidebar {
    display: none;
  }
  .results.is-grid {
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr));
    gap: 14px;
  }
}
@media (min-width: 900px) {
  .search-bar {
    margin-bottom: 0;
  }
  .search {
    max-width: 640px;
  }
}
</style>
