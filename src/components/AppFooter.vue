<script setup>
import BrandLogo from './BrandLogo.vue';
</script>

<template>
  <footer class="footer">
    <div class="container foot-inner">
      <div class="foot-brand">
        <BrandLogo :height="22" />
        <span class="muted">香港城市大学（东莞）周边美食研究计划</span>
      </div>
      <div class="foot-meta muted">
        <span>© {{ new Date().getFullYear() }} 美食研究计划</span>
        <span class="dot" aria-hidden="true" />
        <span>仅供研究交流使用</span>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  margin-top: auto;
  padding: clamp(24px, 4vw, 40px) 0;
  border-top: 1px solid var(--line);
  background: var(--bg-elev);
}
.foot-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.foot-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: var(--fs-sm);
}
.foot-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: var(--fs-xs);
}
.dot {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: var(--line-strong);
}
</style>
