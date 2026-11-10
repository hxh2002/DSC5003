<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { onBeforeRouteLeave } from 'vue-router';
import AppIcon from '@/components/AppIcon.vue';
import UserAvatar from '@/components/UserAvatar.vue';
import EmptyState from '@/components/EmptyState.vue';
import PasswordInput from '@/components/auth/PasswordInput.vue';
import SettingsAvatarCropper from '@/components/SettingsAvatarCropper.vue';
import { useAuth } from '@/composables/useAuth.js';
import { updateProfile, uploadAvatar, signInWithPassword, resetPassword } from '@/services/auth.service.js';
import { toast } from '@/composables/useToast.js';
import { confirm } from '@/composables/useConfirm.js';
import { errorMessage } from '@/lib/errors.js';
import { validateImage } from '@/lib/image.js';
import { IDENTITY_LABELS } from '@/lib/constants.js';
import { PASSWORD_MIN } from '@/components/auth/redirect.js';
const { account, refresh } = useAuth();
const name = ref('');
const bio = ref('');
const identity = ref('');
const saved = ref(null);
const saving = ref(false);
const avatarBusy = ref(false);
const avatarInput = ref(null);
const cropFile = ref(null);
const dirty = computed(() => saved.value && (name.value.trim() !== saved.value.name || bio.value.trim() !== saved.value.bio || identity.value !== saved.value.identity));
function snapshot(a) { return { name: a?.display_name || '', bio: a?.bio || '', identity: a?.identity || '' }; }
function restore() { if (saved.value) { name.value = saved.value.name; bio.value = saved.value.bio; identity.value = saved.value.identity; } }
watch(account, a => { if (!a) return; const changed = dirty.value; saved.value = snapshot(a); if (!changed) restore(); }, { immediate: true });
const nameError = computed(() => !name.value.trim() ? '昵称不能为空' : name.value.trim().length > 24 ? '最多 24 个字' : '');
async function save() {
  if (!dirty.value || nameError.value || saving.value) return;
  saving.value = true;
  try {
    await updateProfile({ displayName: name.value.trim(), bio: bio.value.trim(), avatarUrl: account.value?.avatar_url, identity: identity.value || null });
    saved.value = { name: name.value.trim(), bio: bio.value.trim(), identity: identity.value };
    restore(); await refresh(); toast.success('资料已保存');
  } catch (e) { toast.error(errorMessage(e)); }
  finally { saving.value = false; }
}
onBeforeRouteLeave(async () => !dirty.value || await confirm({ title: '放弃未保存的修改？', confirmText: '放弃', danger: true }));
async function onAvatar(e) {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  try { await validateImage(file, 'avatars'); cropFile.value = file; }
  catch (error) { toast.error(errorMessage(error)); }
}
async function persistAvatar(file) {
  avatarBusy.value = true;
  try {
    const url = await uploadAvatar(file);
    const profile = snapshot(account.value);
    await updateProfile({ displayName: profile.name, bio: profile.bio, identity: profile.identity || null, avatarUrl: url });
    await refresh(); cropFile.value = null; toast.success('头像已更新');
  } catch (e) { toast.error(errorMessage(e)); }
  finally { avatarBusy.value = false; }
}
async function removeAvatar() {
  if (!await confirm({ title: '移除头像？', confirmText: '移除', danger: true })) return;
  avatarBusy.value = true;
  try { const profile = snapshot(account.value); await updateProfile({ displayName: profile.name, bio: profile.bio, identity: profile.identity || null, avatarUrl: null }); await refresh(); toast.success('已移除头像'); }
  catch (e) { toast.error(errorMessage(e)); }
  finally { avatarBusy.value = false; }
}
const pw = reactive({ old: '', next: '', confirm: '' });
const pwTouched = ref(false);
const pwBusy = ref(false);
const pwErrors = computed(() => ({ old: pwTouched.value && !pw.old ? '请输入当前密码' : '', next: pwTouched.value && pw.next.length < PASSWORD_MIN ? `至少 ${PASSWORD_MIN} 位` : '', confirm: pwTouched.value && pw.confirm !== pw.next ? '两次密码不一致' : '' }));
async function changePassword() {
  pwTouched.value = true;
  if (pwErrors.value.old || pwErrors.value.next || pwErrors.value.confirm || pwBusy.value) return;
  pwBusy.value = true;
  try {
    try { await signInWithPassword({ email: account.value.email, password: pw.old }); }
    catch (e) { if (/invalid.*credentials/i.test(e?.message || '')) throw new Error('旧密码不正确'); throw e; }
    await resetPassword(pw.next);
    Object.assign(pw, { old: '', next: '', confirm: '' }); pwTouched.value = false; toast.success('密码已更新');
  } catch (e) { toast.error(errorMessage(e)); }
  finally { pwBusy.value = false; }
}
</script>

