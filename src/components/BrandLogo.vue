<script setup>
defineProps({ height: { type: [Number, String], default: 28 } });
</script>

<template>
  <svg :height="height" viewBox="0 0 120 32" fill="none" aria-hidden="true">
    <rect width="32" height="32" rx="8" fill="#c2410c" />
    <text x="16" y="23" font-family="Georgia, 'Songti SC', serif" font-size="20" font-weight="700" text-anchor="middle" fill="#fbf7ef">食</text>
    <text x="44" y="22" font-family="Georgia, 'Songti SC', serif" font-size="16" font-weight="700" fill="currentColor">城大莞</text>
  </svg>
</template>
