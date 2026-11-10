import { ref } from 'vue';

// 轻量 toast：toast.success('...') / toast.error / toast.info
const list = ref([]);
let seq = 0;

function push(type, message, ms = 2600) {
  const id = ++seq;
  list.value.push({ id, type, message });
  setTimeout(() => {
    list.value = list.value.filter((t) => t.id !== id);
  }, ms);
}

export const toast = {
  success: (m) => push('success', m),
  error: (m, ms) => push('error', m, ms || 3600),
  info: (m) => push('info', m)
};

export function useToastState() {
  function remove(id) {
    list.value = list.value.filter((t) => t.id !== id);
  }
  return { list, remove };
}
