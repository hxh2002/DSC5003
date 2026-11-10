<script setup>
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import AuthLayout from '@/components/auth/AuthLayout.vue';
import MailSent from '@/components/auth/MailSent.vue';
import { forgotPassword } from '@/services/auth.service.js';
import { toast } from '@/composables/useToast.js';
import { errorMessage } from '@/lib/errors.js';
import { EMAIL_RE } from '@/components/auth/redirect.js';
const route = useRoute();
const email = ref(typeof route.query.email === 'string' ? route.query.email : '');
const busy = ref(false);
const sentTo = ref('');
const valid = computed(() => EMAIL_RE.test(email.value.trim()) && !busy.value);
async function submit() {
  if (!valid.value) return;
  busy.value = true;
  try { await forgotPassword(email.value.trim()); sentTo.value = email.value.trim(); }
  catch (e) { toast.error(errorMessage(e)); }
  finally { busy.value = false; }
}
</script>
<template>
  <AuthLayout :eyebrow="sentTo ? 'Check your inbox' : 'Reset password'" :title="sentTo ? '' : '找回密码'">
    <MailSent v-if="sentTo" :email="sentTo" title="重置链接已发出" :resend="() => forgotPassword(sentTo)">
      <RouterLink to="/login" class="btn btn-primary">返回登录</RouterLink>
    </MailSent>
    <form v-else class="stack form" novalidate @submit.prevent="submit">
      <div class="field rise" style="--i: 1">
        <label for="forgot-email">注册邮箱</label>
        <input id="forgot-email" v-model="email" class="input" type="email" inputmode="email" autocomplete="email" placeholder="name@example.com" />
      </div>
      <button type="submit" class="btn btn-primary btn-lg btn-block rise" style="--i: 2" :disabled="!valid">{{ busy ? '发送中…' : '发送重置链接' }}</button>
    </form>
    <template #footer>想起来了？<RouterLink to="/login" class="link">登录</RouterLink></template>
  </AuthLayout>
</template>
<style scoped>
.form { --gap: 18px; }
.link { color: var(--accent-ink); margin-left: 4px; font-weight: 600; }
.link:hover { text-decoration: underline; text-underline-offset: 3px; }
</style>
