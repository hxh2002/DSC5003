<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AppIcon from '@/components/AppIcon.vue';
import EmptyState from '@/components/EmptyState.vue';
import StarRating from '@/components/StarRating.vue';
import EntryGallery from '@/components/entry/EntryGallery.vue';
import LetterCard from '@/components/entry/LetterCard.vue';
import InfoCard from '@/components/entry/InfoCard.vue';
import RatingPanel from '@/components/entry/RatingPanel.vue';
import MyRating from '@/components/entry/MyRating.vue';
import CommentThread from '@/components/entry/CommentThread.vue';
import EntrySupplements from '@/components/entry/EntrySupplements.vue';
import { useAuth } from '@/composables/useAuth.js';
import { toast } from '@/composables/useToast.js';
import { errorMessage } from '@/lib/errors.js';
import { formatDate, formatScore } from '@/lib/format.js';
import { KIND_LABELS, STATUS_LABELS } from '@/lib/constants.js';
import { getEntry } from '@/services/entries.service.js';
import { deleteRating, getMyRating, getRatingDistribution, isFavorite, saveRating, setFavorite } from '@/services/interactions.service.js';

const props = defineProps({ id: { type: Number, required: true } });

const route = useRoute();
const router = useRouter();
const { user, isLoggedIn, isAdmin, isBanned } = useAuth();

const entry = ref(null);
const loading = ref(true);
const error = ref('');
const distribution = ref([0, 0, 0, 0, 0]);
const myRating = ref(null);
const fav = ref(false);
const favPop = ref(false);
const savingRating = ref(false);
const flashRating = ref(false);
const thread = ref(null);
const ratingEl = ref(null);

const isAvoid = computed(() => entry.value?.kind === 'avoid');
const isPublished = computed(() => entry.value?.status === 'published');
const isAuthor = computed(() => Boolean(user.value && entry.value?.author_id === user.value.id));
const canEdit = computed(() => isAdmin.value || (isAuthor.value && !isPublished.value));
const canRate = computed(() => isLoggedIn.value && !isBanned.value && isPublished.value);
const loginLink = computed(() => ({ path: '/login', query: { redirect: route.fullPath } }));
const subline = computed(() => {
  const e = entry.value;
  if (!e) return [];
  return [e.category_name, e.district_name || e.area].filter(Boolean);
});

async function loadPersonal() {
  const uid = user.value?.id;
  if (!uid || !entry.value) {
    myRating.value = null;
    fav.value = false;
    return;
  }
  const [r, f] = await Promise.allSettled([getMyRating(props.id, uid), isFavorite(props.id, uid)]);
  myRating.value = r.status === 'fulfilled' ? r.value : null;
  fav.value = f.status === 'fulfilled' ? f.value : false;
}

let loadVersion = 0;
async function load() {
  const version = ++loadVersion;
  const id = props.id;
  loading.value = true;
  error.value = '';
  entry.value = null;
  try {
    const fresh = await getEntry(id);
    if (version !== loadVersion) return;
    entry.value = fresh;
    if (entry.value) {
      document.title = `${entry.value.name} · 美食研究计划`;
      const [dist] = await Promise.allSettled([getRatingDistribution(props.id), loadPersonal()]);
      if (version !== loadVersion) return;
      if (dist.status === 'fulfilled') distribution.value = dist.value;
    }
  } catch (e) {
    if (version === loadVersion) error.value = errorMessage(e);
  } finally {
    if (version === loadVersion) loading.value = false;
  }
  if (version === loadVersion && entry.value && route.hash === '#comments') {
    await nextTick();
    setTimeout(() => document.getElementById('comments')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 400);
  }
}

async function refreshStats() {
  const id = props.id;
  const version = loadVersion;
  try {
    const [fresh, dist] = await Promise.all([getEntry(id), getRatingDistribution(id)]);
    if (id !== props.id || version !== loadVersion) return;
    if (fresh) entry.value = fresh;
    distribution.value = dist;
  } catch {
    /* 静默 */
  }
}

watch(() => props.id, load, { immediate: true });
watch(() => user.value?.id, loadPersonal);
const prevTitle = document.title;
onBeforeUnmount(() => { document.title = prevTitle; });

// ---------- 打分 ----------
async function onSaveRating(payload) {
  if (!canRate.value) return;
  savingRating.value = true;
  try {
    const existed = Boolean(myRating.value);
    await saveRating(props.id, user.value.id, payload);
    myRating.value = { ...payload };
    toast.success(existed ? '评分已更新' : '已评分');
    await refreshStats();
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    savingRating.value = false;
  }
}
async function onRemoveRating() {
  savingRating.value = true;
  try {
    await deleteRating(props.id, user.value.id);
    myRating.value = null;
    toast.success('已撤回评分');
    await refreshStats();
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    savingRating.value = false;
  }
}

