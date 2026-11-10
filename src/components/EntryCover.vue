<script setup>
import { computed, ref, watch } from 'vue';

const props = defineProps({
  entry: { type: Object, required: true },
  ratio: { type: String, default: '4 / 3' },
  showSerial: { type: Boolean, default: true }
});
const source = computed(() => props.entry.cover_url || props.entry.photos?.[0] || '');
const failed = ref(false);
watch(source, () => { failed.value = false; });
const hasPhoto = computed(() => source.value && !failed.value);
const glyph = computed(() => (props.entry.name || '').replace(/[（(].*?[）)]/g, '').trim().slice(0, 1) || '食');
const coverStyle = computed(() => {
  const hue = Number.isFinite(Number(props.entry.category_hue)) ? Number(props.entry.category_hue) : 24;
  return {
    '--cover-h': hue,
    background: `oklch(var(--cover-l) var(--cover-c) ${hue})`,
    color: `oklch(var(--cover-ink-l) 0.09 ${hue})`,
    aspectRatio: props.ratio
  };
});
</script>

<template>
  <div class="cover" :class="{ 'has-img': hasPhoto, avoid: entry.kind === 'avoid' }" :style="coverStyle">
    <img v-if="hasPhoto" :src="source" :alt="entry.name" loading="lazy" @error="failed = true" />
    <template v-else>
      <span class="glyph serif">{{ glyph }}</span>
      <span class="rings" aria-hidden="true" />
    </template>
    <span v-if="showSerial" class="serial mono">No.{{ String(entry.id ?? 0).padStart(3, '0') }}</span>
    <slot />
  </div>
</template>

<style scoped>
.cover { position: relative; container-type: inline-size; isolation: isolate; width: 100%; overflow: hidden; border-radius: inherit; }
.cover img { width: 100%; height: 100%; object-fit: cover; transition: transform .6s var(--ease-out); }
.glyph { position: absolute; bottom: -.22em; right: -.06em; opacity: .9; letter-spacing: -.05em; font-size: clamp(88px, 46cqw, 200px); line-height: 1; font-weight: 800; transition: transform .6s var(--ease-out); }
.rings { position: absolute; width: 46%; aspect-ratio: 1; top: 18%; left: 14%; border: 1px solid; border-radius: 50%; opacity: .18; box-shadow: 0 0 0 14px transparent, 0 0 0 15px color-mix(in srgb, currentColor 14%, transparent); z-index: -1; }
.serial { position: absolute; left: 12px; top: 10px; font-size: 11px; letter-spacing: .08em; opacity: .75; }
.has-img .serial { color: #fff; text-shadow: 0 1px 4px #0008; }
.avoid:not(.has-img) { background: repeating-linear-gradient(-45deg, var(--danger-soft) 0 12px, color-mix(in srgb, var(--danger-soft) 70%, var(--surface)) 12px 24px) !important; color: var(--danger) !important; }
</style>