<template>
  <div class="container settings">
    <header class="page-head rise"><RouterLink to="/me" class="btn btn-ghost btn-sm back"><AppIcon name="arrowLeft" :size="16" />研究档案</RouterLink><span class="eyebrow">Settings</span><h1>资料设置</h1></header>
    <EmptyState v-if="!account" icon="warning" title="资料加载失败"><button class="btn btn-primary" @click="refresh"><AppIcon name="refresh" :size="16" />重试</button></EmptyState>
    <div v-else class="layout">
      <aside class="side"><section class="panel avatar-card rise" style="--i: 1"><span class="serial mono">ID · {{ account.invite_code || '—' }}</span><button class="avatar-btn" :disabled="avatarBusy" aria-label="更换头像" @click="avatarInput?.click()"><UserAvatar :src="account.avatar_url" :name="account.display_name" :size="112" /><span class="avatar-overlay"><AppIcon name="camera" :size="22" /></span><span v-if="avatarBusy" class="avatar-busy"><span class="spinner" /></span></button><strong class="serif side-name">{{ account.display_name }}</strong><div class="row avatar-actions"><button class="btn btn-sm" :disabled="avatarBusy" @click="avatarInput?.click()"><AppIcon name="camera" :size="14" />更换头像</button><button v-if="account.avatar_url" class="btn btn-ghost btn-sm" :disabled="avatarBusy" @click="removeAvatar">移除</button></div><input ref="avatarInput" type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden @change="onAvatar" /></section></aside>
      <div class="main stack">
        <form class="panel section rise" style="--i: 2" novalidate @submit.prevent="save">
          <header class="section-head"><span class="eyebrow">Profile</span><h2>基本资料</h2></header>
          <div class="field"><label for="set-name">昵称</label><input id="set-name" v-model="name" class="input" maxlength="24" autocomplete="nickname" /><span v-if="nameError && dirty" class="field-error">{{ nameError }}</span></div>
          <div class="field"><span class="field-label">身份</span><div class="chips" role="group" aria-label="身份"><button v-for="(label, key) in IDENTITY_LABELS" :key="key" type="button" class="chip" :aria-pressed="identity === key" @click="identity = identity === key ? '' : key">{{ label }}</button></div></div>
          <div class="field"><div class="label-row"><label for="set-bio">简介</label><span class="mono counter" :class="{ full: bio.length >= 120 }">{{ bio.length }}/120</span></div><textarea id="set-bio" v-model="bio" class="textarea" rows="3" maxlength="120" placeholder="口味偏好、常去的地方…" /></div>
          <div class="field"><label for="set-email">邮箱</label><div class="readonly"><AppIcon name="mail" :size="16" /><input id="set-email" class="input" :value="account.email" readonly /><AppIcon name="lock" :size="14" class="lock" /></div></div>
          <div class="savebar" :class="{ dirty }"><span class="savebar-text">{{ dirty ? '有未保存的修改' : '' }}</span><button v-if="dirty" type="button" class="btn btn-ghost" :disabled="saving" @click="restore">还原</button><button type="submit" class="btn btn-primary" :disabled="!dirty || !!nameError || saving">{{ saving ? '保存中…' : '保存' }}</button></div>
        </form>
        <form class="panel section rise" style="--i: 3" novalidate @submit.prevent="changePassword">
          <header class="section-head"><span class="eyebrow">Security</span><h2>修改密码</h2></header>
          <input type="text" class="sr-only" autocomplete="username" :value="account.email" readonly tabindex="-1" aria-hidden="true" />
          <div class="field"><label for="pw-old">当前密码</label><PasswordInput id="pw-old" v-model="pw.old" autocomplete="current-password" /><span v-if="pwErrors.old" class="field-error">{{ pwErrors.old }}</span></div>
          <div class="pw-grid"><div class="field"><label for="pw-new">新密码</label><PasswordInput id="pw-new" v-model="pw.next" autocomplete="new-password" :placeholder="`至少 ${PASSWORD_MIN} 位`" /><span v-if="pwErrors.next" class="field-error">{{ pwErrors.next }}</span></div><div class="field"><label for="pw-confirm">确认新密码</label><PasswordInput id="pw-confirm" v-model="pw.confirm" autocomplete="new-password" /><span v-if="pwErrors.confirm" class="field-error">{{ pwErrors.confirm }}</span></div></div>
          <div class="row end"><RouterLink :to="{ path: '/forgot', query: { email: account.email } }" class="forgot">忘记当前密码</RouterLink><span class="spacer" /><button type="submit" class="btn btn-ink" :disabled="pwBusy || !pw.old || !pw.next">{{ pwBusy ? '更新中…' : '更新密码' }}</button></div>
        </form>
      </div>
    </div>
    <SettingsAvatarCropper :file="cropFile" :busy="avatarBusy" @close="!avatarBusy && (cropFile = null)" @confirm="persistAvatar" />
  </div>
