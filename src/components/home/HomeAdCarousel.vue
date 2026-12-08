<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import AppIcon from '@/components/AppIcon.vue';

const slides = [
  { file: 'student', title: '食研社专属福利', detail: '凭我校学生证，免费领取五十元无门槛代金券！（海报扫码领取）', duration: 30000 },
  { file: 'festival', title: '冬日微醺节', detail: '12 月 17–19 日 · 汇富集市 · 免费入场' },
  { file: 'apple', title: '苹果糖免费送', detail: '购买早鸟套票赠送苹果糖。' },
  { file: 'mulled-wine', title: '围炉煮红酒', detail: '暖冬限定，围炉小聚。' },
  { file: 'snow', title: '飘雪微醺夜', detail: '飘雪时间表见海报。' },
  { file: 'darts', title: '免费玩飞镖', detail: '参与飞镖游戏，赢集市消费券。' },
  { file: 'music', title: '城市乐队现场', detail: '三天乐队演出，阵容见海报。' },
  { file: 'market', title: '小酌一杯逛集市', detail: '热红酒与集市摊位，活动详情见海报。' },
  { file: 'diy', title: '免费挂件 DIY', detail: '动手做个小物件，带回冬日回忆。' }
].map(({ duration = 6000, ...slide }) => ({
  ...slide,
  duration,
  src: `${import.meta.env.BASE_URL}ads/${slide.file}.webp`,
  thumbnail: `${import.meta.env.BASE_URL}ads/thumbs/${slide.file}.webp`
}));

const index = ref(0);
const active = computed(() => slides[index.value]);
const card = ref(null);
const dialog = ref(null);
const previewOpen = ref(false);
const hovered = ref(false);
const focused = ref(false);
const visible = ref(false);
const pageVisible = ref(false);
const autoplay = ref(true);
const playing = computed(() => autoplay.value && visible.value && pageVisible.value && !hovered.value && !focused.value && !previewOpen.value);
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
let observer;
const prefetched = new Set();

function prefetch(src) {
  if (prefetched.has(src)) return;
  prefetched.add(src);
  const image = new Image();
  image.src = src;
}

function preloadFull() {
  prefetch(active.value.src);
}

function step(by) {
  index.value = (index.value + by + slides.length) % slides.length;
}

watch([playing, index], ([running], _, onCleanup) => {
  if (!running) return;
  const timer = window.setTimeout(() => step(1), active.value.duration);
  onCleanup(() => window.clearTimeout(timer));
});

watch([visible, pageVisible, index], ([isVisible, isPageVisible]) => {
  if (isVisible && isPageVisible) prefetch(slides[(index.value + 1) % slides.length].thumbnail);
}, { immediate: true });

function syncPage() { pageVisible.value = !document.hidden; }
function syncMotion() { autoplay.value = !motion.matches; }
function openPoster() {
  preloadFull();
  dialog.value.showModal();
  previewOpen.value = true;
}

onMounted(() => {
  syncPage();
  syncMotion();
  document.addEventListener('visibilitychange', syncPage);
  motion.addEventListener('change', syncMotion);
  observer = new IntersectionObserver(([entry]) => { visible.value = entry.isIntersecting; });
  observer.observe(card.value);
});
onUnmounted(() => {
  observer?.disconnect();
  document.removeEventListener('visibilitychange', syncPage);
  motion.removeEventListener('change', syncMotion);
});
</script>

<template>
  <section
    ref="card"
    class="ad-card"
    aria-label="活动广告轮播"
    @pointerenter="hovered = $event.pointerType === 'mouse'"
    @pointerleave="hovered = false"
    @focusin="focused = true"
    @focusout="focused = card.contains($event.relatedTarget)"
    @keydown.left.prevent="step(-1)"
    @keydown.right.prevent="step(1)"
  >
    <div class="ad-copy">
      <div class="ad-heading">
        <div class="eyebrow">活动速递</div>
        <span class="ad-count mono" :aria-label="`第 ${index + 1} 张，共 ${slides.length} 张`"><b>{{ String(index + 1).padStart(2, '0') }}</b><span aria-hidden="true"> / {{ String(slides.length).padStart(2, '0') }}</span></span>
      </div>
      <div class="ad-story" :aria-live="playing ? 'off' : 'polite'" aria-atomic="true">
        <Transition name="ad-copy">
          <div :key="index" class="ad-story-content">
            <h2>{{ active.title }}</h2>
            <p>{{ active.detail }}</p>
          </div>
        </Transition>
      </div>
      <div class="ad-controls">
        <div class="ad-buttons">
          <button type="button" aria-label="上一张海报" @click="step(-1)"><AppIcon name="chevronLeft" :size="16" /></button>
          <button type="button" aria-label="下一张海报" @click="step(1)"><AppIcon name="chevronRight" :size="16" /></button>
          <button type="button" :aria-label="autoplay ? '暂停自动轮播' : '开启自动轮播'" @click="autoplay = !autoplay">
            <svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor" aria-hidden="true">
              <path v-if="autoplay" d="M5 3h2v10H5zm4 0h2v10H9z" />
              <path v-else d="M5 3l8 5-8 5z" />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <div class="ad-art">
      <button type="button" class="ad-poster" :aria-label="`查看${active.title}完整海报`" @click="openPoster" @pointerenter="preloadFull" @focus="preloadFull">
        <span class="ad-poster-frame">
          <Transition name="ad-photo">
            <img :key="active.thumbnail" :src="active.thumbnail" alt="" width="240" height="320" :fetchpriority="index === 0 ? 'high' : 'auto'" decoding="async" />
          </Transition>
        </span>
        <span class="ad-view" aria-hidden="true">查看大图</span>
      </button>
    </div>
  </section>

  <dialog ref="dialog" class="ad-dialog" :aria-label="`${active.title}完整海报`" @close="previewOpen = false" @click.self="dialog.close()">
    <div v-if="previewOpen" class="ad-preview">
      <header><span class="serif">{{ active.title }}</span><button type="button" aria-label="关闭海报" autofocus @click="dialog.close()">关闭</button></header>
      <img :src="active.src" :alt="`${active.title}活动海报`" width="960" height="1280" />
    </div>
  </dialog>
