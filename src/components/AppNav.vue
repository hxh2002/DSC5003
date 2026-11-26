<script setup>
import { computed, onBeforeUnmount, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AppIcon from './AppIcon.vue';
import BrandLogo from './BrandLogo.vue';
import ThemeToggle from './ThemeToggle.vue';
import UserAvatar from './UserAvatar.vue';
import { useAuth } from '@/composables/useAuth.js';

const route = useRoute();
const router = useRouter();
const { account, isLoggedIn, isAdmin, logout } = useAuth();
const menuOpen = ref(false);
const accountMenu = ref(null);

const links = computed(() => [
  { to: '/', label: '首页', icon: 'home', match: (p) => p === '/' },
  { to: '/explore', label: '探索', icon: 'compass', match: (p) => p.startsWith('/explore') || p.startsWith('/entry') },
  { to: '/avoid', label: '避雷', icon: 'warning', match: (p) => p.startsWith('/avoid') },
  { to: '/pick', label: '今天吃什么', short: '抽签', icon: 'dice', match: (p) => p.startsWith('/pick') }
]);

const tabs = computed(() => [
  links.value[0],
  links.value[1],
  { to: '/submit', label: '写推荐', icon: 'pen', primary: true, match: (p) => p.startsWith('/submit') },
  links.value[3],
  { to: isLoggedIn.value ? '/me' : '/login', label: '我的', icon: 'user', match: (p) => p.startsWith('/me') || p.startsWith('/login') || p.startsWith('/register') || p.startsWith('/admin') || p.startsWith('/settings') }
]);

function onDocumentClick(event) {
  if (menuOpen.value && !accountMenu.value?.contains(event.target)) menuOpen.value = false;
}
document.addEventListener('click', onDocumentClick);
onBeforeUnmount(() => document.removeEventListener('click', onDocumentClick));

async function doLogout() {
  menuOpen.value = false;
  await logout();
  router.push('/');
}
</script>

<template>
  <!-- 顶部栏（横屏完整导航 / 竖屏精简） -->
  <header class="topbar">
    <div class="container topbar-inner">
      <RouterLink to="/" class="brand" aria-label="首页">
        <BrandLogo :height="28" class="brand-logo" />
        <span class="brand-divider" aria-hidden="true" />
        <span class="brand-title serif">美食研究计划</span>
      </RouterLink>

      <nav class="links" aria-label="主导航">
        <RouterLink v-for="l in links" :key="l.to" :to="l.to" class="link" :class="{ active: l.match(route.path) }">{{ l.label }}</RouterLink>
      </nav>

      <div class="actions">
        <RouterLink to="/explore?focus=1" class="btn btn-ghost btn-icon only-narrow" aria-label="搜索"><AppIcon name="search" /></RouterLink>
        <ThemeToggle />
        <RouterLink to="/submit" class="btn btn-primary only-wide"><AppIcon name="pen" :size="16" />写推荐信</RouterLink>
        <template v-if="isLoggedIn">
          <div ref="accountMenu" class="me only-wide">
            <button class="me-btn" :aria-expanded="menuOpen" aria-controls="account-menu" aria-label="账号菜单" @click="menuOpen = !menuOpen">
              <UserAvatar :src="account?.avatar_url" :name="account?.display_name" :size="34" />
            </button>
            <Transition name="menu">
              <div v-if="menuOpen" id="account-menu" class="menu card" @click="menuOpen = false">
                <div class="menu-head">
                  <strong>{{ account?.display_name }}</strong>
                  <span class="muted">{{ account?.email }}</span>
                </div>
                <RouterLink to="/me" class="menu-item"><AppIcon name="user" :size="16" />我的研究档案</RouterLink>
                <RouterLink to="/settings" class="menu-item"><AppIcon name="settings" :size="16" />资料设置</RouterLink>
                <RouterLink v-if="isAdmin" to="/admin" class="menu-item"><AppIcon name="shield" :size="16" />管理后台</RouterLink>
                <button class="menu-item" @click="doLogout"><AppIcon name="logout" :size="16" />退出登录</button>
              </div>
            </Transition>
          </div>
        </template>
        <RouterLink v-else to="/login" class="btn only-wide">登录</RouterLink>
      </div>
    </div>
  </header>

  <!-- 底部标签栏（竖屏 / 窄屏） -->
  <nav class="tabbar" aria-label="底部导航">
    <RouterLink v-for="t in tabs" :key="t.label" :to="t.to" class="tab" :class="{ active: t.match(route.path), primary: t.primary }">
      <span class="tab-icon"><AppIcon :name="t.icon" :size="t.primary ? 22 : 21" /></span>
      <span class="tab-label">{{ t.short || t.label }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.topbar {
  position: sticky;
  top: 0;
  z-index: 50;
  height: var(--nav-h);
  padding-top: env(safe-area-inset-top, 0px);
  box-sizing: content-box;
  background: color-mix(in srgb, var(--bg) 82%, transparent);
  backdrop-filter: saturate(1.4) blur(14px);
  -webkit-backdrop-filter: saturate(1.4) blur(14px);
  border-bottom: 1px solid color-mix(in srgb, var(--line) 70%, transparent);
}
.topbar-inner {
  height: 100%;
  display: flex;
  align-items: center;
  gap: 24px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}
.brand-divider {
  width: 1px;
  height: 22px;
  background: var(--line-strong);
}
.brand-title {
  font-size: 17px;
  font-weight: 700;
  letter-spacing: 0.04em;
  white-space: nowrap;
}
.links {
  display: flex;
  gap: 4px;
  margin-left: 8px;
}
.link {
  position: relative;
  padding: 8px 12px;
  border-radius: var(--radius-pill);
  font-size: var(--fs-sm);
  font-weight: 600;
  color: var(--ink-2);
  transition: color var(--dur-fast), background-color var(--dur-fast);
}
.link:hover {
  color: var(--ink);
  background: var(--surface-2);
}
.link.active {
  color: var(--ink);
}
.link.active::after {
  content: '';
  position: absolute;
  left: 50%;
  bottom: 2px;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--accent);
  transform: translateX(-50%);
}
.actions {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 6px;
}
.me {
  position: relative;
  padding-left: 6px;
}
.me-btn {
  padding: 2px;
  border: 0;
  border-radius: 50%;
  background: none;
  transition: box-shadow var(--dur-fast);
}
.me-btn:hover {
  box-shadow: 0 0 0 3px var(--accent-soft);
}
.menu {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  width: 240px;
  padding: 6px;
  box-shadow: var(--shadow-3);
  transform-origin: top right;
}
.menu-head {
  display: flex;
  flex-direction: column;
  padding: 10px 12px;
  margin-bottom: 4px;
  border-bottom: 1px solid var(--line);
  font-size: var(--fs-sm);
  overflow: hidden;
}
.menu-head span {
  font-size: var(--fs-xs);
  overflow: hidden;
  text-overflow: ellipsis;
}
.menu-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 9px 12px;
  border: 0;
  border-radius: var(--radius-sm);
  background: none;
  font-size: var(--fs-sm);
  text-align: left;
  color: var(--ink-2);
}
.menu-item:hover {
  background: var(--surface-2);
  color: var(--ink);
}
.menu-enter-active,
.menu-leave-active {
  transition: opacity 160ms, transform 200ms var(--ease-out);
}
.menu-enter-from,
.menu-leave-to {
  opacity: 0;
  transform: translateY(-6px) scale(0.97);
}

