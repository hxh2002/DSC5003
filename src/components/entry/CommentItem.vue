<script setup>
import { ref } from 'vue';
import UserAvatar from '@/components/UserAvatar.vue';
import AppIcon from '@/components/AppIcon.vue';
import { formatRelative } from '@/lib/format.js';
import { useAuth } from '@/composables/useAuth.js';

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
const editBody = ref('');
const { account } = useAuth();
const isMe = () => props.comment.user_id === props.meId;
const isEntryAuthor = () => props.comment.user_id === props.entryAuthorId;

function startEdit() {
  editBody.value = props.comment.body;
  editing.value = true;
}
function submitEdit(done) {
  if (!editBody.value.trim()) return;
  emit('edit', editBody.value.trim(), done);
}
</script>

<template>
  <div class="comment" :class="{ reply: isReply, hidden: comment.is_hidden }">
    <UserAvatar :src="comment.author_avatar" :name="comment.author_name" :size="isReply ? 30 : 36" />
    <div class="body">
      <div class="meta">
        <span class="name">{{ comment.author_name || '匿名' }}</span>
        <span v-if="isEntryAuthor" class="badge badge-accent">作者</span>
        <span v-if="comment.author_role === 'admin'" class="badge">管理员</span>
        <span class="muted time">{{ formatRelative(comment.created_at) }}</span>
        <span v-if="comment.edited_at" class="muted edited">· 已编辑</span>
      </div>

      <template v-if="!editing">
        <p v-if="comment.is_hidden" class="muted hidden-txt">该评论已被隐藏</p>
        <p v-else class="txt">{{ comment.body }}</p>
      </template>
      <div v-else class="edit-box">
        <textarea v-model="editBody" class="textarea" rows="2" />
        <div class="edit-actions">
          <button class="btn btn-sm" @click="editing = false">取消</button>
          <button class="btn btn-sm btn-primary" :disabled="busy" @click="submitEdit(() => editing = false)">{{ busy ? '保存中' : '保存' }}</button>
        </div>
      </div>

      <div v-if="!editing" class="actions">
        <button class="act" :class="{ on: comment.liked_by_me }" @click="$emit('like')">
          <AppIcon name="heart" :size="14" />
          <span>{{ comment.like_count || 0 }}</span>
        </button>
        <button v-if="canReply" class="act" @click="$emit('reply')">回复</button>
        <button v-if="isMe" class="act" @click="startEdit">编辑</button>
        <button v-if="isMe" class="act danger" @click="$emit('delete')">删除</button>
        <button v-if="isAdmin" class="act danger" @click="$emit('hide', !comment.is_hidden)">
          {{ comment.is_hidden ? '恢复' : '隐藏' }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.comment { display: flex; gap: 12px; padding: 16px 0; }
.comment.reply { padding: 12px 0; }
.body { flex: 1; min-width: 0; }
.meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-bottom: 4px; font-size: var(--fs-xs); }
.name { font-weight: 600; color: var(--ink); }
.time { color: var(--ink-3); }
.edited { color: var(--ink-3); }
.txt { font-size: var(--fs-sm); line-height: 1.7; word-break: break-word; white-space: pre-wrap; }
.hidden-txt { font-size: var(--fs-sm); font-style: italic; }
.actions { display: flex; gap: 14px; margin-top: 6px; }
.act { display: inline-flex; align-items: center; gap: 4px; padding: 0; border: 0; background: none; font-size: var(--fs-xs); color: var(--ink-3); cursor: pointer; }
.act:hover { color: var(--ink); }
.act.on { color: var(--accent); }
.act.on :deep(svg) { fill: currentColor; }
.act.danger:hover { color: var(--danger); }
.edit-box { display: flex; flex-direction: column; gap: 8px; }
.edit-actions { display: flex; gap: 8px; justify-content: flex-end; }
</style>
