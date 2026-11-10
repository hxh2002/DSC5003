<script setup>
import AppIcon from './AppIcon.vue';
import { useToastState } from '@/composables/useToast.js';

const { list, remove } = useToastState();
const icons = { success: 'check', error: 'warning', info: 'sparkle' };
</script>

<template>
  <Teleport to="body">
    <div class="toast-host" aria-live="polite">
      <TransitionGroup name="toast">
        <button v-for="t in list" :key="t.id" type="button" class="toast" :class="t.type" @click="remove(t.id)">
          <AppIcon :name="icons[t.type]" :size="16" /><span>{{ t.message }}</span>
        </button>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-host { position: fixed; z-index: 200; left: 50%; top: calc(12px + env(safe-area-inset-top,0px)); transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; gap: 8px; width: max-content; max-width: calc(100vw - 32px); pointer-events: none; }
.toast { display: inline-flex; align-items: center; gap: 8px; padding: 10px 16px; border: 0; background: var(--ink); color: var(--ink-inverse); border-radius: var(--radius-pill); font-size: var(--fs-sm); box-shadow: var(--shadow-3); pointer-events: auto; }
.toast.success :deep(svg) { color: #8fcb9b; }
.toast.error { background: var(--danger); color: #fff; }
[data-theme=dark] .toast.success :deep(svg) { color: var(--ok); }
.toast-enter-active, .toast-leave-active { transition: all .32s var(--ease-spring); }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateY(-12px) scale(.9); }
</style>
