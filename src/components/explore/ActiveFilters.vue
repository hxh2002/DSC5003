<script setup>
import AppIcon from '@/components/AppIcon.vue';

defineProps({ items: { type: Array, default: () => [] } });
const emit = defineEmits(['remove', 'clear']);
</script>

<template>
  <TransitionGroup v-if="items.length" name="fade" tag="div" class="active-filters">
    <span v-for="it in items" :key="it.key + (it.value ?? '')" class="chip chip-sm">
      {{ it.label }}
      <button class="rm" aria-label="移除" @click="emit('remove', it)"><AppIcon name="x" :size="12" /></button>
    </span>
    <button class="chip chip-sm clear" @click="emit('clear')">清空全部</button>
  </TransitionGroup>
</template>

<style scoped>
.active-filters { display: flex; flex-wrap: wrap; gap: 6px; }
.rm { display: inline-grid; place-items: center; margin-left: 4px; padding: 0; border: 0; background: none; color: inherit; opacity: 0.7; }
.rm:hover { opacity: 1; }
.clear { border-style: dashed; }
</style>
