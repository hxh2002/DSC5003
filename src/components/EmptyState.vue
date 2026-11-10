<script setup>
import AppIcon from './AppIcon.vue';

defineProps({
  icon: { type: String, default: 'bowl' },
  title: String,
  text: String
});
</script>

<template>
  <div class="empty">
    <span class="empty-icon"><AppIcon :name="icon" :size="28" /></span>
    <h4 v-if="title">{{ title }}</h4>
    <p v-if="text" class="muted">{{ text }}</p>
    <div v-if="$slots.default" class="empty-actions"><slot /></div>
  </div>
</template>

<style scoped>
.empty { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 48px 16px; text-align: center; }
.empty-icon { display: grid; place-items: center; width: 64px; height: 64px; border: 1px dashed var(--line-strong); border-radius: 50%; color: var(--ink-3); margin-bottom: 4px; }
.empty h4 { font-size: var(--fs-md); }
.empty-actions { margin-top: 8px; }
</style>