</template>

<style scoped>
.ad-card {
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(104px, 27%, 184px);
  align-items: stretch;
  width: min(100%, 680px);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: var(--surface);
  box-shadow: var(--shadow-1);
}
.ad-copy { min-width: 0; padding: 12px clamp(12px, 2vw, 24px); }
.ad-heading { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.ad-story { display: grid; min-height: 70px; align-items: center; padding-block: 5px; }
.ad-story-content { grid-area: 1 / 1; }
.ad-story h2 { margin-bottom: 3px; font-size: clamp(1rem, 2.6vw, 1.5rem); font-weight: 700; }
.ad-story p { color: var(--ink-2); font-size: var(--fs-xs); line-height: 1.5; }
.ad-controls, .ad-buttons { display: flex; align-items: center; gap: 6px; }
.ad-controls { justify-content: flex-end; gap: 4px; }
.ad-count { color: var(--ink-2); white-space: nowrap; font-size: 11px; }
.ad-count b { color: var(--accent-ink); }
.ad-buttons button, .ad-preview button {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  padding: 0;
  color: var(--ink-2);
  border: 1px solid var(--line);
  border-radius: var(--radius-pill);
  background: var(--surface);
  cursor: pointer;
  transition: color var(--dur-fast), background var(--dur-fast);
}
.ad-buttons button:hover, .ad-preview button:hover { color: var(--accent-ink); background: var(--accent-wash); }
.ad-art {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 147px;
  padding: 8px;
  border-inline-start: 1px dashed var(--line-strong);
  border-radius: 0 var(--radius-lg) var(--radius-lg) 0;
  background: var(--accent-wash);
}
.ad-poster {
  position: relative;
  width: 84px;
  aspect-ratio: 3 / 4;
  padding: 0;
  border: 0;
  border-radius: 5px;
  background: none;
  cursor: zoom-in;
  --poster-scale: 1.38;
  --poster-offset: 1px;
  transform: translateY(var(--poster-offset)) rotate(9deg) scale(var(--poster-scale));
  transition: transform var(--dur-slow) var(--ease-out);
}
@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .ad-poster:hover { transform: translateY(calc(var(--poster-offset) - 2px)) rotate(5deg) scale(var(--poster-scale)); }
}
.ad-poster-frame {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: inherit;
  background: var(--surface-2);
  box-shadow: var(--shadow-3);
}
.ad-poster img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; }
.ad-view {
  position: absolute;
  inset-block-start: calc(100% + 3px);
  inset-inline: 0;
  color: var(--accent-ink);
  font-size: 8px;
  line-height: 1.4;
  white-space: nowrap;
}
@media (max-width: 600px) {
  .ad-poster { --poster-scale: 1.18; --poster-offset: 6px; }
}
@media (max-width: 360px) {
  .ad-poster { --poster-scale: 1.02; }
}
.ad-copy-enter-active, .ad-copy-leave-active, .ad-photo-enter-active, .ad-photo-leave-active {
  transition: opacity var(--dur-slow) var(--ease-out), transform var(--dur-slow) var(--ease-out);
}
.ad-copy-enter-from { opacity: 0; transform: translateY(4px); }
.ad-copy-leave-to { opacity: 0; transform: translateY(-4px); }
.ad-photo-enter-from, .ad-photo-leave-to { opacity: 0; }
.ad-dialog {
  width: max-content;
  max-width: calc(100vw - 24px);
  max-height: calc(100dvh - 24px);
  padding: 0;
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: var(--surface);
  box-shadow: var(--shadow-3);
}
.ad-dialog::backdrop { background: var(--overlay); }
.ad-preview { padding: 8px; }
.ad-preview header { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 0 4px 8px; }
.ad-preview button { width: auto; padding-inline: 10px; }
.ad-preview img { width: auto; height: auto; max-height: calc(100dvh - 84px); border-radius: var(--radius-sm); }
@media (max-width: 380px) {
  .ad-buttons { gap: 4px; }
  .ad-buttons button { width: 32px; height: 32px; }
}
@media (prefers-reduced-motion: reduce) {
  .ad-copy-enter-active, .ad-copy-leave-active, .ad-photo-enter-active, .ad-photo-leave-active { transition: none; }
}
</style>
