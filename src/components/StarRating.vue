<script setup>
import { computed, ref } from 'vue';
import AppIcon from './AppIcon.vue';

const props = defineProps({
  value: { type: [Number, String], default: 0 },
  modelValue: { type: Number, default: undefined },
  interactive: Boolean,
  readOnly: { type: Boolean, default: true },
  size: { type: [Number, String], default: 16 },
  max: { type: Number, default: 5 },
  showValue: Boolean
});
const emit = defineEmits(['update:modelValue', 'update:value']);
const hover = ref(0);
const bump = ref(0);
const editable = computed(() => props.interactive || !props.readOnly);
const current = computed(() => Number(props.modelValue ?? props.value) || 0);
const display = computed(() => editable.value ? hover.value || current.value : current.value);
function set(n) {
  if (!editable.value) return;
  const value = n === current.value ? 0 : n;
  emit('update:modelValue', value);
  emit('update:value', value);
  bump.value = n;
  setTimeout(() => { bump.value = 0; }, 360);
}
</script>

<template>
  <span class="stars" :class="{ interactive: editable }" :role="editable ? 'group' : 'img'" :aria-label="`${current} 星`" @mouseleave="hover = 0">
    <component :is="editable ? 'button' : 'span'" v-for="n in max" :key="n" class="star" :class="{ bump: bump === n }" :type="editable ? 'button' : undefined" :aria-label="editable ? `${n} 星` : undefined" :aria-pressed="editable ? current === n : undefined" @mouseenter="editable && (hover = n)" @focus="editable && (hover = n)" @blur="hover = 0" @click="set(n)">
      <AppIcon name="star" :size="size" class="base" />
      <span class="fill" :style="{ width: `${Math.max(0, Math.min(1, display - (n - 1))) * 100}%` }"><AppIcon name="star" :size="size" /></span>
    </component>
    <span v-if="showValue" class="val mono">{{ current.toFixed(1) }}</span>
  </span>
</template>

<style scoped>
.stars { display: inline-flex; align-items: center; gap: 2px; line-height: 0; }
.star { position: relative; display: inline-block; color: var(--star-empty); background: none; border: 0; padding: 0; }
.star :deep(svg) { fill: currentColor; stroke: none; }
.fill { position: absolute; inset: 0 auto 0 0; overflow: hidden; color: var(--star); }
.interactive .star { cursor: pointer; padding: 4px; transition: transform var(--dur-fast) var(--ease-spring); }
.interactive .fill { inset: 4px auto 4px 4px; }
.interactive .star:hover { transform: scale(1.15); }
.star.bump { animation: pop .36s var(--ease-spring); }
.val { margin-left: 6px; font-size: var(--fs-sm); color: var(--ink-2); }
</style>