.tabbar {
  display: none;
}

@media (max-width: 899px) {
  .links,
  .only-wide {
    display: none !important;
  }
  .topbar {
    height: var(--nav-h-narrow);
  }
  .brand-logo {
    height: 24px !important;
  }
  .brand-title {
    font-size: 15px;
  }
  .tabbar {
    position: fixed;
    z-index: 60;
    left: 0;
    right: 0;
    bottom: 0;
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    height: calc(var(--tabbar-h) + var(--safe-bottom));
    padding-bottom: var(--safe-bottom);
    background: color-mix(in srgb, var(--bg-elev) 88%, transparent);
    backdrop-filter: saturate(1.4) blur(16px);
    -webkit-backdrop-filter: saturate(1.4) blur(16px);
    border-top: 1px solid var(--line);
  }
  .tab {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    font-size: 11px;
    color: var(--ink-3);
    transition: color var(--dur-fast);
  }
  .tab-icon {
    display: grid;
    place-items: center;
    width: 44px;
    height: 28px;
    border-radius: var(--radius-pill);
    transition: background-color var(--dur) var(--ease-out), transform var(--dur) var(--ease-spring);
  }
  .tab.active {
    color: var(--ink);
  }
  .tab.active .tab-icon {
    background: var(--accent-soft);
    color: var(--accent-ink);
  }
  .tab:active .tab-icon {
    transform: scale(0.9);
  }
  .tab.primary .tab-icon {
    width: 48px;
    height: 34px;
    background: var(--accent);
    color: var(--accent-contrast);
    box-shadow: 0 6px 16px -6px var(--accent);
  }
  .tab.primary {
    color: var(--ink-2);
  }
}
@media (max-width: 899px) and (max-height: 500px) {
  .tab {
    flex-direction: row;
    gap: 6px;
    font-size: 12px;
  }
  .tab-icon {
    width: 36px;
    height: 28px;
  }
  .tab.primary .tab-icon {
    width: 44px;
    height: 32px;
  }
}
@media (min-width: 900px) {
  .only-narrow {
    display: none !important;
  }
}
@media (max-width: 380px) {
  .brand-divider,
  .brand-title {
    display: none;
  }
}
</style>
