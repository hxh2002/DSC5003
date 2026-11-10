<script setup>
import { computed } from 'vue';
import AppIcon from './AppIcon.vue';
import { firstChar, avatarColor } from '@/lib/image.js';

const props = defineProps({
  entry: { type: Object, required: true },
  ratio: { type: String, default: '4 / 3' },
  showSerial: { type: Boolean, default: true }
});

const hue = computed(() => props.entry.category_hue ?? 20);
</script>

<template>
  <div class="cover" :style="{ aspectRatio: ratio }">
    <img v-if="entry.cover_url" :src="entry.cover_url" :alt="entry.name" loading="lazy" @error="$event.target.style.display = 'none'" />
    <div v-else class="glyph" :style="{ background: `oklch(var(--cover-l) var(--cover-c) ${hue})`, color: `oklch(var(--cover-ink-l) 0.1 ${hue})` }">
      <span>{{ firstChar(entry.name) }}</span>
    </div>
    <span v-if="showSerial" class="serial mono">FRP-{{ String(entry.id).padStart(4, '0') }}</span>
    <div v-if="entry.photos?.length" class="photo-count">
      <AppIcon name="eye" :size="12" /> {{ entry.photos.length }}
    </div>
  </div>
</template>

<style scoped>
.cover {
  position: relative;
  width: 100%;
  overflow: hidden;
  background: var(--surface-2);
}
.cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform var(--dur-slow) var(--ease-out);
}
.glyph {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
}
.glyph span {
  font-family: var(--font-serif);
  font-size: clamp(36px, 8vw, 72px);
  font-weight: 700;
}
.serial {
  position: absolute;
  left: 10px;
  top: 10px;
  padding: 2px 8px;
  background: color-mix(in srgb, var(--surface) 80%, transparent);
  border-radius: var(--radius-xs);
  font-size: 10px;
  letter-spacing: 0.08em;
  color: var(--ink-2);
  backdrop-filter: blur(4px);
}
.photo-count {
  position: absolute;
  right: 10px;
  bottom: 10px;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 8px;
  background: color-mix(in srgb, var(--ink) 60%, transparent);
  color: var(--ink-inverse);
  border-radius: var(--radius-xs);
  font-size: 11px;
}
</style>
