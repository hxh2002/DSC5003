<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import AppIcon from '@/components/AppIcon.vue';
import UserAvatar from '@/components/UserAvatar.vue';
import { useAuth } from '@/composables/useAuth.js';
import { updateProfile, uploadAvatar } from '@/services/auth.service.js';
import { toast } from '@/composables/useToast.js';
import { errorMessage } from '@/lib/errors.js';
import { validateImage } from '@/lib/image.js';
import { IDENTITY_LABELS } from '@/lib/constants.js';

const router = useRouter();
const { account, refresh, logout } = useAuth();

const name = ref(account.value?.display_name || '');
const bio = ref(account.value?.bio || '');
const identity = ref(account.value?.identity || 'undergrad');
const saving = ref(false);
const avatarFile = ref(null);
const avatarPreview = ref(account.value?.avatar_url || '');

async function onAvatar(e) {
  const f = e.target.files?.[0];
  if (!f) return;
  try {
    await validateImage(f, 'avatars');
    avatarFile.value = f;
    const reader = new FileReader();
    reader.onload = () => { avatarPreview.value = reader.result; };
    reader.readAsDataURL(f);
  } catch (error) {
    toast.error(errorMessage(error));
  } finally {
    e.target.value = '';
  }
}

async function save() {
  saving.value = true;
  try {
    let avatarUrl = account.value?.avatar_url;
    if (avatarFile.value) avatarUrl = await uploadAvatar(avatarFile.value);
    await updateProfile({ displayName: name.value.trim(), bio: bio.value.trim(), avatarUrl, identity: identity.value });
    await refresh();
    toast.success('已保存');
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div class="settings">
    <div class="container narrow">
      <header class="head">
        <RouterLink to="/me" class="back"><AppIcon name="arrowLeft" :size="16" /></RouterLink>
        <h1 class="title serif">资料设置</h1>
      </header>

      <form class="stack form" @submit.prevent="save">
        <!-- 头像 -->
        <div class="field avatar-field">
          <label>头像</label>
          <div class="avatar-row">
            <UserAvatar :src="avatarPreview" :name="name" :size="64" />
            <label class="btn btn-ghost btn-sm">
              <AppIcon name="edit" :size="14" />更换
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden @change="onAvatar" />
            </label>
          </div>
        </div>

        <div class="field">
          <label for="st-name">昵称</label>
          <input id="st-name" v-model="name" class="input" maxlength="24" />
        </div>

        <div class="field">
          <label for="st-identity">身份</label>
          <select id="st-identity" v-model="identity" class="select">
            <option v-for="(l, k) in IDENTITY_LABELS" :key="k" :value="k">{{ l }}</option>
          </select>
        </div>

        <div class="field">
          <label for="st-bio">简介</label>
          <textarea id="st-bio" v-model="bio" class="textarea" rows="3" maxlength="120" placeholder="介绍一下自己（选填）" />
        </div>

        <div class="actions">
          <button type="button" class="btn btn-ghost" @click="router.back()">取消</button>
          <button type="submit" class="btn btn-primary" :disabled="saving">{{ saving ? '保存中…' : '保存' }}</button>
        </div>
      </form>

      <hr class="divider" />

      <div class="danger-zone">
        <h3 class="serif">账号</h3>
        <button class="btn btn-danger" @click="logout(); router.push('/')"><AppIcon name="logout" :size="16" />退出登录</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.settings { padding: clamp(20px, 4vw, 40px) 0 80px; }
.narrow { max-width: 560px; }
.head { display: flex; align-items: center; gap: 12px; margin-bottom: 24px; }
.back { display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; color: var(--ink-3); }
.back:hover { background: var(--surface-2); color: var(--ink); }
.title { font-size: var(--fs-xl); }
.form { --gap: 18px; }
.avatar-field .avatar-row { display: flex; align-items: center; gap: 16px; }
.actions { display: flex; gap: 12px; justify-content: flex-end; }
.danger-zone { margin-top: 24px; display: flex; flex-direction: column; gap: 12px; }
</style>
