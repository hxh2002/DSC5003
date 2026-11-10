<script setup>
import AppIcon from './AppIcon.vue';
import { useTheme } from '@/composables/useTheme.js';

const { theme, toggle } = useTheme();
</script>

<template>
  <button
    class="theme-toggle"
    type="button"
    :aria-label="theme === 'dark' ? '切换到日间' : '切换到夜间'"
    @click="toggle"
  >
    <AppIcon :name="theme === 'dark' ? 'sun' : 'moon'" :size="18" />
  </button>
</template>

<style scoped>
.theme-toggle {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--ink-2);
  transition: background-color var(--dur-fast), color var(--dur-fast), transform var(--dur-fast) var(--ease-spring);
}
.theme-toggle:hover {
  background: var(--surface-2);
  color: var(--ink);
}
.theme-toggle:active {
  transform: rotate(20deg) scale(0.92);
}
</style>
