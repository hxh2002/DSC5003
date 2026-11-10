<script setup>
import { ref, watch } from 'vue';
import AppModal from './AppModal.vue';
import { useConfirmState } from '@/composables/useConfirm.js';

const { state, close } = useConfirmState();
const inputVal = ref('');
watch(state, (value) => { inputVal.value = value?.input?.value || ''; });
function submit() { close(state.value?.input ? inputVal.value : true); }
</script>

<template>
  <AppModal :open="Boolean(state)" :title="state?.title" width="420px" @close="close(false)">
    <p v-if="state?.message" class="ink-2">{{ state.message }}</p>
    <textarea v-if="state?.input" v-model="inputVal" class="textarea" style="margin-top: 12px; min-height: 88px" :placeholder="state.input.placeholder" :maxlength="state.input.maxlength || 200" />
    <template #footer>
      <button class="btn btn-ghost" @click="close(false)">{{ state?.cancelText }}</button>
      <button class="btn" :class="state?.danger ? 'btn-danger' : 'btn-primary'" @click="submit">{{ state?.confirmText }}</button>
    </template>
  </AppModal>
</template>
