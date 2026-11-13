import { createRouter, createWebHistory } from 'vue-router';
import { useAuth } from '@/composables/useAuth.js';
import { safeRedirect } from '@/components/auth/redirect.js';
import { authLinkError } from '@/lib/supabase.js';

const routes = [
  { path: '/', name: 'home', component: () => import('@/views/HomeView.vue') },
  { path: '/explore', name: 'explore', component: () => import('@/views/ExploreView.vue'), props: { kind: 'recommend' } },
  { path: '/avoid', name: 'avoid', component: () => import('@/views/ExploreView.vue'), props: { kind: 'avoid' } },
  { path: '/entry/:id(\\d+)', name: 'entry', component: () => import('@/views/EntryView.vue'), props: (r) => ({ id: Number(r.params.id) }) },
  { path: '/pick', name: 'pick', component: () => import('@/views/PickView.vue') },
  { path: '/submit', name: 'submit', component: () => import('@/views/SubmitView.vue'), meta: { auth: true } },
  { path: '/entry/:id(\\d+)/edit', name: 'edit', component: () => import('@/views/SubmitView.vue'), props: (r) => ({ id: Number(r.params.id) }), meta: { auth: true } },
  { path: '/login', name: 'login', component: () => import('@/views/LoginView.vue'), meta: { guest: true, bare: true } },
  { path: '/register', name: 'register', component: () => import('@/views/RegisterView.vue'), meta: { guest: true, bare: true } },
  { path: '/forgot', name: 'forgot', component: () => import('@/views/ForgotView.vue'), meta: { bare: true } },
  { path: '/auth/confirm', name: 'auth-confirm', component: () => import('@/views/AuthConfirmView.vue'), meta: { bare: true } },
  { path: '/reset-password', name: 'reset', component: () => import('@/views/ResetPasswordView.vue'), meta: { bare: true } },
  { path: '/me', name: 'me', component: () => import('@/views/MeView.vue'), meta: { auth: true } },
  { path: '/settings', name: 'settings', component: () => import('@/views/SettingsView.vue'), meta: { auth: true } },
  { path: '/u/:id', name: 'user', component: () => import('@/views/UserView.vue'), props: true },
  { path: '/admin/:tab(review|entries|comments|users|taxonomy)?', name: 'admin', component: () => import('@/views/AdminView.vue'), props: true, meta: { auth: true, admin: true, key: 'admin' } },
  { path: '/:pathMatch(.*)*', name: 'notfound', component: () => import('@/views/NotFoundView.vue') }
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, saved) {
    if (saved) return saved;
    if (to.path === from.path) return false;
    return { top: 0 };
  }
});

router.beforeEach(async (to, from) => {
  const auth = useAuth();
  await auth.init();
  // 兼容仍返回站点根路径的旧邮件；失败状态只处理首次页面进入。
  if (!from.matched.length && authLinkError && !['auth-confirm', 'reset'].includes(to.name)) {
    return { name: 'auth-confirm', replace: true };
  }
  if (auth.recovering.value && to.name !== 'reset') {
    return { name: 'reset', replace: true };
  }
  if (to.meta.auth && !auth.isLoggedIn.value) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }
  if (to.meta.admin && !auth.isAdmin.value) {
    // account 可能仍在加载
    if (!auth.account.value) await auth.refresh();
    if (!auth.isAdmin.value) return { name: 'home' };
  }
  if (to.meta.guest && auth.isLoggedIn.value) {
    const target = safeRedirect(to.query.redirect);
    return /^\/(login|register)\b/.test(target) ? { name: 'home' } : target;
  }
  return true;
});

// 重新部署后旧的懒加载分块会 404：整页跳转到目标地址以拉取新版本（每个地址只尝试一次）
router.onError((error, to) => {
  if (!/dynamically imported module|Importing a module script failed|Failed to load module script/i.test(error?.message || '')) return;
  const key = `frp-chunk-reload:${to.fullPath}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
  } catch {
    return;
  }
  window.location.assign(to.fullPath);
});

export default router;
