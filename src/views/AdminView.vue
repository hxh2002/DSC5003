<script setup>
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AppIcon from '@/components/AppIcon.vue';
import EntryCover from '@/components/EntryCover.vue';
import UserAvatar from '@/components/UserAvatar.vue';
import EmptyState from '@/components/EmptyState.vue';
import CommentComposer from '@/components/entry/CommentComposer.vue';
import AdminTaxonomyPanel from '@/components/AdminTaxonomyPanel.vue';
import { useAuth } from '@/composables/useAuth.js';
import { useTaxonomy } from '@/composables/useTaxonomy.js';
import { toast } from '@/composables/useToast.js';
import { confirm } from '@/composables/useConfirm.js';
import { errorMessage } from '@/lib/errors.js';
import { supabase } from '@/lib/supabase.js';
import { pendingEntries, adminListUsers, reviewEntry, setFeatured, setUserBanned, setUserRole, setCommentHidden } from '@/services/admin.service.js';
import { deleteEntry, siteStats } from '@/services/entries.service.js';
import { editComment } from '@/services/interactions.service.js';
import { IDENTITY_LABELS } from '@/lib/constants.js';
import { formatRelative, formatDate, formatPrice, formatKm } from '@/lib/format.js';

const route = useRoute();
const router = useRouter();
const { user, refresh } = useAuth();
const taxonomy = useTaxonomy();
const tabs = [
  { key: 'review', label: '审核', icon: 'mail' },
  { key: 'entries', label: '条目', icon: 'list' },
  { key: 'comments', label: '评论', icon: 'chat' },
  { key: 'users', label: '用户', icon: 'user' },
  { key: 'taxonomy', label: '分类', icon: 'ticket' }
];
const tab = computed(() => tabs.some(t => t.key === route.params.tab) ? route.params.tab : 'review');
const statusLabels = { published: '已发布', pending: '审核中', rejected: '未通过' };
const stats = ref(null);
const figures = computed(() => [
  ['推荐信', stats.value?.entries], ['避雷帖', stats.value?.avoids], ['研究员', stats.value?.researchers], ['打分', stats.value?.ratings], ['评论', stats.value?.comments]
]);
const rows = ref([]);
const total = ref(0);
const loading = ref(true);
const moreLoading = ref(false);
const failure = ref('');
const query = ref('');
const statusFilter = ref('');
const kindFilter = ref('');
const hiddenOnly = ref(false);
const busy = ref(new Set());
const editingComment = ref(null);
const expanded = ref(new Set());
const users = ref([]);
const userPage = ref(0);
const quotas = reactive({});
const categories = ref([]);
const districts = ref([]);
const tags = ref([]);
const areas = computed(() => [...new Set(districts.value.map(d => d.area).filter(Boolean))]);
const filteredUsers = computed(() => {
  const q = query.value.trim().toLowerCase();
  return users.value.filter(u => !q || [u.display_name, u.email, u.invite_code].some(v => String(v || '').toLowerCase().includes(q)));
});
const userPages = computed(() => Math.max(1, Math.ceil(filteredUsers.value.length / 24)));
const visibleUsers = computed(() => filteredUsers.value.slice(userPage.value * 24, (userPage.value + 1) * 24));
let request = 0;
let searchTimer;

async function loadStats() {
  try { stats.value = await siteStats(); }
  catch (e) { toast.error(errorMessage(e)); }
}
async function loadTaxonomy() {
  const results = await Promise.all(['categories', 'districts', 'tags'].map(table => supabase.from(table).select('*').order('sort').order('id')));
  for (const result of results) if (result.error) throw result.error;
  categories.value = results[0].data || [];
  districts.value = results[1].data || [];
  tags.value = results[2].data || [];
  taxonomy.categories.value = categories.value;
  taxonomy.districts.value = districts.value;
  taxonomy.tags.value = tags.value;
}
async function reloadTaxonomy() {
  try { await loadTaxonomy(); } catch (e) { toast.error(errorMessage(e)); }
}
async function load(append = false) {
  const seq = ++request;
  const current = tab.value;
  append ? moreLoading.value = true : loading.value = true;
  failure.value = '';
  try {
    let data = [];
    let count = 0;
    if (current === 'review') {
      data = await pendingEntries(); count = data.length;
    } else if (current === 'entries' || current === 'comments') {
      const offset = append ? rows.value.length : 0;
      let qb = supabase.from(current === 'entries' ? 'entry_cards' : 'comment_feed').select('*', { count: 'exact' });
      const q = query.value.trim();
      if (current === 'entries') {
        if (q) qb = qb.ilike('search_text', `%${q}%`);
        if (statusFilter.value) qb = qb.eq('status', statusFilter.value);
        if (kindFilter.value) qb = qb.eq('kind', kindFilter.value);
        qb = qb.order('updated_at', { ascending: false });
      } else {
        if (q) qb = qb.ilike('body', `%${q}%`);
        if (hiddenOnly.value) qb = qb.eq('is_hidden', true);
        qb = qb.order('created_at', { ascending: false });
      }
      const result = await qb.order('id', { ascending: false }).range(offset, offset + 29);
      if (result.error) throw result.error;
      data = result.data || []; count = result.count || 0;
    } else if (current === 'users') {
      data = await adminListUsers();
    } else if (current === 'taxonomy') {
      await loadTaxonomy();
    }
    if (seq !== request) return;
    if (current === 'users') {
      users.value = data;
      for (const u of data) quotas[u.id] = u.invite_quota;
    } else {
      rows.value = append ? [...rows.value, ...data] : data;
      total.value = count;
      if (current === 'review' && stats.value) stats.value.pending = count;
    }
  } catch (e) {
    if (seq === request) failure.value = errorMessage(e);
  } finally {
    if (seq === request) { loading.value = false; moreLoading.value = false; }
  }
}
watch(tab, () => {
  clearTimeout(searchTimer);
  query.value = ''; statusFilter.value = ''; kindFilter.value = ''; hiddenOnly.value = false;
  rows.value = []; userPage.value = 0; expanded.value.clear(); editingComment.value = null;
  load();
});
watch(query, () => {
  userPage.value = 0;
  if (!['entries', 'comments'].includes(tab.value)) return;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => load(), 350);
});
watch([statusFilter, kindFilter, hiddenOnly], () => {
  if (['entries', 'comments'].includes(tab.value)) load();
});
onMounted(() => { loadStats(); load(); });
onUnmounted(() => { clearTimeout(searchTimer); request++; });

