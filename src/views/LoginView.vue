<script setup>
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuth } from '@/composables/useAuth.js';
import { safeRedirect } from '@/components/auth/redirect.js';
import { signInWithPassword } from '@/services/auth.service.js';
import { toast } from '@/composables/useToast.js';
import { errorMessage } from '@/lib/errors.js';
import AuthLayout from '@/components/auth/AuthLayout.vue';
import PasswordInput from '@/components/auth/PasswordInput.vue';

const route = useRoute();
const router = useRouter();
const { refresh } = useAuth();

const email = ref(String(route.query.email || ''));
const password = ref('');
const busy = ref(false);
const redirect = computed(() => safeRedirect(route.query.redirect));

async function submit() {
  if (!email.value || !password.value || busy.value) return;
  busy.value = true;
  try {
    await signInWithPassword({ email: email.value.trim(), password: password.value });
    await refresh();
    toast.success('欢迎回来');
    router.replace(redirect.value);
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <AuthLayout eyebrow="Welcome back" title="登录">
    <form class="stack form" novalidate @submit.prevent="submit">
      <div class="field">
        <label for="login-email">邮箱</label>
        <input id="login-email" v-model="email" class="input" type="email" autocomplete="email" placeholder="name@example.com" />
      </div>
      <div class="field">
        <label for="login-password">密码</label>
        <PasswordInput id="login-password" v-model="password" autocomplete="current-password" placeholder="请输入密码" />
      </div>
      <div class="row opts">
        <label class="check"><input type="checkbox" checked /> 记住我</label>
        <RouterLink to="/forgot" class="link">忘记密码？</RouterLink>
      </div>
      <button type="submit" class="btn btn-primary btn-lg btn-block" :disabled="busy">
        {{ busy ? '登录中…' : '登录' }}
      </button>
    </form>
    <template #footer>
      还没有账号？<RouterLink :to="{ path: '/register', query: route.query.redirect ? { redirect } : {} }" class="link">注册</RouterLink>
    </template>
  </AuthLayout>
</template>

<style scoped>
.form { --gap: 16px; }
.opts { justify-content: space-between; font-size: var(--fs-sm); }
.check { display: inline-flex; align-items: center; gap: 6px; color: var(--ink-2); cursor: pointer; }
.link { color: var(--accent-ink); font-weight: 600; }
</style>
