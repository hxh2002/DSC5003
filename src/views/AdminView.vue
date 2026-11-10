<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import AppIcon from '@/components/AppIcon.vue';
import { useAuth } from '@/composables/useAuth.js';
import { toast } from '@/composables/useToast.js';
import { confirm } from '@/composables/useConfirm.js';
import { errorMessage } from '@/lib/errors.js';
import {
  pendingEntries, adminListEntries, adminListComments, adminListUsers,
  reviewEntry, setFeatured, setUserBanned, setUserRole, setCommentHidden,
  listCategoriesAdmin, saveCategory, deleteCategory
} from '@/services/admin.service.js';
import { STATUS_LABELS, KIND_LABELS } from '@/lib/constants.js';
import { formatRelative, formatDate } from '@/lib/format.js';

const route = useRoute();
const { refresh } = useAuth();

const tab = computed(() => route.params.tab || 'review');
const pending = ref([]);
const allEntries = ref([]);
const comments = ref([]);
const users = ref([]);
const cats = ref([]);
const loading = ref(true);

async function load() {
  loading.value = true;
  try {
    if (tab.value === 'review') pending.value = await pendingEntries();
    if (tab.value === 'entries') allEntries.value = await adminListEntries();
    if (tab.value === 'comments') comments.value = await adminListComments();
    if (tab.value === 'users') users.value = await adminListUsers();
    if (tab.value === 'taxonomy') cats.value = await listCategoriesAdmin();
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    loading.value = false;
  }
}

onMounted(load);
watch(tab, load);

async function approve(id) {
  await reviewEntry(id, 'published', null);
  toast.success('已通过');
  load();
}
async function reject(id) {
  const reason = await confirm({ title: '退回理由', input: { placeholder: '请填写退回原因' } });
  if (!reason) return;
  await reviewEntry(id, 'rejected', reason);
  toast.success('已退回');
  load();
}
async function toggleFeatured(e) {
  await setFeatured(e.id, !e.is_featured);
  e.is_featured = !e.is_featured;
  toast.success(e.is_featured ? '已设为精选' : '已取消精选');
}
async function toggleBan(u) {
  const ok = await confirm({ title: u.is_banned ? '解封该用户？' : '封禁该用户？', danger: !u.is_banned });
  if (!ok) return;
  await setUserBanned(u.id, !u.is_banned);
  u.is_banned = !u.is_banned;
  toast.success(u.is_banned ? '已封禁' : '已解封');
}
async function makeAdmin(u) {
  await setUserRole(u.id, u.role === 'admin' ? 'user' : 'admin');
  u.role = u.role === 'admin' ? 'user' : 'admin';
  toast.success('已更新权限');
  refresh();
}
async function toggleHide(c) {
  await setCommentHidden(c.id, !c.is_hidden);
  c.is_hidden = !c.is_hidden;
}
</script>