// ---------- 收藏 / 分享 ----------
let favBusy = false;
async function toggleFav() {
  if (!isLoggedIn.value) {
    router.push(loginLink.value);
    return;
  }
  // 请求未完成前忽略连点，避免插入 / 删除乱序导致状态与库内不一致
  if (favBusy) return;
  favBusy = true;
  const next = !fav.value;
  fav.value = next;
  entry.value.favorite_count = Math.max(0, (entry.value.favorite_count || 0) + (next ? 1 : -1));
  if (next) {
    favPop.value = false;
    requestAnimationFrame(() => { favPop.value = true; });
  }
  try {
    await setFavorite(props.id, user.value.id, next);
    toast.success(next ? '已收藏' : '已取消收藏');
  } catch (e) {
    fav.value = !next;
    entry.value.favorite_count += next ? -1 : 1;
    toast.error(errorMessage(e));
  } finally {
    favBusy = false;
  }
}

async function share() {
  const url = window.location.href.split('#')[0];
  const title = entry.value?.name || '美食研究计划';
  if (navigator.share) {
    try {
      await navigator.share({ title, url });
      return;
    } catch (e) {
      if (e?.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(`${title} ${url}`);
    toast.success('链接已复制');
  } catch {
    toast.error('复制失败');
  }
}

// ---------- 竖屏底栏 ----------
function goRate() {
  if (!isLoggedIn.value) {
    router.push(loginLink.value);
    return;
  }
  ratingEl.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  flashRating.value = false;
  requestAnimationFrame(() => { flashRating.value = true; });
}
function goComment() {
  document.getElementById('comments')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (isLoggedIn.value) setTimeout(() => thread.value?.focusComposer(), 450);
}
</script>

<template>
  <div class="entry-page" :class="{ avoid: isAvoid }">
    <!-- 加载 -->
    <div v-if="loading && !entry" class="container layout">
      <div class="a-head stack" style="--gap: 12px">
        <div class="skeleton" style="height: 12px; width: 120px" />
        <div class="skeleton" style="height: 40px; width: 70%" />
      </div>
      <div class="a-gallery skeleton" style="aspect-ratio: 16 / 10; border-radius: var(--radius-lg)" />
      <div class="a-side stack">
        <div class="skeleton" style="height: 260px; border-radius: var(--radius-lg)" />
        <div class="skeleton" style="height: 200px; border-radius: var(--radius-lg)" />
      </div>
      <div class="a-letter skeleton" style="height: 220px; border-radius: var(--radius-md)" />
    </div>

    <div v-else-if="error" class="container state">
      <EmptyState icon="refresh" title="加载失败" :text="error">
        <button class="btn" @click="load">重试</button>
      </EmptyState>
    </div>

    <div v-else-if="!entry" class="container state">
      <EmptyState icon="compass" title="没有找到这条记录">
        <RouterLink to="/explore" class="btn btn-primary">去探索</RouterLink>
      </EmptyState>
    </div>

    <article v-else class="container layout">
      <!-- 标题 -->
      <header class="a-head head">
        <!-- 审核状态 -->
        <div v-if="!isPublished" class="banner" :class="`is-${entry.status}`">
          <span class="stamp banner-stamp">{{ STATUS_LABELS[entry.status] }}</span>
          <div class="banner-text">
            <strong>{{ entry.status === 'pending' ? '等待审核' : '未通过审核' }}</strong>
            <p v-if="entry.status === 'rejected' && entry.reject_reason">{{ entry.reject_reason }}</p>
          </div>
          <RouterLink v-if="canEdit" :to="`/entry/${entry.id}/edit`" class="btn btn-sm">修改</RouterLink>
        </div>
        <div class="head-top">
          <RouterLink :to="isAvoid ? '/avoid' : '/explore'" class="back" aria-label="返回"><AppIcon name="arrowLeft" :size="16" /></RouterLink>
          <span class="eyebrow">NO.{{ String(entry.id).padStart(3, '0') }} · {{ KIND_LABELS[entry.kind] }}</span>
          <span v-if="entry.is_featured" class="stamp feat-stamp">精选</span>
          <span v-if="isAvoid" class="stamp avoid-stamp">避雷</span>
        </div>
        <h1 class="name">{{ entry.name }}</h1>
        <div class="sub">
          <span v-for="s in subline" :key="s">{{ s }}</span>
          <span v-if="entry.rating_count" class="sub-score">
            <StarRating :value="Number(entry.rating_avg)" :size="13" />
            <b class="mono">{{ formatScore(entry.rating_avg) }}</b>
          </span>
          <span class="mono date">{{ formatDate(entry.created_at) }}</span>
        </div>
        <div class="head-actions">
          <button type="button" class="btn fav-btn" :class="{ on: fav, pop: favPop }" :aria-pressed="fav" @click="toggleFav">
            <AppIcon name="heart" :size="17" class="heart" />{{ fav ? '已收藏' : '收藏' }}<span v-if="entry.favorite_count" class="mono fav-n">{{ entry.favorite_count }}</span>
          </button>
          <button type="button" class="btn" @click="share"><AppIcon name="share" :size="16" />分享</button>
          <RouterLink v-if="canEdit" :to="`/entry/${entry.id}/edit`" class="btn btn-ghost"><AppIcon :name="isAdmin ? 'shield' : 'edit'" :size="16" />{{ isAdmin ? '管理编辑' : '编辑' }}</RouterLink>
        </div>
      </header>

      <EntryGallery :entry="entry" class="a-gallery" ratio="16 / 10" />

      <!-- 侧栏 -->
      <aside class="a-side side">
        <section ref="ratingEl" class="rating card" :class="{ flash: flashRating }" @animationend="flashRating = false">
          <RatingPanel :entry="entry" :distribution="distribution" />
          <hr class="divider" />
          <div id="my-rating">
            <MyRating v-if="canRate" :rating="myRating" :saving="savingRating" @save="onSaveRating" @remove="onRemoveRating" />
            <div v-else-if="!isPublished" class="gate"><AppIcon name="clock" :size="16" />审核通过后开放打分</div>
            <div v-else-if="!isLoggedIn" class="gate">
              <AppIcon name="star" :size="16" />登录后打分
              <span class="spacer" />
              <RouterLink :to="loginLink" class="btn btn-sm btn-ink">登录</RouterLink>
            </div>
            <div v-else class="gate"><AppIcon name="lock" :size="16" />账号已被限制</div>
          </div>
        </section>
        <InfoCard :entry="entry" />
      </aside>

      <LetterCard :entry="entry" class="a-letter" />

      <EntrySupplements :key="id" :entry-id="id" :open="isPublished && entry.id === id" class="a-supplements" />

      <CommentThread
        ref="thread"
        class="a-comments"
        :entry-id="entry.id"
        :entry-author-id="entry.author_id"
        :open="isPublished"
        @count="(n) => (entry.comment_count = n)"
      />

      <!-- 竖屏底部操作栏 -->
      <nav class="action-bar" :class="{ 'with-admin': isAdmin }" aria-label="操作">
        <button type="button" class="ab-btn" :class="{ on: fav, pop: favPop }" @click="toggleFav">
          <AppIcon name="heart" :size="20" class="heart" /><span>{{ fav ? '已收藏' : '收藏' }}</span>
        </button>
        <button type="button" class="ab-btn" :class="{ on: myRating }" :disabled="!isPublished" @click="goRate">
          <AppIcon name="star" :size="20" class="star-ico" /><span>{{ myRating ? `${myRating.score} 分` : '打分' }}</span>
        </button>
        <button type="button" class="ab-btn" :disabled="!isPublished" @click="goComment">
          <AppIcon name="chat" :size="20" /><span>评论<template v-if="entry.comment_count"> {{ entry.comment_count }}</template></span>
        </button>
        <button type="button" class="ab-btn" @click="share"><AppIcon name="share" :size="20" /><span>分享</span></button>
        <RouterLink v-if="isAdmin" :to="`/entry/${entry.id}/edit`" class="ab-btn admin-edit"><AppIcon name="shield" :size="20" /><span>管理编辑</span></RouterLink>
      </nav>
    </article>
  </div>
</template>

<style scoped>
.entry-page {
  --sticky-top: calc(var(--nav-h) + env(safe-area-inset-top, 0px));
  padding-top: clamp(20px, 4vw, 40px);
}
.state {
  padding-block: 64px;
}
.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(300px, 380px);
  grid-template-areas:
    'head side'
    'gallery side'
    'letter side'
    'supplements side'
    'comments side';
  grid-template-rows: auto auto auto auto 1fr;
  column-gap: clamp(28px, 4vw, 56px);
  row-gap: 28px;
  align-items: start;
}
.a-head {
  grid-area: head;
}
.a-gallery {
  grid-area: gallery;
}
.a-side {
  grid-area: side;
}
.a-letter {
  grid-area: letter;
}
.a-supplements {
  grid-area: supplements;
}
.a-comments {
  grid-area: comments;
  padding-top: 12px;
}

/* 状态横幅 */
.banner {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 18px;
  border-radius: var(--radius-md);
  border: 1px dashed var(--line-strong);
  background: var(--amber-soft);
}
.banner.is-rejected {
  background: var(--danger-soft);
}
.banner-stamp {
  flex-shrink: 0;
  color: var(--amber);
  animation: stamp-in 600ms var(--ease-out) both;
}
.is-rejected .banner-stamp {
  color: var(--danger);
}
.banner-text {
  flex: 1;
  min-width: 0;
  font-size: var(--fs-sm);
}
.banner-text p {
  color: var(--ink-2);
}

/* 标题 */
.head {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.head-top {
  display: flex;
  align-items: center;
  gap: 10px;
}
.back {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  margin-left: -6px;
  border-radius: 50%;
  color: var(--ink-3);
  transition: background-color var(--dur-fast), color var(--dur-fast);
}
.back:hover {
  background: var(--surface-2);
  color: var(--ink);
}
.feat-stamp,
.avoid-stamp {
  font-size: 11px;
  padding: 1px 8px;
  animation: stamp-in 600ms var(--ease-out) 200ms both;
}
.avoid-stamp {
  color: var(--danger);
}
.name {
  font-size: var(--fs-2xl);
  font-weight: 700;
  line-height: 1.18;
  word-break: break-word;
}
.avoid .name {
  text-decoration: underline wavy color-mix(in srgb, var(--danger) 45%, transparent) 2px;
  text-underline-offset: 10px;
}
.sub {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 14px;
  font-size: var(--fs-sm);
  color: var(--ink-2);
}
.sub-score {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.date {
  color: var(--ink-3);
  font-size: var(--fs-xs);
}
.head-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 4px;
}
.fav-n {
  padding-left: 6px;
  margin-left: 2px;
  border-left: 1px solid var(--line-strong);
  color: var(--ink-3);
  font-weight: 400;
}
.fav-btn.on {
  --btn-bg: var(--accent-wash);
  --btn-line: var(--accent-soft);
  --btn-ink: var(--accent-ink);
}
.on .heart {
  fill: currentColor;
}
.pop .heart {
  animation: heart-pop 520ms var(--ease-spring);
}
@keyframes heart-pop {
  0% {
    transform: scale(0.4);
  }
  50% {
    transform: scale(1.35);
  }
  100% {
    transform: scale(1);
  }
}

/* 侧栏 */
.side {
  position: sticky;
  top: calc(var(--sticky-top) + 20px);
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-height: calc(100dvh - var(--sticky-top) - 36px);
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  padding-bottom: 4px;
}
.rating {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 20px;
  flex-shrink: 0;
}
.rating.flash {
  animation: flash 1.2s var(--ease-out);
}
@keyframes flash {
  0%,
  60% {
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 45%, transparent);
  }
}
.side :deep(.info) {
  flex-shrink: 0;
}
.gate {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 40px;
  font-size: var(--fs-sm);
  color: var(--ink-2);
}
.avoid .rating {
  border-color: color-mix(in srgb, var(--danger) 30%, var(--line));
}

/* 底栏（仅竖屏） */
.action-bar {
  display: none;
}

@media (max-width: 899px) {
  .entry-page {
    --sticky-top: calc(var(--nav-h-narrow) + env(safe-area-inset-top, 0px));
    padding-top: 12px;
    padding-bottom: 72px;
  }
  .layout {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      'gallery'
      'head'
      'side'
      'letter'
      'supplements'
      'comments';
    grid-template-rows: none;
    row-gap: 20px;
  }
  .layout > .a-gallery {
    margin-inline: calc(-1 * clamp(16px, 4vw, 40px) + 8px);
  }
  .side {
    position: static;
    max-height: none;
    overflow: visible;
  }
  .head-actions {
    display: none;
  }
  .action-bar.with-admin {
    grid-template-columns: repeat(5, 1fr);
  }
  .admin-edit {
    color: var(--accent-ink);
    background: var(--accent-wash);
  }
  .action-bar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: calc(var(--tabbar-h) + var(--safe-bottom));
    z-index: 40;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    padding: 6px 8px;
    background: color-mix(in srgb, var(--surface) 92%, transparent);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    border-top: 1px solid var(--line);
    box-shadow: 0 -6px 20px -12px color-mix(in srgb, var(--ink) 30%, transparent);
  }
  .ab-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    min-height: 48px;
    border: 0;
    border-radius: var(--radius-sm);
    background: none;
    font-size: 11px;
    color: var(--ink-2);
    transition: transform var(--dur-fast) var(--ease-out), color var(--dur-fast);
  }
  .ab-btn:active {
    transform: scale(0.92);
  }
  .ab-btn:disabled {
    opacity: 0.4;
  }
  .ab-btn.on {
    color: var(--accent);
  }
  .ab-btn.on .star-ico {
    fill: var(--star);
    color: var(--star);
  }
}
</style>
