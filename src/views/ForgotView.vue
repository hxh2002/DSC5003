<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import AuthLayout from '@/components/auth/AuthLayout.vue';
import MailSent from '@/components/auth/MailSent.vue';
import { forgotPassword } from '@/services/auth.service.js';
import { toast } from '@/composables/useToast.js';
import { errorMessage } from '@/lib/errors.js';
import { EMAIL_RE } from '@/components/auth/redirect.js';

const router = useRouter();
const email = ref('');
const busy = ref(false);
const sent = ref(false);

async function submit() {
  if (!EMAIL_RE.test(email.value.trim()) || busy.value) return;
  busy.value = true;
  try {
    await forgotPassword(email.value.trim());
    sent.value = true;
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <AuthLayout eyebrow="Reset password" title="找回密码">
    <MailSent v-if="sent" :email="email" title="重置邮件已发出" :resend="submit">
      <RouterLink to="/login" class="btn btn-primary">返回登录</RouterLink>
    </MailSent>
    <form v-else class="stack form" novalidate @submit.prevent="submit">
      <p class="muted">输入注册邮箱，我们将发送重置密码的链接。</p>
      <div class="field">
        <label for="forgot-email">邮箱</label>
        <input id="forgot-email" v-model="email" class="input" type="email" autocomplete="email" placeholder="name@example.com" />
      </div>
      <button type="submit" class="btn btn-primary btn-lg btn-block" :disabled="busy">
        {{ busy ? '发送中…' : '发送重置链接' }}
      </button>
    </form>
    <template #footer>
      想起密码了？<RouterLink to="/login" class="link">登录</RouterLink>
    </template>
  </AuthLayout>
</template>

<style scoped>
.form { --gap: 16px; }
.link { color: var(--accent-ink); font-weight: 600; }
</style>
