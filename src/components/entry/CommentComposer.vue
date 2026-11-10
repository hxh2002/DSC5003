<script setup>
import { ref } from 'vue';
import UserAvatar from '@/components/UserAvatar.vue';

const props = defineProps({
  avatar: String,
  name: String,
  placeholder: { type: String, default: '说点什么…' },
  busy: Boolean,
  compact: Boolean,
  cancelable: Boolean,
  submitText: { type: String, default: '发布' }
});
const emit = defineEmits(['submit', 'cancel']);

const body = ref('');
const el = ref(null);

defineExpose({
  focus: () => el.value?.focus(),
  clear: () => { body.value = ''; }
});

function submit() {
  if (!body.value.trim() || props.busy) return;
  emit('submit', body.value.trim());
}
</script>

<template>
  <div class="composer" :class="{ compact }">
    <UserAvatar v-if="!compact" :src="avatar" :name="name" :size="36" />
    <div class="input-wrap">
      <textarea
        ref="el"
        v-model="body"
        class="input"
        :placeholder="placeholder"
        rows="2"
        @keydown.ctrl.enter="submit"
        @keydown.meta.enter="submit"
      />
      <div class="foot">
        <span class="muted hint">Ctrl + Enter 发送</span>
        <span class="spacer" />
        <button v-if="cancelable" class="btn btn-sm btn-ghost" @click="$emit('cancel')">取消</button>
        <button class="btn btn-sm btn-primary" :disabled="!body.trim() || busy" @click="submit">
          {{ busy ? '发送中…' : submitText }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.composer { display: flex; gap: 12px; }
.input-wrap { flex: 1; display: flex; flex-direction: column; gap: 8px; }
.input { width: 100%; min-height: 60px; padding: 10px 14px; border: 1px solid var(--line-strong); border-radius: var(--radius-md); background: var(--bg-elev); font-size: var(--fs-sm); resize: vertical; outline: none; transition: border-color var(--dur-fast); }
.input:focus { border-color: var(--accent); background: var(--surface); }
.foot { display: flex; align-items: center; gap: 8px; }
.hint { font-size: var(--fs-xs); }
.compact .input { min-height: 48px; }
</style>
