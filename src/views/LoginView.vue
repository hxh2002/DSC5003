<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuth } from '@/composables/useAuth.js';
import { EMAIL_RE, safeRedirect } from '@/components/auth/redirect.js';
import { resendConfirmation, signInWithPassword } from '@/services/auth.service.js';
import { toast } from '@/composables/useToast.js';
import { errorMessage } from '@/lib/errors.js';
import AppIcon from '@/components/AppIcon.vue';
import AuthLayout from '@/components/auth/AuthLayout.vue';
import PasswordInput from '@/components/auth/PasswordInput.vue';

const route = useRoute();
const router = useRouter();
const { user, refresh } = useAuth();
const email = ref(typeof route.query.email === 'string' ? route.query.email : '');
const password = ref('');
const busy = ref(false);
const error = ref('');
const unconfirmed = ref(false);
const resending = ref(false);
const redirect = computed(() => safeRedirect(route.query.redirect));
const valid = computed(() => EMAIL_RE.test(email.value.trim()) && password.value.length > 0 && !busy.value);
onMounted(() => {
  if (route.query.verified) {
    toast.success('邮箱已验证，请登录');
    const { verified, ...query } = route.query;
    router.replace({ query });
  }
});
async function submit() {
  if (!valid.value) return;
  busy.value = true;
  error.value = '';
  unconfirmed.value = false;
  try {
    const data = await signInWithPassword({ email: email.value.trim(), password: password.value });
    user.value = data.user;
    await refresh();
    toast.success('欢迎回来');
    router.replace(redirect.value);
  } catch (e) {
    unconfirmed.value = /email not confirmed/i.test(e?.message || '');
    error.value = errorMessage(e);
  } finally { busy.value = false; }
}
async function resend() {
  resending.value = true;
  try { await resendConfirmation(email.value.trim()); toast.success('验证邮件已重新发送'); }
  catch (e) { toast.error(errorMessage(e)); }
  finally { resending.value = false; }
}
</script>

<template>
  <AuthLayout eyebrow="Sign in" title="登录">
    <form class="stack form" novalidate @submit.prevent="submit">
      <div class="field rise" style="--i: 1">
        <label for="login-email">邮箱</label>
        <input id="login-email" v-model="email" class="input" type="email" inputmode="email" autocomplete="email" placeholder="name@example.com" required />
      </div>
      <div class="field rise" style="--i: 2">
        <div class="label-row">
          <label for="login-password" class="field-label">密码</label>
          <RouterLink :to="{ path: '/forgot', query: email ? { email } : {} }" class="link">忘记密码</RouterLink>
        </div>
        <PasswordInput id="login-password" v-model="password" autocomplete="current-password" placeholder="输入密码" required />
      </div>
      <Transition name="fade">
        <div v-if="error" class="alert" role="alert">
          <AppIcon name="warning" :size="16" /><span>{{ error }}</span>
          <button v-if="unconfirmed" type="button" class="btn btn-sm resend" :disabled="resending" @click="resend"><AppIcon name="mail" :size="14" />{{ resending ? '发送中…' : '重发验证邮件' }}</button>
        </div>
      </Transition>
      <button type="submit" class="btn btn-primary btn-lg btn-block rise" style="--i: 3" :disabled="!valid">{{ busy ? '登录中…' : '登录' }}</button>
    </form>
    <template #footer>还没有账号？<RouterLink :to="{ path: '/register', query: route.query.redirect ? { redirect } : {} }" class="link strong">用邀请码注册</RouterLink></template>
  </AuthLayout>
</template>

<style scoped>
.form { --gap: 18px; }
.label-row { display: flex; justify-content: space-between; align-items: baseline; }
.link { color: var(--accent-ink); font-size: var(--fs-sm); font-weight: 600; }
.link:hover { text-decoration: underline; text-underline-offset: 3px; }
.strong { margin-left: 4px; }
.alert { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 10px 14px; border-radius: var(--radius-sm); background: var(--danger-soft); color: var(--danger); font-size: var(--fs-sm); }
.alert > span { flex: 1; min-width: 10em; }
.resend { --btn-bg: var(--surface); }
</style>
