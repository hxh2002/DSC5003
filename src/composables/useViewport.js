import { onBeforeUnmount, onMounted, ref } from 'vue';

// 断点：宽屏 ≥ 900px
const MQ = window.matchMedia('(min-width: 900px)');
const wide = ref(MQ.matches);

function onChange(e) {
  wide.value = e.matches;
}

let bound = false;
export function useViewport() {
  onMounted(() => {
    if (!bound) {
      MQ.addEventListener('change', onChange);
      bound = true;
    }
  });
  onBeforeUnmount(() => {
    // 全局监听，不在此处解绑
  });
  return { wide };
}
