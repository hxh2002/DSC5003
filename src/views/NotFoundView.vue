<script setup>
import EmptyState from '@/components/EmptyState.vue';
</script>
<template>
  <div class="container nf"><EmptyState icon="compass" title="这一页还没被研究过"><RouterLink to="/" class="btn btn-primary">回到首页</RouterLink></EmptyState></div>
</template>
<style scoped>
.nf { padding-block:64px; }
.nf :deep(.ico) { width:64px; height:64px; border:1px dashed var(--line-strong); background:none; }
.nf :deep(h3) { font-size:var(--fs-md); }
</style>
