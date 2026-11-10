<script setup>
import AppIcon from './AppIcon.vue';
import { useToastState } from '@/composables/useToast.js';

const { list, remove } = useToastState();
</script>

<template>
  <Teleport to="body">
    <div class="toast-host" aria-live="polite">
      <TransitionGroup name="toast">
        <div v-for="t in list" :key="t.id" class="toast" :class="t.type">
          <AppIcon :name="t.type === 'success' ? 'check' : t.type === 'error' ? 'warning' : 'info'" :size="16" />
          <span>{{ t.message }}</span>
          <button class="close" aria-label="关闭" @click="remove(t.id)"><AppIcon name="x" :size="14" /></button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-host {
  position: fixed;
  z-index: 200;
  left: 50%;
  bottom: calc(var(--tabbar-h) + 24px + var(--safe-bottom));
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  pointer-events: none;
}
.toast {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background: var(--ink);
  color: var(--ink-inverse);
  border-radius: var(--radius-pill);
  font-size: var(--fs-sm);
  box-shadow: var(--shadow-3);
  pointer-events: auto;
  max-width: 90vw;
}
.toast.success { background: var(--ok); color: #fff; }
.toast.error { background: var(--danger); color: #fff; }
.close {
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  border: 0;
  border-radius: 50%;
  background: color-mix(in srgb, currentColor 20%, transparent);
  color: inherit;
}
.toast-enter-active, .toast-leave-active { transition: all 280ms var(--ease-out); }
.toast-enter-from { opacity: 0; transform: translateY(12px) scale(0.95); }
.toast-leave-to { opacity: 0; transform: scale(0.95); }
@media (min-width: 900px) {
  .toast-host { bottom: 24px; }
}
</style>
