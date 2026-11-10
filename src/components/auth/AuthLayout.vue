<script setup>
import BrandLogo from '@/components/BrandLogo.vue';
import ThemeToggle from '@/components/ThemeToggle.vue';

defineProps({
  eyebrow: String,
  title: String
});
</script>

<template>
  <div class="auth-page">
    <div class="auth-bg" aria-hidden="true" />
    <div class="auth-shell">
      <header class="auth-head">
        <RouterLink to="/" class="brand-link">
          <BrandLogo :height="26" />
        </RouterLink>
        <ThemeToggle />
      </header>

      <main class="auth-card card">
        <div v-if="eyebrow" class="eyebrow">{{ eyebrow }}</div>
        <h1 v-if="title" class="title serif">{{ title }}</h1>
        <slot name="badge" />
        <slot />
        <div v-if="$slots.footer" class="foot">
          <slot name="footer" />
        </div>
      </main>

      <p class="muted hint">
        香港城市大学（东莞）周边美食研究计划 · 仅供研究交流
      </p>
    </div>
  </div>
</template>

<style scoped>
.auth-page {
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: 24px 16px;
  position: relative;
}
.auth-bg {
  position: fixed;
  inset: 0;
  background:
    radial-gradient(circle at 20% 10%, color-mix(in srgb, var(--accent) 10%, transparent), transparent 50%),
    radial-gradient(circle at 80% 90%, color-mix(in srgb, var(--olive) 8%, transparent), transparent 50%);
  pointer-events: none;
}
.auth-shell {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 440px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}
.auth-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}
.brand-link { display: inline-flex; }
.auth-card {
  width: 100%;
  padding: clamp(24px, 5vw, 36px);
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.title {
  font-size: var(--fs-xl);
  margin-top: -4px;
}
.foot {
  margin-top: 4px;
  text-align: center;
  font-size: var(--fs-sm);
  color: var(--ink-2);
}
.hint {
  font-size: var(--fs-xs);
  text-align: center;
}
</style>
