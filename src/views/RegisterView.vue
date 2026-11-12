<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AppIcon from '@/components/AppIcon.vue';
import AuthLayout from '@/components/auth/AuthLayout.vue';
import MailSent from '@/components/auth/MailSent.vue';
import PasswordInput from '@/components/auth/PasswordInput.vue';
import { EMAIL_RE, PASSWORD_MIN, safeRedirect } from '@/components/auth/redirect.js';
import { inviteStatus, resendConfirmation, signUp } from '@/services/auth.service.js';
import { useAuth } from '@/composables/useAuth.js';
import { toast } from '@/composables/useToast.js';
import { errorMessage } from '@/lib/errors.js';

const route = useRoute();
const router = useRouter();
const { user, refresh } = useAuth();

const normalize = (v) => String(v || '').replace(/\D/g, '').slice(0, 8);

// mode：null（检查中）| 'bootstrap'（尚无管理员，免邀请码）| 'required'
const mode = ref(null);
const code = ref(normalize(route.query.code));
// codeState：'' | 'checking' | 'ok' | 'invalid' | 'exhausted'
const codeState = ref('');
const name = ref('');
const email = ref('');
const password = ref('');
const confirmPw = ref('');
const touched = ref({});
const busy = ref(false);
const sentTo = ref('');
const skipping = ref(false);

const redirect = computed(() => safeRedirect(route.query.redirect));
const loginLink = computed(() => ({ path: '/login', query: route.query.redirect ? { redirect: redirect.value } : {} }));

const errors = computed(() => ({
  code: mode.value === 'required' && touched.value.code && code.value.length < 8 ? '邀请码是 8 位数字' : '',
  name: !touched.value.name ? '' : !name.value.trim() ? '请填写昵称' : name.value.trim().length > 24 ? '最多 24 个字' : '',
  email: touched.value.email && !EMAIL_RE.test(email.value.trim()) ? '邮箱格式不正确' : '',
  password: touched.value.password && password.value.length < PASSWORD_MIN ? `密码至少 ${PASSWORD_MIN} 位` : '',
  confirm: touched.value.confirm && confirmPw.value !== password.value ? '两次密码不一致' : ''
}));

const codeHint = computed(() => ({
  ok: '邀请码有效',
  invalid: '邀请码无效',
  exhausted: '这个邀请码的名额已用完'
})[codeState.value] || '');

const valid = computed(
  () =>
    (mode.value === 'bootstrap' || (mode.value === 'required' && code.value.length === 8 && codeState.value === 'ok')) &&
    name.value.trim().length > 0 &&
    name.value.trim().length <= 24 &&
    EMAIL_RE.test(email.value.trim()) &&
    password.value.length >= PASSWORD_MIN &&
    confirmPw.value === password.value
);

let timer = null;
let skipTimer = null;
let seq = 0;
function checkCode(immediate = false) {
  clearTimeout(timer);
  const id = ++seq;
  const current = code.value;
  if (mode.value !== 'required' || current.length < 8) {
    codeState.value = '';
    return;
  }
  codeState.value = 'checking';
  timer = setTimeout(async () => {
    try {
      const status = await inviteStatus(current);
      if (id !== seq) return;
      if (status === 'bootstrap') {
        mode.value = 'bootstrap';
        codeState.value = '';
      } else if (status === 'required') {
        mode.value = 'required';
        codeState.value = '';
      } else {
        codeState.value = status === 'ok' || status === 'exhausted' ? status : 'invalid';
      }
    } catch (e) {
      if (id !== seq) return;
      codeState.value = '';
      toast.error(errorMessage(e));
    }
  }, immediate ? 0 : 350);
}

watch(code, (v) => {
  const n = normalize(v);
  if (n !== v) {
    code.value = n;
    return;
  }
  checkCode();
}, { flush: 'sync' });