<template>
  <div class="admin">
    <div class="container">
      <header class="head">
        <span class="stamp">ADMIN</span>
        <h1 class="title serif">管理后台</h1>
      </header>

      <nav class="tabs">
        <RouterLink v-for="t in [['review','审核'],['entries','条目'],['comments','评论'],['users','用户'],['taxonomy','分类']]" :key="t[0]" :to="`/admin/${t[0]}`" class="tab" :class="{ on: tab === t[0] }">{{ t[1] }}</RouterLink>
      </nav>

      <!-- 审核 -->
      <section v-if="tab === 'review'">
        <div v-if="loading" class="muted">加载中…</div>
        <p v-else-if="!pending.length" class="empty muted">没有待审核的条目 🎉</p>
        <div v-else class="list">
          <div v-for="e in pending" :key="e.id" class="row card">
            <div class="main">
              <div class="top">
                <span class="badge" :class="e.kind === 'avoid' ? 'badge-danger' : ''">{{ KIND_LABELS[e.kind] }}</span>
                <span class="name">{{ e.name }}</span>
                <span class="muted">· {{ e.category_name }}</span>
              </div>
              <p class="letter clamp-2">{{ e.letter }}</p>
              <p class="muted author">提交者：{{ e.author_name }} · {{ formatRelative(e.created_at) }}</p>
            </div>
            <div class="acts">
              <button class="btn btn-sm btn-primary" @click="approve(e.id)"><AppIcon name="check" :size="14" />通过</button>
              <button class="btn btn-sm btn-danger" @click="reject(e.id)"><AppIcon name="x" :size="14" />退回</button>
            </div>
          </div>
        </div>
      </section>

      <!-- 条目 -->
      <section v-if="tab === 'entries'">
        <div v-if="loading" class="muted">加载中…</div>
        <table v-else class="table">
          <thead><tr><th>ID</th><th>名称</th><th>类型</th><th>状态</th><th>精选</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="e in allEntries" :key="e.id">
              <td class="mono">{{ e.id }}</td>
              <td>{{ e.name }}</td>
              <td><span class="badge" :class="e.kind === 'avoid' ? 'badge-danger' : ''">{{ KIND_LABELS[e.kind] }}</span></td>
              <td><span class="badge" :class="e.status === 'published' ? 'badge-ok' : e.status === 'rejected' ? 'badge-danger' : 'badge-amber'">{{ STATUS_LABELS[e.status] }}</span></td>
              <td><button class="btn btn-sm" :class="e.is_featured ? 'btn-primary' : 'btn-ghost'" @click="toggleFeatured(e)">{{ e.is_featured ? '是' : '否' }}</button></td>
              <td><RouterLink :to="`/entry/${e.id}`" class="btn btn-sm btn-ghost">查看</RouterLink></td>
            </tr>
          </tbody>
        </table>
      </section>

      <!-- 评论 -->
      <section v-if="tab === 'comments'">
        <div v-if="loading" class="muted">加载中…</div>
        <div v-else class="list">
          <div v-for="c in comments" :key="c.id" class="row card" :class="{ hidden: c.is_hidden }">
            <div class="main">
              <div class="top"><b>{{ c.author_name }}</b><span class="muted">在「{{ c.entry_name }}」</span><span class="muted">· {{ formatRelative(c.created_at) }}</span></div>
              <p class="letter">{{ c.body }}</p>
            </div>
            <button class="btn btn-sm" @click="toggleHide(c)">{{ c.is_hidden ? '恢复' : '隐藏' }}</button>
          </div>
        </div>
      </section>

      <!-- 用户 -->
      <section v-if="tab === 'users'">
        <div v-if="loading" class="muted">加载中…</div>
        <table v-else class="table">
          <thead><tr><th>昵称</th><th>邮箱</th><th>角色</th><th>状态</th><th>推荐</th><th>操作</th></tr></thead>
          <tbody>
            <tr v-for="u in users" :key="u.id">
              <td>{{ u.display_name }}</td>
              <td class="muted">{{ u.email }}</td>
              <td><span class="badge" :class="u.role === 'admin' ? 'badge-accent' : ''">{{ u.role === 'admin' ? '管理员' : '用户' }}</span></td>
              <td><span class="badge" :class="u.is_banned ? 'badge-danger' : 'badge-ok'">{{ u.is_banned ? '已封禁' : '正常' }}</span></td>
              <td class="mono">{{ u.entry_count || 0 }}</td>
              <td class="acts">
                <button class="btn btn-sm btn-ghost" @click="makeAdmin(u)">{{ u.role === 'admin' ? '降为用户' : '设为管理员' }}</button>
                <button class="btn btn-sm" :class="u.is_banned ? 'btn-primary' : 'btn-danger'" @click="toggleBan(u)">{{ u.is_banned ? '解封' : '封禁' }}</button>
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <!-- 分类 -->
      <section v-if="tab === 'taxonomy'">
        <div v-if="loading" class="muted">加载中…</div>
        <div v-else class="list">
          <div v-for="c in cats" :key="c.id" class="row card">
            <span class="name">{{ c.name }}</span>
            <span class="muted">sort: {{ c.sort }}</span>
            <button class="btn btn-sm btn-ghost">编辑</button>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.admin { padding: clamp(20px, 4vw, 40px) 0 80px; }
.head { display: flex; align-items: center; gap: 12px; margin-bottom: 24px; }
.title { font-size: var(--fs-xl); }
.tabs { display: flex; gap: 4px; margin-bottom: 24px; border-bottom: 1px solid var(--line); overflow-x: auto; }
.tab { padding: 10px 16px; font-size: var(--fs-sm); font-weight: 600; color: var(--ink-3); white-space: nowrap; }
.tab.on { color: var(--ink); border-bottom: 2px solid var(--accent); }
.list { display: flex; flex-direction: column; gap: 12px; }
.row { display: flex; gap: 16px; padding: 16px; align-items: center; }
.row .main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.row .top { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.row .name { font-weight: 600; }
.row .letter { font-size: var(--fs-sm); color: var(--ink-2); }
.row .author { font-size: var(--fs-xs); }
.row.hidden { opacity: 0.5; }
.acts { display: flex; gap: 8px; flex-shrink: 0; }
.table { width: 100%; border-collapse: collapse; font-size: var(--fs-sm); }
.table th, .table td { padding: 10px 12px; text-align: left; border-bottom: 1px solid var(--line); }
.table th { font-size: var(--fs-xs); color: var(--ink-3); font-weight: 600; }
.empty { text-align: center; padding: 48px; }
.muted { color: var(--ink-3); }
</style>
