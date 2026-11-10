<script setup>
import AppIcon from '@/components/AppIcon.vue';

defineProps({ items: { type: Array, default: () => [] } });
const emit = defineEmits(['remove', 'clear']);
</script>

<template>
  <TransitionGroup v-if="items.length" tag="div" name="chip" class="active">
    <button v-for="item in items" :key="`${item.key}:${item.value ?? ''}`" type="button" class="chip chip-sm active-chip" @click="emit('remove', item)">
      {{ item.label }}<AppIcon name="x" :size="12" />
    </button>
    <button key="__clear" type="button" class="clear" @click="emit('clear')">清空</button>
  </TransitionGroup>
</template>

<style scoped>
.active { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.active-chip { height: 30px; background: var(--accent-wash); border-color: var(--accent-soft); color: var(--accent-ink); }
.active-chip:hover { border-color: var(--accent); }
.clear { height: 30px; padding: 0 8px; border: 0; background: none; font-size: var(--fs-xs); font-weight: 600; color: var(--ink-3); text-decoration: underline; text-underline-offset: 3px; }
.clear:hover { color: var(--ink); }
.chip-enter-active, .chip-leave-active { transition: opacity var(--dur) var(--ease-out), transform var(--dur) var(--ease-spring); }
.chip-enter-from, .chip-leave-to { opacity: 0; transform: scale(.8); }
</style>
