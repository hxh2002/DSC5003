<script setup>
import AppIcon from '@/components/AppIcon.vue';
import BrandLogo from '@/components/BrandLogo.vue';
import ThemeToggle from '@/components/ThemeToggle.vue';
import AuthArt from './AuthArt.vue';

defineProps({
  eyebrow: String,
  title: String
});
</script>

<template>
  <div class="auth">
    <aside class="art-side">
      <AuthArt />
    </aside>
    <section class="form-side">
      <header class="bar">
        <RouterLink to="/" class="btn btn-ghost btn-sm back">
          <AppIcon name="arrowLeft" :size="16" />
          首页
        </RouterLink>
        <ThemeToggle />
      </header>

      <div class="compact">
        <BrandLogo :height="26" />
        <span class="compact-divider" aria-hidden="true" />
        <span class="serif compact-title">美食研究计划</span>
      </div>

      <main class="form-wrap">
        <div v-if="eyebrow || title || $slots.badge" class="heading rise">
          <span v-if="eyebrow" class="eyebrow">{{ eyebrow }}</span>
          <h1 v-if="title">{{ title }}</h1>
          <slot name="badge" />
        </div>
        <slot />
      </main>

      <footer v-if="$slots.footer" class="foot">
        <slot name="footer" />
      </footer>
    </section>
  </div>
</template>

<style scoped>
.auth {
  display: grid;
  grid-template-columns: 1fr;
  min-height: 100dvh;
}
.art-side { display: none; }
.form-side {
  min-width: 0;
  padding: calc(12px + env(safe-area-inset-top, 0px)) clamp(16px, 5vw, 48px) calc(24px + var(--safe-bottom));
  display: flex;
  flex-direction: column;
  position: relative;
}
.bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  min-height: 44px;
}
.back {
  height: 40px;
  color: var(--ink-2);
  margin-left: -8px;
}
.compact {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 20px 0 8px;
}
.compact-divider {
  background: var(--line-strong);
  width: 1px;
  height: 20px;
}
.compact-title {
  font-size: var(--fs-md);
  font-weight: 700;
}
.form-wrap {
  display: flex;
  flex-direction: column;
  flex: 1;
  justify-content: center;
  gap: 24px;
  width: 100%;
  max-width: 420px;
  margin: 0 auto;
  padding: 24px 0;
}
.heading {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}
.heading h1 {
  font-size: var(--fs-2xl);
  line-height: 1.1;
}
.foot {
  text-align: center;
  width: 100%;
  max-width: 420px;
  font-size: var(--fs-sm);
  color: var(--ink-3);
  margin: 0 auto;
  padding-top: 12px;
}
@media (min-width: 900px) {
  .auth { grid-template-columns: minmax(0, 1.1fr) minmax(420px, 1fr); }
  .art-side {
    display: block;
    height: 100dvh;
    position: sticky;
    top: 0;
  }
  .compact { display: none; }
  .form-side { padding-top: 20px; }
}
@media (max-height: 520px) {
  .form-wrap { justify-content: flex-start; }
}
@media (prefers-reduced-motion: reduce) {
  .heading { animation: none; }
}
</style>
