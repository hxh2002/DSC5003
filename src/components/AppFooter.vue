<script setup>
import BrandLogo from './BrandLogo.vue';
</script>

<template>
  <footer class="footer">
    <div class="container footer-inner">
      <div class="row" style="--gap: 14px">
        <BrandLogo :height="26" />
        <span class="serif footer-title">周边美食研究计划</span>
      </div>
      <p class="muted footer-note">群友口味推荐，未收取商家任何费用。踩雷了记得来避雷。</p>
    </div>
  </footer>
</template>

<style scoped>
.footer { margin-top: var(--space-8); border-top: 1px solid var(--line); padding: 28px 0 36px; }
.footer-inner { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px 24px; }
.footer-title { font-weight: 700; }
.footer-note { font-size: var(--fs-xs); }
</style>
