<script setup>
import { computed } from 'vue';

const props = defineProps({
  value: { type: [Number, String], default: 0 },
  size: { type: [Number, String], default: 16 },
  max: { type: Number, default: 5 },
  readOnly: { type: Boolean, default: true },
  showValue: Boolean
});

const emit = defineEmits(['update:value']);

const stars = computed(() => Array.from({ length: props.max }, (_, i) => i + 1));
const v = computed(() => Number(props.value) || 0);

function set(n) {
  if (props.readOnly) return;
  emit('update:value', n);
}
</script>

<template>
  <span class="rating" :class="{ interactive: !readOnly }">
    <button
      v-for="n in stars"
      :key="n"
      type="button"
      class="star"
      :class="{ on: n <= Math.round(v), half: n - 0.5 <= v && n > v }"
      :disabled="readOnly"
      :aria-label="`${n} 星`"
      :style="{ width: typeof size === 'number' ? size + 'px' : size, height: typeof size === 'number' ? size + 'px' : size }"
      @click="set(n)"
    >
      <svg viewBox="0 0 24 24" :width="size" :height="size">
        <defs>
          <linearGradient :id="`half-${n}`">
            <stop offset="50%" stop-color="var(--star)" />
            <stop offset="50%" stop-color="var(--star-empty)" />
          </linearGradient>
        </defs>
        <path
          d="M12 3.5 14.9 9l6 .9-4.3 4.2 1 6-5.6-3-5.6 3 1-6L3.1 9.9l6-.9L12 3.5Z"
          :fill="n <= Math.round(v) ? 'var(--star)' : n - 0.5 <= v ? `url(#half-${n})` : 'var(--star-empty)'"
          stroke="none"
        />
      </svg>
    </button>
    <span v-if="showValue" class="val mono">{{ v.toFixed(1) }}</span>
  </span>
</template>

<style scoped>
.rating {
  display: inline-flex;
  align-items: center;
  gap: 1px;
}
.star {
  display: inline-grid;
  place-items: center;
  padding: 0;
  border: 0;
  background: none;
  cursor: default;
}
.interactive .star {
  cursor: pointer;
  transition: transform var(--dur-fast) var(--ease-spring);
}
.interactive .star:hover {
  transform: scale(1.2);
}
.val {
  margin-left: 6px;
  font-size: var(--fs-sm);
  color: var(--ink-2);
}
</style>
