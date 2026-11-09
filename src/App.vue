<script setup>
import { computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AppNav from '@/components/AppNav.vue';
import AppFooter from '@/components/AppFooter.vue';
import ToastHost from '@/components/ToastHost.vue';
import ConfirmHost from '@/components/ConfirmHost.vue';
import { useAuth } from '@/composables/useAuth.js';

const route = useRoute();
const router = useRouter();
const { configured, isBanned, isLoggedIn, ready } = useAuth();

// 会话在别处失效（其他标签页退出、令牌过期）时离开需要登录的页面
watch(isLoggedIn, (loggedIn) => {
  if (ready.value && !loggedIn && route.meta.auth) router.replace({ name: 'login', query: { redirect: route.fullPath } });
});
const bare = computed(() => Boolean(route.meta.bare));
</script>

<template>
  <div class="app" :class="{ bare }">
    <AppNav v-if="!bare" />
    <div v-if="!configured" class="notice">服务暂未连接</div>
    <div v-else-if="isBanned" class="notice">账号已被限制</div>
    <main class="main">
      <RouterView v-slot="{ Component, route: r }">
        <Transition name="page" mode="out-in">
          <component :is="Component" :key="r.meta.key ?? r.path" />
        </Transition>
      </RouterView>
    </main>
    <AppFooter v-if="!bare" />
    <ToastHost />
    <ConfirmHost />
  </div>
</template>

<style scoped>
.app {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
}
.main {
  flex: 1;
}
.notice {
  padding: 8px 16px;
  text-align: center;
  font-size: var(--fs-sm);
  background: var(--amber-soft);
  color: var(--amber);
}
@media (max-width: 899px) {
  .app:not(.bare) {
    padding-bottom: calc(var(--tabbar-h) + var(--safe-bottom));
  }
}
</style>