onMounted(async () => {
  try {
    mode.value = (await inviteStatus(null)) === 'bootstrap' ? 'bootstrap' : 'required';
  } catch {
    mode.value = 'required';
  }
  if (code.value) checkCode(true);
});
onBeforeUnmount(() => {
  clearTimeout(timer);
  clearTimeout(skipTimer);
  seq++;
});

async function submit() {
  touched.value = { code: true, name: true, email: true, password: true, confirm: true };
  if (!valid.value || busy.value) return;
  busy.value = true;
  try {
    const status = await inviteStatus(mode.value === 'bootstrap' ? null : code.value);
    if (status === 'bootstrap') {
      mode.value = 'bootstrap';
      codeState.value = '';
    } else {
      mode.value = 'required';
      codeState.value = status === 'ok' || status === 'exhausted' || status === 'invalid' ? status : '';
      if (codeState.value !== 'ok') return;
    }
    const data = await signUp({
      email: email.value,
      password: password.value,
      displayName: name.value,
      inviteCode: mode.value === 'bootstrap' ? '' : code.value
    });
    // 开启邮箱验证时，已注册的邮箱会返回一个没有 identities 的伪用户
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new Error('User already registered');
    }
    if (!data.session) {
      sentTo.value = email.value.trim();
      return;
    }
    user.value = data.user;
    await refresh();
    skipping.value = true;
    toast.info('邮件验证已关闭，正在跳过');
    skipTimer = setTimeout(() => router.replace(redirect.value), 1000);
  } catch (e) {
    toast.error(errorMessage(e));
    // 邀请码可能刚被用完，重新校验
    if (mode.value === 'required') checkCode(true);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <AuthLayout :eyebrow="skipping ? 'Skip verification' : sentTo ? 'Check your inbox' : 'Join the project'" :title="sentTo || skipping ? '' : '注册'">
    <template v-if="!sentTo && !skipping" #badge>
      <Transition name="fade">
        <span v-if="mode === 'bootstrap'" class="badge badge-accent"><AppIcon name="sparkle" :size="12" />首位研究员</span>
      </Transition>
    </template>

    <div v-if="skipping" class="skip" role="status" aria-live="polite">
      <span class="skip-mark"><AppIcon name="check" :size="26" /></span>
      <h2>邮件验证已关闭，正在跳过</h2>
      <p>正在进入美食研究计划…</p>
      <span class="skip-loader" aria-hidden="true" />
    </div>

    <MailSent v-else-if="sentTo" :email="sentTo" title="验证邮件已发出" :resend="() => resendConfirmation(sentTo)">
      <RouterLink :to="{ path: '/login', query: { email: sentTo } }" class="btn btn-primary">去登录</RouterLink>
    </MailSent>

    <form v-else class="stack form" novalidate @submit.prevent="submit">
      <div v-if="mode === null" class="skeleton code-skeleton" />
      <div v-else-if="mode === 'required'" class="field rise" style="--i: 1">
        <label for="reg-code">邀请码</label>
        <div class="code-wrap" :class="codeState">
          <AppIcon name="ticket" :size="18" class="code-icon" />
          <input
            id="reg-code"
            v-model="code"
            class="input mono code-input"
            inputmode="numeric"
            autocomplete="off"
            maxlength="8"
            placeholder="8 位数字"
            :aria-invalid="codeState === 'invalid' || codeState === 'exhausted'"
            @blur="touched.code = true"
          />
          <span class="code-state" aria-hidden="true">
            <span v-if="codeState === 'checking'" class="spinner" />
            <AppIcon v-else-if="codeState === 'ok'" name="check" :size="18" class="ok-icon" />
            <AppIcon v-else-if="codeState" name="x" :size="18" />
          </span>
        </div>
        <span v-if="errors.code" class="field-error">{{ errors.code }}</span>
        <span v-else-if="codeHint" :class="codeState === 'ok' ? 'field-ok' : 'field-error'" aria-live="polite">{{ codeHint }}</span>
      </div>

      <div class="field rise" style="--i: 2">
        <label for="reg-name">昵称</label>
        <input id="reg-name" v-model="name" class="input" autocomplete="nickname" maxlength="24" placeholder="大家怎么称呼你" @blur="touched.name = true" />
        <span v-if="errors.name" class="field-error">{{ errors.name }}</span>
      </div>

      <div class="field rise" style="--i: 3">
        <label for="reg-email">邮箱</label>
        <input
          id="reg-email"
          v-model="email"
          class="input"
          type="email"
          inputmode="email"
          autocomplete="email"
          placeholder="name@example.com"
          @blur="touched.email = true"
        />
        <span v-if="errors.email" class="field-error">{{ errors.email }}</span>
      </div>

      <div class="pw-grid rise" style="--i: 4">
        <div class="field">
          <label for="reg-password">密码</label>
          <PasswordInput id="reg-password" v-model="password" autocomplete="new-password" :placeholder="`至少 ${PASSWORD_MIN} 位`" @blur="touched.password = true" />
          <span v-if="errors.password" class="field-error">{{ errors.password }}</span>
        </div>
        <div class="field">
          <label for="reg-confirm">确认密码</label>
          <PasswordInput id="reg-confirm" v-model="confirmPw" autocomplete="new-password" placeholder="再输一次" @blur="touched.confirm = true" />
          <span v-if="errors.confirm" class="field-error">{{ errors.confirm }}</span>
        </div>
      </div>

      <button type="submit" class="btn btn-primary btn-lg btn-block rise" style="--i: 5" :disabled="busy || mode === null">
        {{ busy ? '注册中…' : '注册' }}
      </button>
    </form>

    <template v-if="!skipping" #footer>
      已有账号？<RouterLink :to="loginLink" class="link">登录</RouterLink>
    </template>
  </AuthLayout>
</template>

<style scoped>
.skip {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding-block: 32px;
  text-align: center;
}
.skip-mark {
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  margin-bottom: 8px;
  border-radius: 50%;
  background: var(--ok-soft);
  color: var(--ok);
}
.skip h2 {
  font-size: var(--fs-xl);
}
.skip p {
  color: var(--ink-3);
  font-size: var(--fs-sm);
}
.skip-loader {
  width: 120px;
  height: 2px;
  margin-top: 12px;
  border-radius: 2px;
  background: linear-gradient(90deg, transparent, var(--accent), transparent);
  background-size: 200% 100%;
  animation: skip-progress 1s linear both;
}
.form {
  --gap: 16px;
}
.code-skeleton {
  height: 72px;
}
.code-wrap {
  position: relative;
}
.code-icon {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--ink-3);
  pointer-events: none;
}
.code-input {
  padding-left: 42px;
  padding-right: 44px;
  letter-spacing: 0.24em;
}
.code-state {
  position: absolute;
  right: 14px;
  top: 50%;
  transform: translateY(-50%);
  display: grid;
  place-items: center;
  color: var(--danger);
}
.code-state :deep(svg) {
  animation: pop 320ms var(--ease-spring);
}
.ok-icon {
  color: var(--ok);
}
.code-wrap.ok .code-input {
  border-color: color-mix(in srgb, var(--ok) 60%, var(--line-strong));
}
.code-wrap.invalid .code-input,
.code-wrap.exhausted .code-input {
  border-color: color-mix(in srgb, var(--danger) 60%, var(--line-strong));
}
.spinner {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 2px solid var(--line-strong);
  border-top-color: var(--accent);
  animation: spin 700ms linear infinite;
}
.field-ok {
  font-size: var(--fs-xs);
  color: var(--ok);
}
.pw-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 16px 12px;
}
.link {
  margin-left: 4px;
  color: var(--accent-ink);
  font-weight: 600;
}
.link:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
@keyframes skip-progress {
  from {
    background-position: 100% 0;
  }
  to {
    background-position: -100% 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .skip-loader {
    animation: none;
  }
}
</style>
