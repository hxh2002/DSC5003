<script setup>
import BrandLogo from './BrandLogo.vue';
</script>

<template>
  <footer class="footer">
    <div class="container foot-inner">
      <div class="foot-brand">
        <BrandLogo :height="26" />
        <span class="serif">周边美食研究计划</span>
      </div>
      <p class="foot-meta muted">群友口味推荐，未收取商家任何费用。踩雷了记得来避雷。</p>
    </div>
  </footer>
</template>

<style scoped>
.footer { margin-top: var(--space-8); padding: 28px 0 36px; border-top: 1px solid var(--line); }
.foot-inner { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px 24px; }
.foot-brand { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; font-size: var(--fs-sm); font-weight: 700; }
.foot-meta { font-size: var(--fs-xs); line-height: 1.8; }
</style>
