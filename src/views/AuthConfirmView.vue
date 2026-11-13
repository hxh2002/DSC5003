<script setup>
import { computed, onMounted, ref } from 'vue';
import AuthLayout from '@/components/auth/AuthLayout.vue';
import { useAuth } from '@/composables/useAuth.js';
import { authLinkError, supabase } from '@/lib/supabase.js';
import { resendConfirmation } from '@/services/auth.service.js';
import { errorMessage } from '@/lib/errors.js';

const { configured } = useAuth();
const checking = ref(true);
const confirmed = ref(false);
const email = ref('');
const busy = ref(false);
const sent = ref(false);
const error = ref('');
const title = computed(() => checking.value ? '正在核验邮箱' : confirmed.value ? '邮箱已确认，开饭吧。' : '这封信需要再寄一次');

onMounted(async () => {
  // 使用服务端验证的用户状态，不根据现存本地会话推断邮件是否成功。
  try {
    if (!authLinkError && configured) {
      const { data, error: verificationError } = await supabase.auth.getUser();
      confirmed.value = !verificationError && Boolean(data.user?.email_confirmed_at);
    }
  } finally {
    checking.value = false;
  }
});

async function resend() {
  if (busy.value || !email.value.trim() || !configured) return;
  busy.value = true;
  error.value = '';
  sent.value = false;
  try {
    await resendConfirmation(email.value);
    sent.value = true;
  } catch (e) {
    error.value = errorMessage(e);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <AuthLayout eyebrow="Email confirmation" :title="title">
    <div v-if="checking" class="stack" aria-live="polite"><p>正在确认邮箱状态… / Checking your email…</p></div>
    <div v-else-if="confirmed" class="stack result" style="--gap: 20px">
      <p>欢迎加入美食研究计划。把值得再去的小店，写进我们共同的饭桌地图。</p>
      <p lang="en">Welcome to the Food Research Programme. Let's build a shared map of places worth returning to.</p>
      <RouterLink to="/me" class="btn btn-primary btn-lg">开始探索 · Get started</RouterLink>
    </div>
    <div v-else class="stack result" style="--gap: 20px">
      <p>链接可能已过期、已被使用，或本次验证未完成。这不代表邮箱一定尚未确认：若之前已确认，请直接尝试登录；否则重新获取邮件，并使用最新一封中的链接。</p>
      <p lang="en">This link may have expired, already been used, or failed to complete verification. If you confirmed earlier, try signing in. Otherwise, request a new email and use the newest link.</p>
      <form class="stack" style="--gap: 12px" @submit.prevent="resend">
        <div class="field"><label for="confirmation-email">注册邮箱 · Email</label><input id="confirmation-email" v-model="email" type="email" autocomplete="email" placeholder="you@example.com" required /></div>
        <button class="btn btn-primary btn-lg" :disabled="busy || !configured">{{ busy ? '发送中… / Sending…' : '重新发送确认邮件 · Resend email' }}</button>
        <p v-if="sent" role="status">请求已提交。若邮箱仍需确认，请查收最新邮件和垃圾邮件文件夹。<br />Request submitted. If confirmation is needed, check your inbox and spam folder.</p>
        <p v-if="error" class="field-error" role="alert">{{ error }}</p>
        <p v-if="!configured" class="field-error">认证服务尚未配置。 / Authentication is not configured.</p>
      </form>
      <RouterLink to="/login" class="btn">尝试登录 · Sign in</RouterLink>
      <RouterLink to="/forgot" class="btn">要重设密码？ · Reset password</RouterLink>
    </div>
  </AuthLayout>
</template>

<style scoped>
.result p { color: var(--ink-2); line-height: 1.8; }
.result p[lang='en'] { font-size: var(--fs-sm); }
</style>
