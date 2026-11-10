<script setup>
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import AuthLayout from '@/components/auth/AuthLayout.vue';
import PasswordInput from '@/components/auth/PasswordInput.vue';
import EmptyState from '@/components/EmptyState.vue';
import { resetPassword } from '@/services/auth.service.js';
import { toast } from '@/composables/useToast.js';
import { errorMessage } from '@/lib/errors.js';
import { PASSWORD_MIN } from '@/components/auth/redirect.js';
import { useAuth } from '@/composables/useAuth.js';
const router = useRouter();
const { user, ready, recovering, refresh } = useAuth();
const invalidLink = /error_code=|error=access_denied/.test(`${location.hash}${location.search}`);
const expired = computed(() => ready.value && (!user.value || (invalidLink && !recovering.value)));
const password = ref('');
const confirm = ref('');
const touched = ref(false);
const busy = ref(false);
const errors = computed(() => ({ password: touched.value && password.value.length < PASSWORD_MIN ? `密码至少 ${PASSWORD_MIN} 位` : '', confirm: touched.value && password.value !== confirm.value ? '两次密码不一致' : '' }));
async function submit() {
  touched.value = true;
  if (expired.value || !ready.value || errors.value.password || errors.value.confirm || busy.value) return;
  busy.value = true;
  try {
    await resetPassword(password.value);
    recovering.value = false;
    await refresh();
    toast.success('密码已更新');
    router.replace('/me');
  } catch (e) { toast.error(errorMessage(e)); }
  finally { busy.value = false; }
}
</script>
<template>
  <AuthLayout :eyebrow="expired ? 'Link expired' : 'New password'" :title="expired ? '' : '设置新密码'">
    <div v-if="!ready" class="stack" style="--gap: 16px"><div class="skeleton" style="height: 72px" /><div class="skeleton" style="height: 72px" /><div class="skeleton" style="height: 48px; border-radius: 999px" /></div>
    <EmptyState v-else-if="expired" icon="clock" title="链接已失效"><RouterLink to="/forgot" class="btn btn-primary">重新获取链接</RouterLink></EmptyState>
    <form v-else class="stack form" novalidate @submit.prevent="submit">
      <p v-if="user?.email" class="mono who">{{ user.email }}</p>
      <div class="field rise" style="--i: 1"><label for="reset-password">新密码</label><PasswordInput id="reset-password" v-model="password" autocomplete="new-password" :placeholder="`至少 ${PASSWORD_MIN} 位`" /><span v-if="errors.password" class="field-error">{{ errors.password }}</span></div>
      <div class="field rise" style="--i: 2"><label for="reset-confirm">确认新密码</label><PasswordInput id="reset-confirm" v-model="confirm" autocomplete="new-password" placeholder="再输一次" /><span v-if="errors.confirm" class="field-error">{{ errors.confirm }}</span></div>
      <button type="submit" class="btn btn-primary btn-lg btn-block rise" style="--i: 3" :disabled="busy || !password">{{ busy ? '保存中…' : '保存新密码' }}</button>
    </form>
  </AuthLayout>
</template>
<style scoped>
.form { --gap: 18px; }
.who { font-size: var(--fs-sm); color: var(--ink-2); }
</style>
