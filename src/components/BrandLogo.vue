<script setup>
import { computed } from 'vue';
import { useTheme } from '@/composables/useTheme.js';

defineProps({ height: { type: [Number, String], default: 30 } });
const { theme } = useTheme();
const src = computed(() => `${import.meta.env.BASE_URL}brand/cityu-logo${theme.value === 'dark' ? '-white' : ''}.png`);
</script>

<template>
  <img class="brand-logo" :src="src" :height="height" :style="{ height: `${height}px` }" alt="香港城市大学（东莞）" draggable="false" />
</template>

<style scoped>
.brand-logo { display: block; width: auto; max-width: 100%; object-fit: contain; flex-shrink: 0; }
</style>
