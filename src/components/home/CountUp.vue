<script setup>
import { onMounted, ref, watch } from 'vue';

const props = defineProps({ value: { type: [Number, String], default: 0 } });
const display = ref(0);

function animate() {
  const target = Number(props.value) || 0;
  const start = display.value;
  const diff = target - start;
  if (!diff) return;
  const dur = 800;
  const t0 = performance.now();
  function tick(now) {
    const p = Math.min(1, (now - t0) / dur);
    const eased = 1 - Math.pow(1 - p, 3);
    display.value = Math.round(start + diff * eased);
    if (p < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

onMounted(animate);
watch(() => props.value, animate);
</script>

<template>
  <span class="num">{{ display }}</span>
</template>
