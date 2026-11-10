<script setup>
import { ref, watch, nextTick } from 'vue';
import AppModal from './AppModal.vue';
import { useConfirmState } from '@/composables/useConfirm.js';

const { state, close } = useConfirmState();
const inputVal = ref('');

watch(() => state.value?.input, (v) => {
  if (v) {
    inputVal.value = '';
    nextTick(() => {
      const el = document.querySelector('.confirm-host input');
      el?.focus();
    });
  }
});
</script>

<template>
  <AppModal :open="Boolean(state)" :title="state?.title" width="420px" @close="close(false)">
    <template #header>
      <h3 class="serif">{{ state?.title }}</h3>
    </template>
    <div class="body confirm-host">
      <p v-if="state?.message" class="msg">{{ state.message }}</p>
      <div v-if="state?.input" class="field">
        <input
          v-model="inputVal"
          class="input"
          :placeholder="state.input.placeholder"
          @keydown.enter="close(inputVal)"
        />
      </div>
    </div>
    <template #footer>
      <button class="btn btn-ghost" @click="close(false)">{{ state?.cancelText }}</button>
      <button
        class="btn"
        :class="state?.danger ? 'btn-danger' : 'btn-primary'"
        @click="close(state?.input ? inputVal : true)"
      >{{ state?.confirmText }}</button>
    </template>
  </AppModal>
</template>

<style scoped>
.msg { font-size: var(--fs-sm); color: var(--ink-2); }
.field { margin-top: 14px; }
</style>
