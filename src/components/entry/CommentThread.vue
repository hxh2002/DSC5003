<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import AppIcon from '@/components/AppIcon.vue';
import EmptyState from '@/components/EmptyState.vue';
import CommentItem from './CommentItem.vue';
import CommentComposer from './CommentComposer.vue';
import { useAuth } from '@/composables/useAuth.js';
import { toast } from '@/composables/useToast.js';
import { confirm } from '@/composables/useConfirm.js';
import { errorMessage } from '@/lib/errors.js';
import { addComment, deleteComment, editComment, listComments, setCommentLike } from '@/services/interactions.service.js';
import { setCommentHidden } from '@/services/admin.service.js';

const props = defineProps({
  entryId: { type: Number, required: true },
  entryAuthorId: String,
  open: { type: Boolean, default: true }
});
const emit = defineEmits(['count']);

const route = useRoute();
const { user, account, isLoggedIn, isAdmin, isBanned } = useAuth();
const meId = computed(() => user.value?.id || null);
const canPost = computed(() => isLoggedIn.value && !isBanned.value && props.open);

const comments = ref([]);
const loading = ref(true);
const error = ref('');
const posting = ref(false);
const busyId = ref(null);
const replying = ref(null); // { rootId, parentId, name }
const order = ref('new');
const composer = ref(null);

let loadSeq = 0;
async function load() {
  const my = ++loadSeq;
  loading.value = true;
  error.value = '';
  try {
    const rows = await listComments(props.entryId);
    if (my === loadSeq) comments.value = rows;
  } catch (e) {
    if (my === loadSeq) error.value = errorMessage(e);
  } finally {
    if (my === loadSeq) loading.value = false;
  }
}
onMounted(load);
watch(() => props.entryId, load);
watch(meId, (a, b) => { if (a !== b) load(); });

const byId = computed(() => new Map(comments.value.map((c) => [c.id, c])));
function rootOf(c) {
  let cur = c;
  const seen = new Set();
  while (cur.parent_id && byId.value.has(cur.parent_id) && !seen.has(cur.id)) {
    seen.add(cur.id);
    cur = byId.value.get(cur.parent_id);
  }
  return cur;
}
const threads = computed(() => {
  const roots = [];
  const children = new Map();
  for (const c of comments.value) {
    const root = rootOf(c);
    if (root.id === c.id) roots.push(c);
    else {
      if (!children.has(root.id)) children.set(root.id, []);
      children.get(root.id).push(c);
    }
  }
  roots.sort((a, b) => (order.value === 'new' ? -1 : 1) * (new Date(a.created_at) - new Date(b.created_at)));
  return roots.map((r) => ({ root: r, replies: children.get(r.id) || [] }));
});
const visibleCount = computed(() => comments.value.filter((c) => !c.is_hidden).length);
watch(visibleCount, (n) => emit('count', n));

const replyTarget = (c) => (c.parent_id && byId.value.get(c.parent_id) && rootOf(c).id !== c.parent_id ? byId.value.get(c.parent_id) : null);

function requireLogin(action) {
  if (isLoggedIn.value) return true;
  toast.info(`登录后可${action}`);
  return false;
}

async function post(body) {
  if (!canPost.value) return;
  posting.value = true;
  try {
    await addComment(props.entryId, meId.value, body, replying.value?.parentId ?? null);
    composer.value?.clear();
    replying.value = null;
    await load();
    toast.success('已发布');
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    posting.value = false;
  }
}

const liking = new Set();
async function like(c) {
  if (!requireLogin('点赞')) return;
  if (isBanned.value) return toast.error('账号已被限制');
  if (liking.has(c.id)) return;
  liking.add(c.id);
  const next = !c.liked_by_me;
  c.liked_by_me = next;
  c.like_count += next ? 1 : -1;
  try {
    await setCommentLike(c.id, meId.value, next);
  } catch (e) {
    c.liked_by_me = !next;
    c.like_count += next ? -1 : 1;
    toast.error(errorMessage(e));
  } finally {
    liking.delete(c.id);
  }
}

function startReply(c) {
  if (!requireLogin('回复')) return;
  const root = rootOf(c);
  replying.value = replying.value?.parentId === c.id ? null : { rootId: root.id, parentId: c.id, name: c.author_name };
}

async function edit(c, body, done) {
  if (!isAdmin.value && (isBanned.value || c.user_id !== meId.value)) return;
  busyId.value = c.id;
  try {
    await editComment(c.id, body);
    c.body = body.trim();
    c.edited_at = new Date().toISOString();
    done();
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    busyId.value = null;
  }
}

async function remove(c) {
  const ok = await confirm({ title: '删除这条评论？', message: '回复也会一并删除', confirmText: '删除', danger: true });
  if (!ok) return;
  try {
    await deleteComment(c.id);
    const doomed = new Set([c.id]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const x of comments.value) if (x.parent_id && doomed.has(x.parent_id) && !doomed.has(x.id)) { doomed.add(x.id); grew = true; }
    }
    comments.value = comments.value.filter((x) => !doomed.has(x.id));
    toast.success('已删除');
  } catch (e) {
    toast.error(errorMessage(e));
  }
}

async function hide(c, hidden) {
  try {
    await setCommentHidden(c.id, hidden);
    c.is_hidden = hidden;
    toast.success(hidden ? '已隐藏' : '已恢复');
  } catch (e) {
    toast.error(errorMessage(e));
  }
}

