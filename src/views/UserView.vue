<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import ResearcherHeader from '@/components/ResearcherHeader.vue';
import EntryCard from '@/components/entry/EntryCard.vue';
import EmptyState from '@/components/EmptyState.vue';
import { useAuth } from '@/composables/useAuth.js';
import { listEntries } from '@/services/entries.service.js';
import { supabase } from '@/lib/supabase.js';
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
        <ResearcherHeader :profile="profile" class="profile">
          <div class="stats">
            <div class="stat"><b>{{ entries.length }}</b><span>推荐信</span></div>
          </div>
        </ResearcherHeader>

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
.profile { margin-bottom: 32px; }
.stats { display: flex; }
.stat { padding: 16px 32px; text-align: center; }
.stat b { display: block; font-size: var(--fs-xl); font-family: var(--font-serif); color: var(--accent); }
.stat span { font-size: var(--fs-xs); color: var(--ink-3); }
.sec-title { font-size: var(--fs-lg); margin-bottom: 16px; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 16px; }
.loading { text-align: center; padding: 48px; color: var(--ink-3); }
</style>
