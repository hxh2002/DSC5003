<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import AuthLayout from '@/components/auth/AuthLayout.vue';
import PasswordInput from '@/components/auth/PasswordInput.vue';
import { resetPassword } from '@/services/auth.service.js';
import { toast } from '@/composables/useToast.js';
import { errorMessage } from '@/lib/errors.js';
import { PASSWORD_MIN } from '@/components/auth/redirect.js';
import { useAuth } from '@/composables/useAuth.js';

const router = useRouter();
const { recovering } = useAuth();
const password = ref('');
const confirm = ref('');
const busy = ref(false);
const done = ref(false);

async function submit() {
  if (password.value.length < PASSWORD_MIN || password.value !== confirm.value || busy.value) return;
  busy.value = true;
  try {
    await resetPassword(password.value);
    done.value = true;
    toast.success('密码已重置');
    setTimeout(() => router.push('/login'), 1500);
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <AuthLayout eyebrow="New password" title="设置新密码">
    <form v-if="!done" class="stack form" novalidate @submit.prevent="submit">
      <p v-if="!recovering" class="muted">请从邮件中的链接打开此页面。</p>
      <div class="field">
        <label for="rp-pw">新密码</label>
        <PasswordInput id="rp-pw" v-model="password" :placeholder="`至少 ${PASSWORD_MIN} 位`" />
      </div>
      <div class="field">
        <label for="rp-cf">确认密码</label>
        <PasswordInput id="rp-cf" v-model="confirm" placeholder="再输一次" />
      </div>
      <button type="submit" class="btn btn-primary btn-lg btn-block" :disabled="busy">
        {{ busy ? '保存中…' : '保存新密码' }}
      </button>
    </form>
    <div v-else class="done">
      <p>密码已更新，正在跳转到登录…</p>
    </div>
  </AuthLayout>
</template>

<style scoped>
.form { --gap: 16px; }
.done { text-align: center; padding: 24px 0; color: var(--ok); }
</style>