function focusComposer() {
  replying.value = null;
  composer.value?.focus();
}
defineExpose({ focusComposer });
</script>

<template>
  <section id="comments" class="thread">
    <header class="thread-head">
      <h2 class="serif">讨论 <span class="mono count">{{ visibleCount }}</span></h2>
      <div v-if="threads.length > 1" class="order" role="group" aria-label="排序">
        <button type="button" :aria-pressed="order === 'new'" @click="order = 'new'">最新</button>
        <button type="button" :aria-pressed="order === 'old'" @click="order = 'old'">最早</button>
      </div>
    </header>

    <div class="compose-slot">
      <CommentComposer
        v-if="canPost"
        ref="composer"
        :avatar="account?.avatar_url"
        :name="account?.display_name"
        :busy="posting && !replying"
        @submit="post"
      />
      <div v-else-if="!open" class="gate"><AppIcon name="clock" :size="16" />审核通过后开放评论</div>
      <div v-else-if="!isLoggedIn" class="gate">
        <AppIcon name="chat" :size="16" />登录后参与讨论
        <span class="spacer" />
        <RouterLink :to="{ path: '/login', query: { redirect: route.fullPath } }" class="btn btn-sm btn-ink">登录</RouterLink>
      </div>
      <div v-else-if="isBanned" class="gate"><AppIcon name="lock" :size="16" />账号已被限制</div>
    </div>

    <div v-if="loading" class="skel-list">
      <div v-for="i in 3" :key="i" class="skel-row">
        <div class="skeleton" style="width: 36px; height: 36px; border-radius: 50%" />
        <div class="skel-lines">
          <div class="skeleton" style="height: 12px; width: 30%" />
          <div class="skeleton" style="height: 14px; width: 90%" />
          <div class="skeleton" style="height: 14px; width: 60%" />
        </div>
      </div>
    </div>
    <EmptyState v-else-if="error" icon="refresh" title="评论加载失败">
      <button class="btn btn-sm" @click="load">重试</button>
    </EmptyState>
    <EmptyState v-else-if="!threads.length" icon="chat" title="还没有人说话" />

    <TransitionGroup v-else tag="div" name="list" class="list">
      <CommentItem
        v-for="t in threads"
        :key="t.root.id"
        :comment="t.root"
        :me-id="meId"
        :is-admin="isAdmin"
        :can-reply="canPost"
        :entry-author-id="entryAuthorId"
        :busy="busyId === t.root.id"
        class="root"
        @like="like(t.root)"
        @reply="startReply(t.root)"
        @edit="(b, done) => edit(t.root, b, done)"
        @delete="remove(t.root)"
        @hide="(h) => hide(t.root, h)"
      >
        <div v-if="t.replies.length || replying?.rootId === t.root.id" class="replies">
          <CommentItem
            v-for="r in t.replies"
            :key="r.id"
            :comment="r"
            :me-id="meId"
            :is-admin="isAdmin"
            :can-reply="canPost"
            :entry-author-id="entryAuthorId"
            :busy="busyId === r.id"
            is-reply
            :reply-to="replyTarget(r)?.author_name"
            @like="like(r)"
            @reply="startReply(r)"
            @edit="(b, done) => edit(r, b, done)"
            @delete="remove(r)"
            @hide="(h) => hide(r, h)"
          />
          <Transition name="fade">
            <CommentComposer
              v-if="replying?.rootId === t.root.id"
              :key="replying.parentId"
              compact
              cancelable
              submit-text="回复"
              :placeholder="`回复 @${replying.name}`"
              :busy="posting"
              class="reply-composer"
              @submit="post"
              @cancel="replying = null"
            />
          </Transition>
        </div>
      </CommentItem>
    </TransitionGroup>
  </section>
</template>

<style scoped>
.thread-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--line);
}
.thread-head h2 {
  font-size: var(--fs-xl);
}
.count {
  font-size: var(--fs-md);
  color: var(--ink-3);
  font-weight: 400;
}
.order {
  display: flex;
  padding: 2px;
  border-radius: var(--radius-pill);
  background: var(--surface-2);
}
.order button {
  height: 32px;
  padding: 0 12px;
  border: 0;
  border-radius: var(--radius-pill);
  background: none;
  font-size: var(--fs-xs);
  font-weight: 600;
  color: var(--ink-3);
}
.order button[aria-pressed='true'] {
  background: var(--surface);
  color: var(--ink);
  box-shadow: var(--shadow-1);
}
.compose-slot {
  padding: 18px 0 6px;
}
.gate {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 52px;
  padding: 8px 14px;
  border: 1px dashed var(--line-strong);
  border-radius: var(--radius-md);
  font-size: var(--fs-sm);
  color: var(--ink-2);
}
.list {
  position: relative;
}
.root {
  border-bottom: 1px solid var(--line);
}
.root:last-child {
  border-bottom: 0;
}
.replies {
  margin-top: 6px;
  padding-left: 14px;
  border-left: 2px solid var(--line);
}
.reply-composer {
  padding: 10px 0 6px;
}
.skel-list {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 16px 0;
}
.skel-row {
  display: flex;
  gap: 12px;
}
.skel-lines {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
</style>
