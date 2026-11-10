<script setup>
import { computed } from 'vue';
import { firstChar, avatarColor } from '@/lib/image.js';

const props = defineProps({
  src: String,
  name: { type: String, default: '' },
  size: { type: [Number, String], default: 40 }
});

const style = computed(() => ({
  width: typeof props.size === 'number' ? `${props.size}px` : props.size,
  height: typeof props.size === 'number' ? `${props.size}px` : props.size,
  fontSize: typeof props.size === 'number' ? `${Math.round(Number(props.size) * 0.42)}px` : undefined
}));
</script>

<template>
  <span class="avatar" :style="style">
    <img v-if="src" :src="src" :alt="name" loading="lazy" @error="$event.target.style.display = 'none'" />
    <span v-else class="glyph" :style="{ background: avatarColor(name) }">{{ firstChar(name) }}</span>
  </span>
</template>

<style scoped>
.avatar {
  display: inline-grid;
  place-items: center;
  border-radius: 50%;
  overflow: hidden;
  background: var(--surface-2);
  flex-shrink: 0;
}
.avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.glyph {
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
  font-family: var(--font-serif);
  font-weight: 700;
  color: var(--ink-inverse);
}
</style>
