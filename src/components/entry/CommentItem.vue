<script setup>
import { computed, ref } from 'vue';
import UserAvatar from '@/components/UserAvatar.vue';
import AppIcon from '@/components/AppIcon.vue';
import StarRating from '@/components/StarRating.vue';
import CommentComposer from './CommentComposer.vue';
import { formatDate, formatRelative } from '@/lib/format.js';

const props = defineProps({
  comment: { type: Object, required: true },
  meId: [String, Number],
  isAdmin: Boolean,
  canReply: Boolean,
  entryAuthorId: [String, Number],
  busy: Boolean,
  isReply: Boolean,
  replyTo: String
});
const emit = defineEmits(['like', 'reply', 'edit', 'delete', 'hide']);
const editing = ref(false);
const isMe = computed(() => Boolean(props.meId && props.comment.user_id === props.meId));
const canEdit = computed(() => isMe.value || props.isAdmin);
function submitEdit(body) { emit('edit', body, () => { editing.value = false; }); }
</script>

<template>
  <article :id="`c${comment.id}`" class="comment" :class="{ reply: isReply, hidden: comment.is_hidden }">
    <RouterLink :to="`/u/${comment.user_id}`" class="avatar-link" :aria-label="comment.author_name"><UserAvatar :src="comment.author_avatar" :name="comment.author_name" :size="isReply ? 28 : 36" /></RouterLink>
    <div class="main">
      <header class="meta">
        <RouterLink :to="`/u/${comment.user_id}`" class="name">{{ comment.author_name }}</RouterLink>
        <span v-if="replyTo" class="reply-to"><AppIcon name="chevronRight" :size="11" />{{ replyTo }}</span>
        <span v-if="comment.author_role === 'admin'" class="badge badge-accent tiny">管理员</span>
        <span v-if="entryAuthorId && comment.user_id === entryAuthorId" class="badge tiny">作者</span>
        <StarRating v-if="comment.author_score" :value="comment.author_score" :size="11" class="score" />
        <span class="time mono" :title="formatDate(comment.created_at)">{{ formatRelative(comment.created_at) }}</span>
        <span v-if="comment.edited_at" class="edited" :title="formatDate(comment.edited_at)">已编辑</span>
        <span v-if="comment.is_hidden" class="badge badge-amber tiny"><AppIcon name="eyeOff" :size="11" />已隐藏</span>
      </header>
      <CommentComposer v-if="editing && canEdit" compact cancelable submit-text="保存" :initial="comment.body" :busy="busy" @submit="submitEdit" @cancel="editing = false" />
      <p v-else class="body">{{ comment.body }}</p>
      <footer v-if="!editing || !canEdit" class="actions">
        <button type="button" class="act like" :class="{ on: comment.liked_by_me }" :aria-pressed="comment.liked_by_me" @click="emit('like')"><AppIcon name="thumb" :size="15" /><span v-if="comment.like_count" class="mono">{{ comment.like_count }}</span></button>
        <button v-if="canReply" type="button" class="act" @click="emit('reply')"><AppIcon name="reply" :size="15" />回复</button>
        <span class="spacer" />
        <button v-if="canEdit" type="button" class="act" @click="editing = true"><AppIcon name="edit" :size="14" />{{ !isMe && isAdmin ? '管理编辑' : '编辑' }}</button>
        <button v-if="isAdmin" type="button" class="act" @click="emit('hide', !comment.is_hidden)"><AppIcon :name="comment.is_hidden ? 'eye' : 'eyeOff'" :size="14" />{{ comment.is_hidden ? '恢复' : '隐藏' }}</button>
        <button v-if="isMe || isAdmin" type="button" class="act danger" @click="emit('delete')"><AppIcon name="trash" :size="14" />删除</button>
      </footer>
      <slot />
    </div>
  </article>
</template>

<style scoped>
.comment { display: flex; gap: 12px; padding: 16px 0; transition: opacity var(--dur); }
.comment.reply { padding: 12px 0 4px; }
.comment.hidden > .avatar-link, .comment.hidden > .main > .body, .comment.hidden > .main > .meta { opacity: .5; }
.avatar-link { flex-shrink: 0; }
.main { flex: 1; min-width: 0; }
.meta { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; line-height: 1.4; }
.name { font-size: var(--fs-sm); font-weight: 700; }
.name:hover { color: var(--accent); }
.reply-to { display: inline-flex; align-items: center; gap: 2px; font-size: var(--fs-xs); color: var(--ink-3); }
.tiny { height: 18px; padding: 0 6px; font-size: 10px; }
.time, .edited { color: var(--ink-3); font-size: 11px; }
.edited::before { content: '· '; }
.body { margin-top: 4px; font-size: var(--fs-base); line-height: 1.7; white-space: pre-wrap; word-break: break-word; }
.actions { display: flex; align-items: center; gap: 2px; margin-top: 4px; margin-left: -8px; }
.act { display: inline-flex; align-items: center; gap: 4px; padding: 0 8px; min-height: 32px; border: 0; border-radius: var(--radius-pill); background: none; font-size: var(--fs-xs); color: var(--ink-3); transition: color var(--dur-fast), background-color var(--dur-fast); }
.act:hover { color: var(--ink); background: var(--surface-2); }
.act.danger:hover { color: var(--danger); }
.like.on { color: var(--accent); }
.like.on :deep(svg) { fill: color-mix(in srgb, var(--accent) 20%, transparent); animation: pop .36s var(--ease-spring); }
.composer { margin-top: 8px; }
@media (max-width: 520px) { .act { min-height: 36px; } }
</style>
