<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import UserAvatar from '@/components/UserAvatar.vue';
import EntryCard from '@/components/entry/EntryCard.vue';
import EmptyState from '@/components/EmptyState.vue';
import { useAuth } from '@/composables/useAuth.js';
import { listEntries } from '@/services/entries.service.js';
import { supabase } from '@/lib/supabase.js';
import { IDENTITY_LABELS } from '@/lib/constants.js';
import { formatDate } from '@/lib/format.js';
import { toast } from '@/composables/useToast.js';
import { errorMessage } from '@/lib/errors.js';

const route = useRoute();
const { user } = useAuth();

const profile = ref(null);
const entries = ref([]);
const loading = ref(true);

const isMe = computed(() => user.value?.id === route.params.id);
let request = 0;

watch(() => route.params.id, async (id) => {
  const current = ++request;
  loading.value = true;
  profile.value = null;
  entries.value = [];
  try {
    const [p, e] = await Promise.all([
      supabase.from('profiles').select('id, display_name, avatar_url, bio, identity, role, created_at').eq('id', id).maybeSingle(),
      listEntries({ kind: 'recommend', authorId: id })
    ]);
    if (current !== request) return;
    if (p.error) throw p.error;
    profile.value = p.data;
    entries.value = e.rows;
  } catch (e) {
    if (current === request) toast.error(errorMessage(e));
  } finally {
    if (current === request) loading.value = false;
  }
}, { immediate: true });
</script>

<template>
  <div class="user-page">
    <div class="container">
      <div v-if="loading" class="loading">加载中…</div>
      <EmptyState v-else-if="!profile" icon="user" title="用户不存在" />

      <template v-else>
        <header class="profile card">
          <UserAvatar :src="profile.avatar_url" :name="profile.display_name" :size="80" />
          <div class="info">
            <h1 class="name serif">{{ profile.display_name || '研究员' }}</h1>
            <div class="badges">
              <span v-if="profile.role === 'admin'" class="badge badge-accent">管理员</span>
              <span v-if="profile.identity" class="badge">{{ IDENTITY_LABELS[profile.identity] || profile.identity }}</span>
            </div>
            <p v-if="profile.bio" class="bio">{{ profile.bio }}</p>
            <p class="muted joined">加入于 {{ formatDate(profile.created_at) }}</p>
          </div>
        </header>

        <section class="entries">
          <h2 class="serif sec-title">{{ isMe ? '我的' : 'TA 的' }}推荐 ({{ entries.length }})</h2>
          <EmptyState v-if="!entries.length" icon="pen" title="还没有推荐信" />
          <div v-else class="grid">
            <EntryCard v-for="e in entries" :key="e.id" :entry="e" />
          </div>
        </section>
      </template>
    </div>
  </div>
</template>

<style scoped>
.user-page { padding: clamp(20px, 4vw, 40px) 0 80px; }
.profile { display: flex; gap: 20px; padding: 24px; align-items: center; flex-wrap: wrap; margin-bottom: 32px; }
.info { flex: 1; min-width: 200px; display: flex; flex-direction: column; gap: 6px; }
.name { font-size: var(--fs-xl); }
.badges { display: flex; gap: 6px; }
.bio { font-size: var(--fs-sm); color: var(--ink-2); }
.joined { font-size: var(--fs-xs); }
.sec-title { font-size: var(--fs-lg); margin-bottom: 16px; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 16px; }
.loading { text-align: center; padding: 48px; color: var(--ink-3); }
</style>
