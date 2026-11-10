<script setup>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import AppIcon from '@/components/AppIcon.vue';
import UserAvatar from '@/components/UserAvatar.vue';
import EntryCard from '@/components/entry/EntryCard.vue';
import EmptyState from '@/components/EmptyState.vue';
import { useAuth } from '@/composables/useAuth.js';
import { myEntries } from '@/services/entries.service.js';
import { myFavorites } from '@/services/interactions.service.js';
import { IDENTITY_LABELS, STATUS_LABELS } from '@/lib/constants.js';
import { formatDate } from '@/lib/format.js';

const router = useRouter();
const { account, logout } = useAuth();

const tab = ref('entries');
const entries = ref([]);
const favs = ref([]);
const loading = ref(true);

async function load() {
  loading.value = true;
  try {
    const [e, f] = await Promise.all([myEntries('recommend'), myFavorites().catch(() => [])]);
    entries.value = e;
    favs.value = f;
  } finally {
    loading.value = false;
  }
}

onMounted(load);

async function doLogout() {
  await logout();
  router.push('/');
}
</script>

<template>
  <div class="me">
    <div class="container">
      <header class="profile card">
        <UserAvatar :src="account?.avatar_url" :name="account?.display_name" :size="72" />
        <div class="info">
          <h1 class="name serif">{{ account?.display_name || '研究员' }}</h1>
          <p class="muted">{{ account?.email }}</p>
          <p v-if="account?.bio" class="bio">{{ account.bio }}</p>
          <div class="badges">
            <span v-if="account?.role === 'admin'" class="badge badge-accent">管理员</span>
            <span v-if="account?.identity" class="badge">{{ IDENTITY_LABELS[account.identity] || account.identity }}</span>
          </div>
        </div>
        <div class="actions">
          <RouterLink to="/settings" class="btn btn-ghost"><AppIcon name="settings" :size="16" />资料设置</RouterLink>
          <button class="btn btn-ghost" @click="doLogout"><AppIcon name="logout" :size="16" />退出</button>
        </div>
      </header>

      <div class="stats">
        <div class="stat"><b>{{ entries.length }}</b><span>推荐信</span></div>
        <div class="stat"><b>{{ account?.invited_count || 0 }}</b><span>邀请人数</span></div>
        <div class="stat"><b>{{ account?.invite_quota || 0 }}</b><span>邀请配额</span></div>
      </div>

      <div class="invite" v-if="account?.invite_code">
        <span class="eyebrow">邀请码</span>
        <div class="code-row">
          <code class="mono code">{{ account.invite_code }}</code>
          <button class="btn btn-sm" @click="navigator.clipboard.writeText(account.invite_code)"><AppIcon name="copy" :size="14" />复制</button>
        </div>
      </div>

      <nav class="tabs">
        <button :class="{ on: tab === 'entries' }" @click="tab = 'entries'">我的推荐</button>
        <button :class="{ on: tab === 'favs' }" @click="tab = 'favs'">收藏</button>
      </nav>

      <div v-if="loading" class="grid">
        <div v-for="i in 4" :key="i" class="skel-card"><div class="skeleton" style="aspect-ratio:4/3" /><div class="skel-b"><div class="skeleton" style="height:16px;width:60%" /></div></div>
      </div>

      <EmptyState v-else-if="tab === 'entries' && !entries.length" icon="pen" title="还没有推荐信">
        <RouterLink to="/submit" class="btn btn-primary">写一封</RouterLink>
      </EmptyState>

      <EmptyState v-else-if="tab === 'favs' && !favs.length" icon="heart" title="还没有收藏" />

      <div v-else class="grid">
        <EntryCard v-for="e in (tab === 'entries' ? entries : favs)" :key="e.id" :entry="e" :show-status="tab === 'entries'" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.me { padding: clamp(20px, 4vw, 40px) 0 80px; }
.profile { display: flex; gap: 20px; padding: 24px; align-items: center; flex-wrap: wrap; }
.info { flex: 1; min-width: 200px; display: flex; flex-direction: column; gap: 4px; }
.name { font-size: var(--fs-xl); }
.bio { font-size: var(--fs-sm); color: var(--ink-2); margin-top: 4px; }
.badges { display: flex; gap: 6px; margin-top: 6px; }
.actions { display: flex; gap: 8px; }
.stats { display: flex; gap: 16px; margin: 24px 0; }
.stat { flex: 1; padding: 16px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-md); text-align: center; }
.stat b { display: block; font-size: var(--fs-xl); font-family: var(--font-serif); color: var(--accent); }
.stat span { font-size: var(--fs-xs); color: var(--ink-3); }
.invite { margin-bottom: 24px; padding: 16px; background: var(--accent-wash); border-radius: var(--radius-md); }
.code-row { display: flex; gap: 8px; align-items: center; margin-top: 8px; }
.code { font-size: var(--fs-lg); letter-spacing: 0.2em; color: var(--accent-ink); font-weight: 700; }
.tabs { display: flex; gap: 4px; margin-bottom: 20px; border-bottom: 1px solid var(--line); }
.tabs button { padding: 10px 16px; border: 0; background: none; font-size: var(--fs-sm); font-weight: 600; color: var(--ink-3); cursor: pointer; position: relative; }
.tabs button.on { color: var(--ink); }
.tabs button.on::after { content: ''; position: absolute; bottom: -1px; left: 0; right: 0; height: 2px; background: var(--accent); }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 16px; }
.skel-card { display: flex; flex-direction: column; gap: 10px; padding: 12px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-lg); }
.skel-b { display: flex; flex-direction: column; gap: 6px; }
</style>
