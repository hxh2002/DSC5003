<script setup>
import AppIcon from '@/components/AppIcon.vue';
</script>

<template>
  <div class="nf">
    <div class="container">
      <div class="card inner">
        <span class="code serif">404</span>
        <h1 class="serif title">这里没有记录</h1>
        <p class="muted">这条研究笔记可能被归档或从未存在。</p>
        <RouterLink to="/" class="btn btn-primary"><AppIcon name="home" :size="16" />回到首页</RouterLink>
      </div>
    </div>
  </div>
</template>

<style scoped>
.nf { min-height: 70dvh; display: grid; place-items: center; }
.inner { padding: 48px; text-align: center; display: flex; flex-direction: column; gap: 12px; align-items: center; max-width: 420px; }
.code { font-size: 72px; font-weight: 700; color: var(--accent); line-height: 1; }
.title { font-size: var(--fs-xl); }
</style>
