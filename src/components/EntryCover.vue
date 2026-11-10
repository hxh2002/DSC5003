<script setup>
import { computed, ref, watch } from 'vue';
import AppIcon from './AppIcon.vue';

const props = defineProps({
  entry: { type: Object, required: true },
  ratio: { type: String, default: '4 / 3' },
  showSerial: { type: Boolean, default: true }
});
const hue = computed(() => props.entry.category_hue ?? 20);
const source = computed(() => props.entry.cover_url || props.entry.photos?.[0] || '');
const failed = ref(false);
watch(source, () => { failed.value = false; });
const hasPhoto = computed(() => source.value && !failed.value);
const glyph = computed(() => (props.entry.name || '').replace(/（[^）]*）|\([^)]*\)/g, '').trim().charAt(0) || '食');
</script>

<template>
  <div class="cover" :class="{ 'has-photo': hasPhoto, avoid: entry.kind === 'avoid' }" :style="{ aspectRatio: ratio, '--hue': hue }">
    <img v-if="hasPhoto" :src="source" :alt="entry.name" loading="lazy" @error="failed = true" />
    <div v-else class="glyph" aria-hidden="true"><span>{{ glyph }}</span></div>
    <span v-if="showSerial" class="serial mono">FRP-{{ String(entry.id).padStart(4, '0') }}</span>
    <div v-if="entry.photos?.length" class="photo-count"><AppIcon name="eye" :size="12" /> {{ entry.photos.length }}</div>
  </div>
</template>

<style scoped>
.cover { position: relative; container-type: inline-size; width: 100%; overflow: hidden; background: var(--surface-2); }
.cover img { width: 100%; height: 100%; object-fit: cover; transition: transform var(--dur-slow) var(--ease-out); }
.glyph { position: absolute; inset: 0; overflow: hidden; background: oklch(var(--cover-l) var(--cover-c) var(--hue)); color: oklch(var(--cover-ink-l) 0.1 var(--hue)); }
.glyph::before { content: ''; position: absolute; width: 46%; aspect-ratio: 1; top: 18%; left: 14%; border: 1px solid currentColor; border-radius: 50%; opacity: .18; }
.glyph span { position: absolute; bottom: -.22em; right: -.06em; font-family: var(--font-serif); font-size: clamp(88px, 46cqw, 200px); line-height: 1.2; font-weight: 800; }
.avoid .glyph { color: var(--danger); background: repeating-linear-gradient(-45deg, var(--danger-soft) 0 12px, var(--surface-2) 12px 24px); }
.serial { position: absolute; left: 12px; top: 12px; font-size: 10px; letter-spacing: .08em; color: var(--ink); opacity: .55; }
.has-photo .serial { color: #fff; opacity: 1; text-shadow: 0 1px 4px #0009; }
.photo-count { position: absolute; right: 10px; bottom: 10px; display: inline-flex; align-items: center; gap: 3px; padding: 2px 8px; background: color-mix(in srgb, var(--ink) 60%, transparent); color: var(--ink-inverse); border-radius: var(--radius-xs); font-size: 11px; }
</style>