async function perform(key, action) {
  if (busy.value.has(key)) return false;
  busy.value.add(key);
  try { await action(); return true; }
  catch (e) { toast.error(errorMessage(e)); return false; }
  finally { busy.value.delete(key); }
}
async function changeStatus(entry, status, target) {
  if (status === entry.status) return;
  let reason = null;
  if (status === 'rejected') {
    const answer = await confirm({ title: `退回「${entry.name}」`, confirmText: '退回', danger: true, input: { placeholder: '退回原因', maxlength: 200 } });
    if (answer === false) { if (target) target.value = entry.status; return; }
    reason = String(answer).trim() || null;
  }
  const ok = await perform(entry.id, async () => {
    await reviewEntry(entry.id, status, reason);
    entry.status = status; entry.reject_reason = reason;
    if (status !== 'published' && entry.is_featured) {
      await setFeatured(entry.id, false); entry.is_featured = false;
    }
    if (tab.value === 'review') { rows.value = rows.value.filter(e => e.id !== entry.id); total.value = rows.value.length; }
    toast.success(status === 'published' ? `已通过「${entry.name}」` : `已设为${statusLabels[status]}`);
    loadStats();
  });
  if (!ok && target) target.value = entry.status;
}
async function toggleFeatured(entry) {
  if (entry.status !== 'published') return;
  await perform(entry.id, async () => {
    await setFeatured(entry.id, !entry.is_featured); entry.is_featured = !entry.is_featured;
    toast.success(entry.is_featured ? '已设为精选' : '已取消精选');
  });
}
async function removeEntry(entry) {
  if (!await confirm({ title: `删除「${entry.name}」`, message: '评分、评论与收藏将一并删除', confirmText: '删除', danger: true })) return;
  await perform(entry.id, async () => {
    await deleteEntry(entry.id); rows.value = rows.value.filter(e => e.id !== entry.id); total.value--;
    toast.success('已删除'); loadStats();
  });
}
async function saveCommentEdit(comment, body) {
  await perform(comment.id, async () => {
    await editComment(comment.id, body);
    comment.body = body.trim();
    comment.edited_at = new Date().toISOString();
    editingComment.value = null;
    toast.success('评论已更新');
  });
}
async function toggleHidden(comment) {
  await perform(comment.id, async () => {
    await setCommentHidden(comment.id, !comment.is_hidden); comment.is_hidden = !comment.is_hidden;
    if (hiddenOnly.value && !comment.is_hidden) { rows.value = rows.value.filter(c => c.id !== comment.id); total.value--; }
    toast.success(comment.is_hidden ? '已隐藏' : '已恢复'); loadStats();
  });
}
async function removeComment(comment) {
  if (!await confirm({ title: '删除评论', message: '回复将一并删除', confirmText: '删除', danger: true })) return;
  await perform(comment.id, async () => {
    const { error } = await supabase.from('comments').delete().eq('id', comment.id);
    if (error) throw error;
    toast.success('已删除'); await load(); loadStats();
  });
}
async function updateUser(u, type) {
  const self = u.id === user.value?.id;
  const role = u.role === 'admin' ? 'user' : 'admin';
  const banned = !u.is_banned;
  if (type === 'role') {
    if (!await confirm({ title: `${role === 'admin' ? '将' : '取消'}「${u.display_name}」${role === 'admin' ? '设为管理员' : '的管理员'}`, message: self && role === 'user' ? '你将失去后台权限' : '', confirmText: role === 'admin' ? '设为管理员' : '取消管理员', danger: role === 'user' })) return;
  } else if (banned && !await confirm({ title: `封禁「${u.display_name}」`, message: self ? '你将无法发布、评论与管理' : '将无法发布、打分和评论', confirmText: '封禁', danger: true })) return;
  await perform(u.id, async () => {
    if (type === 'role') { await setUserRole(u.id, role); u.role = role; }
    else { await setUserBanned(u.id, banned); u.is_banned = banned; }
    toast.success('已更新用户');
    if (self) {
      await refresh();
      if (u.role !== 'admin' || u.is_banned) await router.push('/');
    }
  });
}
async function saveQuota(u) {
  const quota = Number(quotas[u.id]);
  if (quotas[u.id] === '' || !Number.isInteger(quota) || quota < Number(u.invited_count || 0)) return toast.error('配额须为不低于已使用数量的非负整数');
  await perform(u.id, async () => {
    const { error } = await supabase.from('profiles').update({ invite_quota: quota }).eq('id', u.id);
    if (error) throw error;
    u.invite_quota = quota; toast.success('配额已更新');
    if (u.id === user.value?.id) await refresh();
  });
}
async function copyCode(code) {
  try { await navigator.clipboard.writeText(code); toast.success('已复制'); }
  catch { toast.error('复制失败'); }
}
function serial(id) { return `No.${String(id).padStart(3, '0')}`; }
function statusClass(status) { return { published: 'badge-ok', pending: 'badge-amber', rejected: 'badge-danger' }[status]; }
function toggleExpanded(id) { expanded.value.has(id) ? expanded.value.delete(id) : expanded.value.add(id); }
function photos(entry) { return [...new Set([entry.cover_url, ...(entry.photos || [])].filter(url => /^https?:\/\//i.test(url)))]; }
function facts(e) {
  return [
    ['品类', e.category_name], ['商圈', [e.area, e.district_name].filter(Boolean).join(' · ')], ['地址', e.address], ['人均', formatPrice(e.price)],
    ['驾车', [formatKm(e.drive_km), e.drive_min != null ? `${e.drive_min} 分钟` : ''].filter(Boolean).join(' · ')], ['直线', formatKm(e.straight_km)], ['营业', e.hours],
    ['方式', [e.dine_in && '到店', e.delivery && `外卖${e.delivery_spot ? ` · ${e.delivery_spot}` : ''}`].filter(Boolean).join(' / ')]
  ].filter(([, value]) => value);
}
</script>

<template>
  <div class="admin container">
    <header class="head">
      <div><p class="eyebrow">Administration</p><h1 class="title serif">管理后台</h1></div>
      <dl class="figures"><div v-for="[label, value] in figures" :key="label" class="fig"><dt>{{ label }}</dt><dd class="mono"><span v-if="stats">{{ value ?? '—' }}</span><span v-else class="skeleton fig-skel" /></dd></div></dl>
    </header>
    <div class="layout">
      <nav class="tabs" aria-label="管理">
        <RouterLink v-for="t in tabs" :key="t.key" :to="t.key === 'review' ? '/admin' : `/admin/${t.key}`" class="tab" :class="{ on: tab === t.key }" :aria-current="tab === t.key ? 'page' : undefined"><AppIcon :name="t.icon" :size="18" /><span>{{ t.label }}</span><span v-if="t.key === 'review' && stats?.pending" class="count mono">{{ stats.pending > 99 ? '99+' : stats.pending }}</span></RouterLink>
      </nav>
      <section class="content" :aria-busy="loading">
        <div v-if="tab === 'review'" class="bar"><h2 class="serif">待审核 <span v-if="!loading" class="muted small mono">{{ total }}</span></h2><button class="btn btn-sm btn-ghost" :disabled="loading" @click="load()"><AppIcon name="refresh" :size="15" />刷新</button></div>
        <div v-if="['entries', 'comments', 'users'].includes(tab)" class="filters">
          <label class="search" :class="{ 'user-search': tab === 'users' }"><AppIcon name="search" :size="18" /><input v-model="query" class="input" type="search" :placeholder="tab === 'entries' ? '店名、地址、标签' : tab === 'comments' ? '搜索评论内容' : '昵称、邮箱或邀请码'" :aria-label="tab === 'entries' ? '搜索条目' : tab === 'comments' ? '搜索评论' : '搜索用户'" /></label>
          <template v-if="tab === 'entries'">
            <div class="seg" role="group" aria-label="状态"><button v-for="[value, label] in [['','全部'], ...Object.entries(statusLabels)]" :key="value" class="chip" :aria-pressed="statusFilter === value" @click="statusFilter = value">{{ label }}</button></div>
            <div class="seg" role="group" aria-label="类型"><button v-for="[value, label] in [['','全部'],['recommend','推荐信'],['avoid','避雷帖']]" :key="value" class="chip" :aria-pressed="kindFilter === value" @click="kindFilter = value">{{ label }}</button></div>
          </template>
          <button v-if="tab === 'comments'" class="chip toggle" :aria-pressed="hiddenOnly" @click="hiddenOnly = !hiddenOnly"><AppIcon name="eye" :size="15" />仅看已隐藏</button>
          <span class="total mono">{{ loading ? '…' : tab === 'users' ? `${filteredUsers.length} 人` : `${total} 条` }}</span>
        </div>
        <div v-if="loading" class="loading-list"><div v-for="n in 3" :key="n" class="skeleton loading-card" /></div>
        <EmptyState v-else-if="failure" icon="warning" :title="failure"><button class="btn" @click="load()">重试</button></EmptyState>
        <template v-else-if="tab === 'review'">
          <EmptyState v-if="!rows.length" icon="mail" title="暂无待审核" />
          <div v-else class="review-list">
            <article v-for="e in rows" :key="e.id" class="rc card" :class="{ open: expanded.has(e.id), avoid: e.kind === 'avoid', busy: busy.has(e.id) }">
              <button class="rc-head" :aria-expanded="expanded.has(e.id)" @click="toggleExpanded(e.id)"><span class="thumb"><EntryCover :entry="e" ratio="1 / 1" :show-serial="false" /></span><span class="rc-main"><span class="rc-top"><span class="mono serial">{{ serial(e.id) }}</span><span v-if="e.kind === 'avoid'" class="badge badge-danger">避雷</span><span v-if="e.category_name" class="badge">{{ e.category_name }}</span></span><span class="rc-name serif">{{ e.name }}</span><span class="rc-author"><UserAvatar :src="e.author_avatar" :name="e.author_name || '匿名'" :size="20" /><span>{{ e.author_name || '匿名' }}</span><span class="muted">· {{ formatDate(e.updated_at || e.created_at) }}</span></span></span><span class="caret" aria-hidden="true" /></button>
              <div v-if="expanded.has(e.id)" class="rc-content">
                <dl v-if="facts(e).length" class="facts"><template v-for="[label, value] in facts(e)" :key="label"><dt>{{ label }}</dt><dd>{{ value }}</dd></template></dl>
                <ul v-if="e.tag_names?.length" class="tags"><li v-for="tagName in e.tag_names" :key="tagName" class="chip chip-sm">{{ tagName }}</li></ul>
                <blockquote v-if="e.letter" class="letter serif">{{ e.letter }}</blockquote><p v-if="e.tips" class="tips"><span class="eyebrow">备注</span>{{ e.tips }}</p>
                <div v-if="photos(e).length" class="photos"><a v-for="(photo, index) in photos(e)" :key="photo" :href="photo" target="_blank" rel="noopener noreferrer" class="photo"><img :src="photo" alt="条目照片" loading="lazy" /><span v-if="index === 0" class="cover-tag">封面</span></a></div>
                <p v-if="!facts(e).length && !e.letter && !photos(e).length" class="muted small">仅店名</p>
              </div>
              <footer class="rc-actions"><RouterLink :to="`/entry/${e.id}`" class="btn btn-sm btn-ghost btn-icon" aria-label="查看" target="_blank" rel="noopener"><AppIcon name="eye" :size="16" /></RouterLink><RouterLink :to="`/entry/${e.id}/edit`" class="btn btn-sm btn-ghost"><AppIcon name="edit" :size="15" />编辑</RouterLink><span class="spacer" /><button class="btn btn-sm btn-danger" :disabled="busy.has(e.id)" @click="changeStatus(e, 'rejected')">退回</button><button class="btn btn-sm btn-primary approve" :disabled="busy.has(e.id)" @click="changeStatus(e, 'published')"><AppIcon name="check" :size="15" />通过</button></footer>
            </article>
          </div>
        </template>
        <template v-else-if="tab === 'entries'">
          <EmptyState v-if="!rows.length" icon="search" title="没有匹配的条目" />
          <template v-else>
            <div class="table-wrap card desktop-entries"><table class="table"><thead><tr><th class="c-no">编号</th><th>条目</th><th>作者</th><th>状态</th><th class="c-feat">精选</th><th>更新</th><th aria-label="操作" /></tr></thead><tbody><tr v-for="e in rows" :key="e.id" :class="{ busy: busy.has(e.id) }"><td class="mono c-no">{{ serial(e.id) }}</td><td><RouterLink :to="`/entry/${e.id}`" class="name-cell"><span class="mini"><EntryCover :entry="e" ratio="1 / 1" :show-serial="false" /></span><span class="name-text"><strong>{{ e.name }}</strong><small class="muted"><span v-if="e.kind === 'avoid'" class="avoid-tag">避雷</span>{{ [e.category_name, e.district_name].filter(Boolean).join(' · ') }}</small></span></RouterLink></td><td class="c-author">{{ e.author_name || '—' }}</td><td><select class="select status-select" :class="e.status" :value="e.status" :disabled="busy.has(e.id)" aria-label="状态" @change="changeStatus(e, $event.target.value, $event.target)"><option v-for="(label, value) in statusLabels" :key="value" :value="value">{{ label }}</option></select></td><td class="c-feat"><button class="feat" :class="{ on: e.is_featured }" :disabled="e.status !== 'published' || busy.has(e.id)" :aria-pressed="!!e.is_featured" aria-label="精选" @click="toggleFeatured(e)"><AppIcon name="star" :size="18" /></button></td><td class="mono muted c-date">{{ formatDate(e.updated_at) }}</td><td class="c-act"><RouterLink :to="`/entry/${e.id}/edit`" class="btn btn-sm btn-ghost btn-icon" aria-label="编辑"><AppIcon name="edit" :size="16" /></RouterLink><button class="btn btn-sm btn-ghost btn-icon del" aria-label="删除" :disabled="busy.has(e.id)" @click="removeEntry(e)"><AppIcon name="trash" :size="16" /></button></td></tr></tbody></table></div>
            <ul class="entry-cards"><li v-for="e in rows" :key="e.id" class="ecard card" :class="{ busy: busy.has(e.id) }"><RouterLink :to="`/entry/${e.id}`" class="ecard-top"><span class="mini lg"><EntryCover :entry="e" ratio="1 / 1" :show-serial="false" /></span><span class="name-text"><span class="rc-top"><span class="mono muted serial">{{ serial(e.id) }}</span><span class="badge" :class="statusClass(e.status)">{{ statusLabels[e.status] }}</span><span v-if="e.kind === 'avoid'" class="badge badge-danger">避雷</span><span v-if="e.is_featured" class="badge badge-accent">精选</span></span><strong>{{ e.name }}</strong><small class="muted">{{ [e.author_name, formatDate(e.updated_at)].filter(Boolean).join(' · ') }}</small></span></RouterLink><div class="ecard-actions"><select class="select status-select" :class="e.status" :value="e.status" :disabled="busy.has(e.id)" aria-label="状态" @change="changeStatus(e, $event.target.value, $event.target)"><option v-for="(label, value) in statusLabels" :key="value" :value="value">{{ label }}</option></select><button class="feat" :class="{ on: e.is_featured }" :disabled="e.status !== 'published' || busy.has(e.id)" :aria-pressed="!!e.is_featured" aria-label="精选" @click="toggleFeatured(e)"><AppIcon name="star" :size="18" /></button><span class="spacer" /><RouterLink :to="`/entry/${e.id}/edit`" class="btn btn-ghost btn-icon" aria-label="编辑"><AppIcon name="edit" :size="17" /></RouterLink><button class="btn btn-ghost btn-icon del" aria-label="删除" :disabled="busy.has(e.id)" @click="removeEntry(e)"><AppIcon name="trash" :size="17" /></button></div></li></ul>
          </template>
        </template>
        <template v-else-if="tab === 'comments'">
          <EmptyState v-if="!rows.length" icon="chat" :title="hiddenOnly ? '没有已隐藏的评论' : '没有匹配的评论'" />
          <ul v-else class="comment-list">
            <li v-for="c in rows" :key="c.id" class="cm card" :class="{ hidden: c.is_hidden, busy: busy.has(c.id) }">
              <div class="cm-head"><RouterLink :to="`/u/${c.user_id}`" class="who"><UserAvatar :src="c.author_avatar" :name="c.author_name" :size="28" /><strong>{{ c.author_name }}</strong></RouterLink><span v-if="c.author_role === 'admin'" class="badge badge-accent">管理员</span><span v-if="c.parent_id" class="badge">回复</span><span v-if="c.is_hidden" class="badge badge-danger">已隐藏</span><span v-if="c.edited_at" class="badge">已编辑</span><span class="spacer" /><span class="mono muted time">{{ formatRelative(c.created_at) }}</span></div>
              <CommentComposer v-if="editingComment === c.id" compact cancelable submit-text="保存修改" :initial="c.body" :busy="busy.has(c.id)" class="cm-editor" @submit="body => saveCommentEdit(c, body)" @cancel="editingComment = null" />
              <p v-else class="body">{{ c.body }}</p>
              <div class="cm-foot"><RouterLink :to="`/entry/${c.entry_id}`" class="entry-link" :class="{ avoid: c.entry_kind === 'avoid' }"><AppIcon :name="c.entry_kind === 'avoid' ? 'warning' : 'mail'" :size="14" /><span>{{ c.entry_name }}</span></RouterLink><span v-if="c.like_count" class="muted likes mono"><AppIcon name="heart" :size="13" />{{ c.like_count }}</span><span class="spacer" /><button v-if="editingComment !== c.id" class="btn btn-sm" :disabled="busy.has(c.id)" @click="editingComment = c.id"><AppIcon name="edit" :size="15" />编辑</button><button class="btn btn-sm" :disabled="busy.has(c.id)" @click="toggleHidden(c)"><AppIcon name="eye" :size="15" />{{ c.is_hidden ? '恢复' : '隐藏' }}</button><button class="btn btn-sm btn-ghost btn-icon del" aria-label="删除" :disabled="busy.has(c.id)" @click="removeComment(c)"><AppIcon name="trash" :size="16" /></button></div>
            </li>
          </ul>
        </template>
        <template v-else-if="tab === 'users'">
          <EmptyState v-if="!filteredUsers.length" icon="user" title="没有匹配的用户" />
          <ul v-else class="user-list"><li v-for="u in visibleUsers" :key="u.id" class="ucard card" :class="{ banned: u.is_banned, busy: busy.has(u.id) }"><div class="u-head"><RouterLink :to="`/u/${u.id}`"><UserAvatar :src="u.avatar_url" :name="u.display_name" :size="44" /></RouterLink><div class="u-id"><div class="u-name"><RouterLink :to="`/u/${u.id}`"><strong>{{ u.display_name }}</strong></RouterLink><span v-if="u.id === user?.id" class="badge">我</span><span v-if="u.role === 'admin'" class="badge badge-accent"><AppIcon name="shield" :size="11" />管理员</span><span v-if="u.is_banned" class="badge badge-danger">已封禁</span></div><span class="u-email muted">{{ u.email }}</span></div></div><dl class="u-meta"><div v-if="u.identity"><dt>身份</dt><dd>{{ IDENTITY_LABELS[u.identity] || u.identity }}</dd></div><div><dt>加入</dt><dd class="mono">{{ formatDate(u.created_at) }}</dd></div><div><dt>最近登录</dt><dd class="mono">{{ u.last_sign_in_at ? formatRelative(u.last_sign_in_at) : '—' }}</dd></div><div><dt>邀请人</dt><dd>{{ u.invited_by_name || '—' }}</dd></div></dl><div class="u-counts mono"><span><b>{{ u.entry_count || 0 }}</b> 投稿</span><span><b>{{ u.rating_count || 0 }}</b> 打分</span><span><b>{{ u.comment_count || 0 }}</b> 评论</span></div><div class="u-invite"><button class="code mono" :aria-label="`复制邀请码 ${u.invite_code}`" :disabled="!u.invite_code" @click="copyCode(u.invite_code)"><AppIcon name="ticket" :size="14" />{{ u.invite_code || '—' }}</button><span class="used mono">{{ u.invited_count || 0 }} /</span><input v-model.number="quotas[u.id]" class="input quota mono" type="number" inputmode="numeric" :min="u.invited_count || 0" step="1" aria-label="邀请配额" :disabled="busy.has(u.id)" @keydown.enter="saveQuota(u)" /><button v-if="quotas[u.id] !== u.invite_quota" class="btn btn-sm btn-ink" :disabled="busy.has(u.id)" @click="saveQuota(u)">保存</button></div><div class="u-actions"><button class="btn btn-sm" :disabled="busy.has(u.id)" @click="updateUser(u, 'role')"><AppIcon name="shield" :size="15" />{{ u.role === 'admin' ? '取消管理员' : '设为管理员' }}</button><button class="btn btn-sm" :class="u.is_banned ? '' : 'btn-danger'" :disabled="busy.has(u.id)" @click="updateUser(u, 'ban')"><AppIcon :name="u.is_banned ? 'check' : 'lock'" :size="15" />{{ u.is_banned ? '解封' : '封禁' }}</button></div></li></ul>
          <nav v-if="userPages > 1" class="pager" aria-label="分页"><button class="btn btn-icon" aria-label="上一页" :disabled="!userPage" @click="userPage--"><span class="arrow l" /></button><span class="mono">{{ userPage + 1 }} / {{ userPages }}</span><button class="btn btn-icon" aria-label="下一页" :disabled="userPage >= userPages - 1" @click="userPage++"><span class="arrow r" /></button></nav>
        </template>
        <div v-else-if="tab === 'taxonomy'" class="taxonomy"><AdminTaxonomyPanel table="categories" title="品类" :items="categories" @changed="reloadTaxonomy" /><AdminTaxonomyPanel table="districts" title="商圈" :items="districts" :areas="areas" @changed="reloadTaxonomy" /><AdminTaxonomyPanel table="tags" title="标签" :items="tags" @changed="reloadTaxonomy" /></div>
        <div v-if="!loading && !failure && ['entries', 'comments'].includes(tab) && rows.length < total" class="more"><button class="btn" :disabled="moreLoading" @click="load(true)">{{ moreLoading ? '加载中…' : '加载更多' }}</button></div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.admin{padding-top:clamp(20px,4vw,40px);padding-bottom:56px}.head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:20px 32px;margin-bottom:clamp(20px,3vw,32px)}.title{font-size:var(--fs-2xl);margin-top:4px}.figures{display:flex;flex-wrap:wrap;gap:0;margin:0;background:var(--surface);border:1px solid var(--line);border-radius:var(--radius-md);overflow:hidden}.fig{display:flex;flex-direction:column;gap:2px;min-width:84px;padding:10px 16px}.fig+.fig{border-left:1px solid var(--line)}.fig dt{color:var(--ink-3);font-size:11px}.fig dd{font-size:var(--fs-lg);margin:0;font-weight:600;line-height:1.3}.fig-skel{display:inline-block;vertical-align:middle;width:36px;height:20px}.layout{display:grid;grid-template-columns:200px minmax(0,1fr);align-items:start;gap:clamp(20px,3vw,40px)}.tabs{display:flex;flex-direction:column;gap:4px;position:sticky;top:calc(var(--nav-h) + 24px)}.tab{display:flex;align-items:center;gap:10px;position:relative;min-height:44px;padding:0 14px;font-size:var(--fs-sm);font-weight:600;color:var(--ink-2);border-radius:var(--radius-sm);transition:background-color var(--dur-fast),color var(--dur-fast)}.tab:hover{background:var(--surface-2);color:var(--ink)}.tab.on{background:var(--surface);color:var(--ink);box-shadow:var(--shadow-1);outline:1px solid var(--line);outline-offset:-1px}.tab.on:before{content:'';position:absolute;left:0;top:10px;bottom:10px;width:3px;background:var(--accent);border-radius:0 3px 3px 0}.tab.on svg{color:var(--accent)}.count{margin-left:auto;min-width:22px;height:20px;padding:0 6px;font-size:11px;line-height:20px;text-align:center;color:var(--accent-contrast);background:var(--accent);border-radius:var(--radius-pill)}.content{min-width:0}.muted{color:var(--ink-3)}.small{font-size:var(--fs-sm);font-weight:400}.spacer{flex:1;min-width:0}.bar{display:flex;align-items:center;justify-content:space-between;margin-bottom:16px}.bar h2{font-size:var(--fs-lg)}.bar .small{margin-left:6px}.loading-list{display:flex;flex-direction:column;gap:14px}.loading-card{height:150px;border-radius:var(--radius-lg)}.busy{opacity:.6}.filters{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;margin-bottom:16px}.search{display:flex;position:relative;align-items:center;flex:240px;color:var(--ink-3)}.search svg{position:absolute;left:12px;pointer-events:none}.search .input{padding-left:38px;width:100%}.user-search{max-width:460px}.seg{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}.seg .chip{height:36px}.toggle{height:40px}.total{margin-left:auto;font-size:var(--fs-xs);color:var(--ink-3)}.review-list{display:flex;flex-direction:column;gap:14px}.rc{overflow:hidden;transition:box-shadow var(--dur),border-color var(--dur)}.rc.open{box-shadow:var(--shadow-2);border-color:var(--line-strong)}.rc-head{display:flex;align-items:center;gap:14px;width:100%;padding:14px 16px;text-align:left;background:transparent;border:0;color:inherit}.thumb{flex-shrink:0;width:64px;height:64px;overflow:hidden;border-radius:var(--radius-md)}.thumb :deep(.glyph span){font-size:44px}.rc-main{flex:1;min-width:0}.rc-top{display:flex;align-items:center;flex-wrap:wrap;gap:6px}.serial{font-size:11px;color:var(--ink-3)}.rc-name{display:block;font-size:var(--fs-md);white-space:nowrap;text-overflow:ellipsis;overflow:hidden;margin-top:2px}.avoid .rc-name{color:var(--danger)}.rc-author{display:flex;align-items:center;gap:6px;margin-top:4px;font-size:var(--fs-xs);color:var(--ink-2)}.caret{width:9px;height:9px;flex-shrink:0;margin-right:6px;border-right:1.6px solid var(--ink-3);border-bottom:1.6px solid var(--ink-3);transform:translateY(-2px) rotate(45deg);transition:transform var(--dur)}.open .caret{transform:translateY(2px) rotate(-135deg)}.rc-content{display:flex;flex-direction:column;gap:14px;border-top:1px dashed var(--line);padding:16px}.facts{display:grid;grid-template-columns:auto 1fr;gap:6px 16px;margin:0;font-size:var(--fs-sm)}.facts dt{color:var(--ink-3);font-family:var(--font-mono);font-size:var(--fs-xs);padding-top:2px}.facts dd{margin:0;word-break:break-word}.tags{display:flex;flex-wrap:wrap;gap:6px;margin:0;padding:0;list-style:none}.letter{margin:0;padding:12px 16px;white-space:pre-wrap;word-break:break-word;line-height:1.8;border-left:3px solid var(--accent);border-radius:0 var(--radius-sm) var(--radius-sm) 0;background:var(--bg-elev)}.tips{display:flex;gap:10px;font-size:var(--fs-sm);color:var(--ink-2);white-space:pre-wrap}.tips .eyebrow{flex-shrink:0;padding-top:2px}.photos{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px}.photo{position:relative;aspect-ratio:1;border-radius:var(--radius-sm);background:var(--surface-2);overflow:hidden}.photo img{width:100%;height:100%;object-fit:cover}.cover-tag{position:absolute;bottom:4px;left:4px;border-radius:var(--radius-xs);background:var(--accent);color:var(--accent-contrast);font-size:10px;padding:0 6px}.rc-actions{display:flex;align-items:center;gap:8px;padding:10px 12px 10px 8px;border-top:1px solid var(--line);background:var(--bg-elev)}.rc-actions .btn{height:40px}.rc-actions .btn-icon{width:40px}.approve{min-width:88px}.table-wrap{overflow-x:auto}.table{width:100%;border-collapse:collapse;font-size:var(--fs-sm)}.table th{padding:12px;text-align:left;font-family:var(--font-mono);font-size:11px;letter-spacing:.08em;font-weight:400;color:var(--ink-3);border-bottom:1px solid var(--line);white-space:nowrap}.table td{padding:10px 12px;border-bottom:1px solid var(--line);vertical-align:middle}.table tbody tr:last-child td{border-bottom:0}.table tbody tr:hover{background:var(--bg-elev)}.c-no{width:72px;font-size:var(--fs-xs);color:var(--ink-3);white-space:nowrap}.table .c-feat{text-align:center;width:56px}.c-date{font-size:var(--fs-xs);white-space:nowrap}.c-author{max-width:120px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--ink-2)}.c-act{white-space:nowrap;text-align:right;width:92px}.name-cell,.ecard-top{display:flex;align-items:center;gap:12px;min-width:0}.mini{flex-shrink:0;width:40px;height:40px;overflow:hidden;border-radius:var(--radius-sm)}.mini.lg{width:56px;height:56px}.mini :deep(.glyph span){font-size:30px}.name-text{display:flex;flex-direction:column;gap:2px;min-width:0}.name-text strong{font-weight:600;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}.name-cell:hover strong{color:var(--accent)}.name-text small{font-size:var(--fs-xs);white-space:nowrap;text-overflow:ellipsis;overflow:hidden}.avoid-tag{color:var(--danger);margin-right:6px;font-weight:600}.status-select{width:auto;min-width:104px;min-height:36px;font-size:var(--fs-sm);border-radius:var(--radius-pill);padding:4px 32px 4px 12px}.status-select.published{background-color:var(--ok-soft);color:var(--ok);border-color:transparent}.status-select.pending{background-color:var(--amber-soft);color:var(--amber);border-color:transparent}.status-select.rejected{background-color:var(--danger-soft);color:var(--danger);border-color:transparent}.feat{display:inline-grid;place-items:center;width:40px;height:40px;background:transparent;border:0;border-radius:50%;color:var(--ink-3);transition:color var(--dur-fast),transform var(--dur)}.feat:hover:not(:disabled){background:var(--surface-2)}.feat.on{color:var(--star);transform:scale(1.08)}.feat.on :deep(path){fill:currentColor}.feat:disabled{opacity:.3;cursor:default}.del:hover{color:var(--danger)}.entry-cards{display:none;flex-direction:column;gap:10px;list-style:none;margin:0;padding:0}.ecard{padding:12px}.ecard-actions{display:flex;align-items:center;gap:6px;border-top:1px dashed var(--line);margin-top:10px;padding-top:10px}.comment-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,380px),1fr));gap:12px;list-style:none;margin:0;padding:0}.cm{display:flex;flex-direction:column;gap:10px;padding:14px 16px 12px}.cm.hidden,.ucard.banned{background:var(--bg-elev);border-style:dashed}.cm.hidden .body{color:var(--ink-3)}.cm-head{display:flex;align-items:center;flex-wrap:wrap;gap:6px}.who{display:inline-flex;align-items:center;gap:8px;min-width:0;margin-right:2px;font-size:var(--fs-sm)}.who strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.time{font-size:11px}.body{font-size:var(--fs-sm);white-space:pre-wrap;word-break:break-word;line-height:1.7}.cm-foot{display:flex;align-items:center;gap:8px;border-top:1px dashed var(--line);padding-top:10px}.entry-link{display:inline-flex;align-items:center;gap:5px;min-width:0;font-size:var(--fs-xs);color:var(--ink-2)}.entry-link span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.entry-link:hover{color:var(--accent)}.entry-link.avoid{color:var(--danger)}.likes{display:inline-flex;align-items:center;gap:3px;font-size:var(--fs-xs)}.cm-foot .btn{height:36px;flex-shrink:0}.cm-foot .btn-icon{width:36px}.user-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:12px;list-style:none;margin:0;padding:0}.ucard{display:flex;flex-direction:column;gap:12px;padding:16px}.u-head{display:flex;align-items:center;gap:12px;min-width:0}.u-id{display:flex;flex-direction:column;min-width:0}.u-name{display:flex;flex-wrap:wrap;align-items:center;gap:6px}.u-name strong{font-size:var(--fs-base);overflow-wrap:anywhere}.u-email{font-size:var(--fs-xs);overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.u-meta{display:grid;grid-template-columns:1fr 1fr;gap:6px 12px;margin:0;font-size:var(--fs-xs)}.u-meta div{display:flex;gap:6px;min-width:0}.u-meta dt{flex-shrink:0;color:var(--ink-3)}.u-meta dd{margin:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.u-counts{display:flex;gap:16px;font-size:var(--fs-xs);color:var(--ink-3)}.u-counts b{font-size:var(--fs-sm);color:var(--ink)}.u-invite{display:flex;align-items:center;gap:8px;padding:8px 10px;background:var(--surface-2);border-radius:var(--radius-sm)}.code{display:inline-flex;align-items:center;gap:6px;margin-right:auto;padding:0 8px;height:32px;border:1px dashed var(--line-strong);border-radius:var(--radius-xs);background:var(--surface);font-size:var(--fs-xs);letter-spacing:.08em;color:var(--ink-2)}.code:hover{border-color:var(--ink-3)}.used{font-size:var(--fs-sm);color:var(--ink-3);white-space:nowrap}.quota{width:72px;min-width:48px;min-height:36px;padding:4px 8px;text-align:center;font-size:var(--fs-sm)}.u-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:auto;padding-top:12px;border-top:1px dashed var(--line)}.u-actions .btn{flex:1;height:40px;white-space:nowrap}.pager{display:flex;justify-content:center;align-items:center;gap:16px;margin-top:20px;font-size:var(--fs-sm)}.arrow{width:9px;height:9px;border-bottom:1.8px solid;border-left:1.8px solid}.arrow.l{transform:translate(2px) rotate(45deg)}.arrow.r{transform:translate(-2px) rotate(-135deg)}.taxonomy{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));align-items:start;gap:16px}.more{display:flex;justify-content:center;margin-top:20px}
@media(max-width:899px){.head{align-items:flex-start}.figures{width:100%;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.fig{flex:1 0 auto;min-width:72px;padding:8px 12px}.layout{grid-template-columns:minmax(0,1fr);gap:16px}.tabs{position:static;flex-direction:row;gap:6px;overflow-x:auto;scrollbar-width:none;margin-inline:calc(-1 * clamp(16px,4vw,40px));padding:2px clamp(16px,4vw,40px) 10px;border-bottom:1px solid var(--line)}.tabs::-webkit-scrollbar{display:none}.tab{flex-shrink:0;min-height:40px;padding:0 14px;border-radius:var(--radius-pill);background:var(--surface);border:1px solid var(--line)}.tab.on{background:var(--ink);color:var(--ink-inverse);border-color:var(--ink);outline:0}.tab.on:before{display:none}.tab.on svg{color:inherit}.count{margin-left:2px}.desktop-entries{display:none}.entry-cards{display:flex}}
</style>
