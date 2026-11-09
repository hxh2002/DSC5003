<script>
// 模态栈（所有实例共享）：只有最上层响应 Esc；全部关闭后才恢复页面滚动
const stack = [];
</script>

<script setup>
import { onBeforeUnmount, watch } from 'vue';
import AppIcon from './AppIcon.vue';

// 宽屏居中对话框；竖屏 / 窄屏为底部抽屉
const props = defineProps({
  open: Boolean,
  title: String,
  width: { type: String, default: '520px' }
});
const emit = defineEmits(['close']);

const token = Symbol('modal');

function onKey(e) {
  if (e.key === 'Escape' && stack[stack.length - 1] === token) emit('close');
}
function setOpen(open) {
  const index = stack.indexOf(token);
  if (open && index === -1) stack.push(token);
  if (!open && index !== -1) stack.splice(index, 1);
  document.documentElement.style.overflow = stack.length ? 'hidden' : '';
  if (open) window.addEventListener('keydown', onKey);
  else window.removeEventListener('keydown', onKey);
}
watch(() => props.open, setOpen, { immediate: true });
onBeforeUnmount(() => setOpen(false));
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open" class="modal-root" @click.self="emit('close')">
        <section class="modal" role="dialog" aria-modal="true" :aria-label="title" :style="{ '--w': width }">
          <span class="grabber" aria-hidden="true" />
          <header v-if="title || $slots.header" class="modal-head">
            <slot name="header"><h3>{{ title }}</h3></slot>
            <button class="btn btn-ghost btn-icon btn-sm" aria-label="关闭" @click="emit('close')"><AppIcon name="x" :size="18" /></button>
          </header>
          <div class="modal-body"><slot /></div>
          <footer v-if="$slots.footer" class="modal-foot"><slot name="footer" /></footer>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-root {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: grid;
  place-items: center;
  padding: 24px;
  background: var(--overlay);
  backdrop-filter: blur(3px);
}
.modal {
  width: min(var(--w), 100%);
  max-height: min(86dvh, 900px);
  display: flex;
  flex-direction: column;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-3);
  overflow: hidden;
}
.grabber {
  display: none;
}
.modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 20px 20px 4px 24px;
}
.modal-head h3 {
  font-size: var(--fs-lg);
}
.modal-body {
  padding: 16px 24px 24px;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.modal-foot {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 14px 24px calc(18px + var(--safe-bottom));
  border-top: 1px solid var(--line);
  background: var(--bg-elev);
}
.modal-enter-active,
.modal-leave-active {
  transition: opacity 240ms var(--ease-out);
}
.modal-enter-active .modal,
.modal-leave-active .modal {
  transition: transform 320ms var(--ease-out), opacity 240ms var(--ease-out);
}
.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
.modal-enter-from .modal,
.modal-leave-to .modal {
  transform: translateY(16px) scale(0.98);
  opacity: 0;
}

@media (max-width: 640px) {
  .modal-root {
    place-items: end stretch;
    padding: 0;
  }
  .modal {
    width: 100%;
    max-height: 92dvh;
    border-radius: var(--radius-xl) var(--radius-xl) 0 0;
    border-bottom: 0;
  }
  .grabber {
    display: block;
    width: 40px;
    height: 4px;
    margin: 10px auto 0;
    border-radius: 4px;
    background: var(--line-strong);
  }
  .modal-head {
    padding-top: 10px;
  }
  .modal-body {
    padding-bottom: calc(24px + var(--safe-bottom));
  }
  .modal-enter-from .modal,
  .modal-leave-to .modal {
    transform: translateY(100%);
    opacity: 1;
  }
}
</style>
