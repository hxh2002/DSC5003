<script setup>
import { computed, ref } from 'vue';
import AppIcon from '@/components/AppIcon.vue';

const props = defineProps({
  entry: { type: Object, required: true },
  ratio: { type: String, default: '16 / 10' }
});

const idx = ref(0);
const photos = computed(() => {
  const arr = [props.entry.cover_url, ...(props.entry.photos || [])].filter(Boolean);
  return arr;
});
</script>

<template>
  <div class="gallery" :style="{ aspectRatio: ratio }">
    <div class="track" :style="{ transform: `translateX(-${idx * 100}%)` }">
      <div v-for="(p, i) in photos" :key="i" class="slide">
        <img :src="p" :alt="`${entry.name} ${i + 1}`" loading="lazy" />
      </div>
      <div v-if="!photos.length" class="slide placeholder">
        <AppIcon name="bowl" :size="48" />
      </div>
    </div>
    <button v-if="photos.length > 1" class="nav prev" aria-label="上一张" @click="idx = (idx - 1 + photos.length) % photos.length">
      <AppIcon name="arrowLeft" :size="18" />
    </button>
    <button v-if="photos.length > 1" class="nav next" aria-label="下一张" @click="idx = (idx + 1) % photos.length">
      <AppIcon name="arrowLeft" :size="18" style="transform: rotate(180deg)" />
    </button>
    <div v-if="photos.length > 1" class="dots">
      <button v-for="(_, i) in photos" :key="i" class="dot" :class="{ on: i === idx }" :aria-label="`第 ${i + 1} 张`" @click="idx = i" />
    </div>
  </div>
</template>

<style scoped>
.gallery {
  position: relative;
  width: 100%;
  overflow: hidden;
  border-radius: var(--radius-lg);
  background: var(--surface-2);
}
.track {
  display: flex;
  width: 100%;
  height: 100%;
  transition: transform 420ms var(--ease-out);
}
.slide {
  flex: 0 0 100%;
  height: 100%;
}
.slide img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.placeholder {
  display: grid;
  place-items: center;
  color: var(--ink-3);
}
.nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 50%;
  background: color-mix(in srgb, var(--ink) 40%, transparent);
  color: #fff;
  opacity: 0;
  transition: opacity var(--dur-fast);
}
.gallery:hover .nav { opacity: 1; }
.prev { left: 12px; }
.next { right: 12px; }
.dots {
  position: absolute;
  bottom: 12px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 6px;
}
.dot {
  width: 6px;
  height: 6px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: color-mix(in srgb, #fff 60%, transparent);
  transition: all var(--dur-fast);
}
.dot.on {
  width: 18px;
  border-radius: 3px;
  background: #fff;
}
</style>
