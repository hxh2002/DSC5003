import { ref } from 'vue';

// 全局确认框：await confirm({ title, message, confirmText, danger, input: { placeholder } })
// 返回 false（取消），true（确认），或 input 模式下返回输入的字符串
const state = ref(null);

export function confirm(options) {
  return new Promise((resolve) => {
    // 新确认框顶替旧的时，旧的按取消处理，避免调用方永远挂起
    state.value?.resolve(false);
    state.value ={ confirmText: '确定', cancelText: '取消', ...options, resolve };
  });
}

export function useConfirmState() {
  function close(result) {
    state.value?.resolve(result);
    state.value = null;
  }
  return { state, close };
}
