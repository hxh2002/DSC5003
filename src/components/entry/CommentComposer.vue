<script setup>
import { computed, nextTick, ref } from 'vue';
import UserAvatar from '@/components/UserAvatar.vue';
const props = defineProps({ avatar: String, name: String, placeholder: { type: String, default: '写下你的评论…' }, busy: Boolean, compact: Boolean, cancelable: Boolean, submitText: { type: String, default: '发布' }, initial: { type: String, default: '' } });
const emit = defineEmits(['submit', 'cancel']);
const body = ref(props.initial);
const el = ref(null);
const limit = 1000;
const canSubmit = computed(() => body.value.trim().length > 0 && body.value.length <= limit && !props.busy);
function resize() {
  if (!el.value) return;
  el.value.style.height = 'auto';
  el.value.style.height = `${Math.min(el.value.scrollHeight, 360)}px`;
}
function submit() { if (canSubmit.value) emit('submit', body.value.trim()); }
function keydown(e) {
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); submit(); }
}
defineExpose({ focus: () => el.value?.focus(), clear: () => { body.value = ''; nextTick(resize); } });
</script>

<template>
  <form class="composer" :class="{ compact }" @submit.prevent="submit">
    <UserAvatar v-if="!compact" :src="avatar" :name="name" :size="36" />
    <div class="box">
      <textarea ref="el" v-model="body" class="textarea" :placeholder="placeholder" :rows="compact ? 2 : 3" :maxlength="1200" @keydown="keydown" @input="resize" />
      <div class="bar"><span class="mono counter" :class="{ near: body.length > limit * .9, over: body.length > limit }">{{ body.length }}/{{ limit }}</span><span class="hint mono">⌘/Ctrl + Enter</span><span class="spacer" /><button v-if="cancelable" type="button" class="btn btn-sm btn-ghost" @click="emit('cancel')">取消</button><button type="submit" class="btn btn-sm btn-primary" :disabled="!canSubmit">{{ busy ? '发送中' : submitText }}</button></div>
    </div>
  </form>
</template>

<style scoped>
.composer { display: flex; align-items: flex-start; gap: 12px; }
.box { display: flex; flex-direction: column; flex: 1; gap: 8px; min-width: 0; }
.textarea { resize: none; min-height: 88px; overflow-y: auto; }
.compact .textarea { min-height: 64px; }
.bar { display: flex; align-items: center; gap: 10px; }
.counter { color: var(--ink-3); font-size: 11px; }
.counter.near { color: var(--amber); }
.counter.over { color: var(--danger); font-weight: 700; }
.hint { color: var(--ink-3); opacity: .7; font-size: 11px; }
@media (hover: none) { .hint { display: none; } }
</style>
