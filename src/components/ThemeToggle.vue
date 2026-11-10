<script setup>
import AppIcon from './AppIcon.vue';
import { useTheme } from '@/composables/useTheme.js';

const { theme, toggle } = useTheme();
</script>

<template>
  <button class="btn btn-ghost btn-icon theme-toggle" type="button" :aria-label="theme === 'dark' ? '切换到日间' : '切换到夜间'" @click="toggle">
    <Transition name="spin" mode="out-in">
      <AppIcon :key="theme" :name="theme === 'dark' ? 'moon' : 'sun'" />
    </Transition>
  </button>
</template>

<style scoped>
.spin-enter-active, .spin-leave-active { transition: transform .28s var(--ease-spring), opacity .18s; }
.spin-enter-from { opacity: 0; transform: rotate(-90deg) scale(.5); }
.spin-leave-to { opacity: 0; transform: rotate(90deg) scale(.5); }
</style>
