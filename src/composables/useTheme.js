import { ref } from 'vue';

const KEY = 'frp-theme';
// 存储被禁用（Safari 隐私设置等）时 localStorage 访问会抛错
const stored = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const theme = ref(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

function apply(next) {
  theme.value = next;
  document.documentElement.dataset.theme = next;
  document.querySelector('meta[name="theme-color"]:not([media])')?.remove();
  const meta = document.createElement('meta');
  meta.name = 'theme-color';
  meta.content = next === 'dark' ? '#1C1A17' : '#F5F1E8';
  document.head.appendChild(meta);
}

// 切换主题：支持 View Transitions 时从点击位置圆形揭幕
async function toggle(event) {
  const next = theme.value === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem(KEY, next); } catch { /* ignore */ }
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reduce) {
    apply(next);
    return;
  }
  const x = event?.clientX ?? window.innerWidth - 40;
  const y = event?.clientY ?? 32;
  const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const transition = document.startViewTransition(() => apply(next));
  try {
    await transition.ready;
  } catch {
    return; // 过渡被跳过（如页面隐藏）时 ready 会 reject，主题已由回调应用
  }
  document.documentElement.animate(
    { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
    { duration: 520, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' }
  );
}

if (!stored()) {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (!stored()) apply(e.matches ? 'dark' : 'light');
  });
}

export function useTheme() {
  return { theme, toggle };
}
