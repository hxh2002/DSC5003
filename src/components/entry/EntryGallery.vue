<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import AppIcon from '@/components/AppIcon.vue';
import EntryCover from '@/components/EntryCover.vue';

const props = defineProps({ entry: { type: Object, required: true }, ratio: { type: String, default: '16 / 10' } });
const photos = computed(() => [...new Set([props.entry.cover_url, ...(props.entry.photos || [])].filter(Boolean))]);
const track = ref(null);
const idx = ref(0);
const lightbox = ref(-1);
let previousOverflow = '';
function onScroll() {
  const el = track.value;
  if (el?.clientWidth) idx.value = Math.round(el.scrollLeft / el.clientWidth);
}
function go(index) { track.value?.scrollTo({ left: index * track.value.clientWidth, behavior: 'smooth' }); }
function close() { lightbox.value = -1; }
function step(delta) { lightbox.value = (lightbox.value + delta + photos.value.length) % photos.value.length; }
function onKey(e) {
  if (e.key === 'Escape') close();
  else if (e.key === 'ArrowRight') step(1);
  else if (e.key === 'ArrowLeft') step(-1);
}
watch(lightbox, (index, previous) => {
  if (index >= 0 && previous < 0) {
    previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
  } else if (index < 0) {
    document.documentElement.style.overflow = previousOverflow;
    window.removeEventListener('keydown', onKey);
  }
});
watch(() => props.entry.id, () => { close(); idx.value = 0; track.value?.scrollTo({ left: 0 }); });
onBeforeUnmount(() => {
  if (lightbox.value >= 0) document.documentElement.style.overflow = previousOverflow;
  window.removeEventListener('keydown', onKey);
});
let touchX = null;
function touchStart(e) { touchX = e.touches[0].clientX; }
function touchEnd(e) {
  if (touchX === null) return;
  const delta = e.changedTouches[0].clientX - touchX;
  if (Math.abs(delta) > 50 && photos.value.length > 1) step(delta < 0 ? 1 : -1);
  touchX = null;
}
</script>

<template>
  <div class="gallery">
    <template v-if="photos.length">
      <div ref="track" class="track" :style="{ aspectRatio: ratio }" @scroll.passive="onScroll">
        <button v-for="(photo, i) in photos" :key="photo" type="button" class="slide" :aria-label="`查看第 ${i + 1} 张`" @click="lightbox = i"><img :src="photo" :alt="`${entry.name} ${i + 1}`" :loading="i ? 'lazy' : 'eager'" /></button>
      </div>
      <template v-if="photos.length > 1">
        <span class="counter mono">{{ idx + 1 }} / {{ photos.length }}</span>
        <button type="button" class="nav prev" aria-label="上一张" :disabled="idx === 0" @click="go(idx - 1)"><AppIcon name="chevronLeft" :size="18" /></button>
        <button type="button" class="nav next" aria-label="下一张" :disabled="idx === photos.length - 1" @click="go(idx + 1)"><AppIcon name="chevronRight" :size="18" /></button>
        <div class="dots"><button v-for="(photo, i) in photos" :key="photo" type="button" class="dot" :class="{ on: i === idx }" :aria-label="`第 ${i + 1} 张`" @click="go(i)" /></div>
      </template>
    </template>
    <EntryCover v-else :entry="entry" :ratio="ratio" class="frame" />
    <slot />
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="lightbox >= 0" class="lightbox" role="dialog" aria-modal="true" :aria-label="entry.name" @click.self="close" @touchstart.passive="touchStart" @touchend="touchEnd">
          <Transition name="swap" mode="out-in"><img :key="lightbox" :src="photos[lightbox]" :alt="entry.name" class="lb-img" @click.self="close" /></Transition>
          <button type="button" class="lb-btn lb-close" aria-label="关闭" @click="close"><AppIcon name="x" :size="20" /></button>
          <template v-if="photos.length > 1">
            <button type="button" class="lb-btn lb-prev" aria-label="上一张" @click="step(-1)"><AppIcon name="chevronLeft" :size="22" /></button>
            <button type="button" class="lb-btn lb-next" aria-label="下一张" @click="step(1)"><AppIcon name="chevronRight" :size="22" /></button>
            <span class="lb-count mono">{{ lightbox + 1 }} / {{ photos.length }}</span>
          </template>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.gallery { position: relative; overflow: hidden; border-radius: var(--radius-lg); background: var(--surface-2); border: 1px solid var(--line); }
.track { display: flex; width: 100%; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; overscroll-behavior-x: contain; }
.track::-webkit-scrollbar { display: none; }
.slide { scroll-snap-align: start; cursor: zoom-in; background: none; border: 0; flex: 0 0 100%; height: 100%; padding: 0; }
.slide img { width: 100%; height: 100%; object-fit: cover; }
.counter { position: absolute; top: 12px; right: 12px; border-radius: var(--radius-pill); background: color-mix(in srgb, var(--surface) 80%, transparent); backdrop-filter: blur(6px); padding: 2px 8px; font-size: 11px; }
.nav { position: absolute; top: 50%; margin-top: -20px; display: grid; place-items: center; width: 40px; height: 40px; border: 0; border-radius: 50%; background: color-mix(in srgb, var(--surface) 86%, transparent); box-shadow: var(--shadow-1); opacity: 0; transition: opacity var(--dur-fast), transform var(--dur-fast) var(--ease-out); }
.gallery:hover .nav:not(:disabled) { opacity: 1; }
.nav:disabled { pointer-events: none; }
.prev { left: 12px; }
.next { right: 12px; }
.dots { position: absolute; bottom: 10px; left: 0; right: 0; display: flex; justify-content: center; gap: 2px; }
.dot { display: grid; place-items: center; width: 20px; height: 20px; padding: 0; border: 0; background: none; }
.dot::before { content: ''; width: 6px; height: 6px; opacity: .55; background: #fff; border-radius: 3px; box-shadow: 0 0 3px #00000059; transition: width var(--dur) var(--ease-out), opacity var(--dur); }
.dot.on::before { opacity: 1; width: 16px; }
.lightbox { position: fixed; inset: 0; z-index: 200; display: grid; place-items: center; padding: 56px 16px; background: color-mix(in srgb, var(--bg) 94%, transparent); backdrop-filter: blur(10px); }
.lb-img { object-fit: contain; border-radius: var(--radius-md); max-width: min(100%,1200px); max-height: calc(100dvh - 112px); box-shadow: var(--shadow-3); }
.lb-btn { position: absolute; display: grid; place-items: center; width: 44px; height: 44px; border: 1px solid var(--line); border-radius: 50%; background: var(--surface); color: var(--ink); box-shadow: var(--shadow-1); }
.lb-close { top: calc(12px + env(safe-area-inset-top,0px)); right: 12px; }
.lb-prev { top: 50%; margin-top: -22px; left: 12px; }
.lb-next { top: 50%; margin-top: -22px; right: 12px; }
.lb-count { position: absolute; bottom: calc(16px + env(safe-area-inset-bottom,0px)); font-size: var(--fs-sm); color: var(--ink-2); }
.swap-enter-active, .swap-leave-active { transition: opacity .18s var(--ease-out), transform .22s var(--ease-out); }
.swap-enter-from { opacity: 0; transform: scale(.97); }
.swap-leave-to { opacity: 0; }
@media (hover: none) { .nav { display: none; } }
</style>
