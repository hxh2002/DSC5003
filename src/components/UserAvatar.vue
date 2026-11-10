<script setup>
import { computed, ref, watch } from 'vue';

const props = defineProps({
  src: String,
  name: { type: String, default: '' },
  size: { type: [Number, String], default: 36 }
});
const glyph = computed(() => (props.name || '研').trim().slice(0, 1).toUpperCase());
const hue = computed(() => [...(props.name || '')].reduce((value, char) => (value * 31 + char.charCodeAt(0)) % 360, 17));
const failed = ref(false);
watch(() => props.src, () => { failed.value = false; });
const style = computed(() => ({
  width: typeof props.size === 'number' ? `${props.size}px` : props.size,
  height: typeof props.size === 'number' ? `${props.size}px` : props.size,
  fontSize: typeof props.size === 'number' ? `${props.size * 0.42}px` : undefined,
  '--h': hue.value
}));
</script>

<template>
  <span class="avatar" :style="style">
    <img v-if="src && !failed" :src="src" :alt="name" loading="lazy" @error="failed = true" />
    <span v-else>{{ glyph }}</span>
  </span>
</template>

<style scoped>
.avatar { display: inline-grid; place-items: center; border-radius: 50%; overflow: hidden; flex-shrink: 0; background: oklch(var(--cover-l) .06 var(--h)); color: oklch(var(--cover-ink-l) .1 var(--h)); font-family: var(--font-serif); font-weight: 700; box-shadow: 0 0 0 1px var(--line) inset; }
.avatar img { width: 100%; height: 100%; object-fit: cover; }
</style>