</template>
<style scoped>
.settings { padding-top: clamp(16px, 4vw, 40px); padding-bottom: 48px; }
.page-head { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; margin-bottom: 24px; }.page-head h1 { font-size: var(--fs-2xl); }.back { color: var(--ink-2); margin-left: -10px; }
.layout { display: grid; gap: 20px; }.side { min-width: 0; }
.avatar-card { position: relative; display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center; background: repeating-linear-gradient(180deg, transparent 0 27px, color-mix(in srgb, var(--line) 70%, transparent) 27px 28px), var(--surface); }
.serial { align-self: flex-start; color: var(--ink-3); font-size: 11px; letter-spacing: .08em; }.avatar-btn { position: relative; border: 1px dashed var(--line-strong); border-radius: 50%; background: var(--surface); padding: 4px; transition: transform var(--dur-fast); }.avatar-btn:active { transform: scale(.97); }
.avatar-overlay, .avatar-busy { position: absolute; inset: 4px; display: grid; place-items: center; border-radius: 50%; background: var(--overlay); color: #fff; opacity: 0; transition: opacity var(--dur-fast); }.avatar-btn:hover .avatar-overlay, .avatar-btn:focus-visible .avatar-overlay, .avatar-busy { opacity: 1; }.spinner { width: 24px; height: 24px; border: 2px solid #fff6; border-top-color: #fff; border-radius: 50%; animation: spin .7s linear infinite; }.side-name { font-size: var(--fs-lg); word-break: break-all; }.avatar-actions { --gap: 6px; }
.section { display: flex; flex-direction: column; gap: 18px; }.section-head { display: flex; flex-direction: column; gap: 2px; }.section-head h2 { font-size: var(--fs-lg); }.chips { display: flex; flex-wrap: wrap; gap: 8px; }.chips .chip { height: 40px; padding: 0 16px; }.label-row { display: flex; justify-content: space-between; align-items: baseline; }.label-row label { color: var(--ink-2); font-size: var(--fs-sm); font-weight: 600; }.counter { font-size: var(--fs-xs); color: var(--ink-3); }.counter.full { color: var(--accent); }
.readonly { display: flex; align-items: center; position: relative; color: var(--ink-3); }.readonly > :first-child { position: absolute; left: 14px; }.readonly .input { background: var(--surface-2); color: var(--ink-2); border-style: dashed; padding-left: 40px; padding-right: 40px; }.readonly .input:focus { box-shadow: none; border-color: var(--line-strong); }.lock { position: absolute; right: 14px; }
.savebar { display: flex; justify-content: flex-end; align-items: center; gap: 8px; padding-top: 16px; border-top: 1px dashed var(--line-strong); }.savebar-text { flex: 1; font-size: var(--fs-sm); color: var(--accent-ink); }.savebar.dirty { position: sticky; bottom: 16px; z-index: 5; border: 1px solid var(--line); border-radius: var(--radius-pill); background: color-mix(in srgb, var(--surface) 92%, transparent); backdrop-filter: blur(8px); box-shadow: var(--shadow-3); margin-inline: -8px; padding: 10px 10px 10px 16px; }.pw-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 18px 14px; }.end { flex-wrap: wrap; }.forgot { font-size: var(--fs-sm); color: var(--ink-3); }.forgot:hover { color: var(--accent-ink); }
@media (min-width: 900px) { .layout { grid-template-columns: 280px minmax(0, 720px); align-items: start; gap: 28px; }.side { position: sticky; top: calc(var(--nav-h) + 24px); } }
@media (max-width: 899px) { .savebar.dirty { bottom: calc(var(--tabbar-h) + var(--safe-bottom) + 10px); margin-inline: -4px; }.avatar-card { flex-flow: wrap; text-align: left; }.serial { width: 100%; }.avatar-card .avatar-btn :deep(.avatar) { width: 80px !important; height: 80px !important; font-size: 34px !important; }.side-name { flex: 1; min-width: 8em; }.avatar-actions { width: 100%; } }
@keyframes spin { to { transform: rotate(360deg); } }
</style>
