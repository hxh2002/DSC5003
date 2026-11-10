<script setup>
import { ref } from 'vue';
import AppIcon from '@/components/AppIcon.vue';

defineProps({
  modelValue: String,
  id: String,
  placeholder: String,
  autocomplete: String
});
const emit = defineEmits(['update:modelValue']);

const show = ref(false);
function onInput(e) { emit('update:modelValue', e.target.value); }
</script>

<template>
  <div class="pw-wrap">
    <input
      :id="id"
      :value="modelValue"
      class="input"
      :type="show ? 'text' : 'password'"
      :placeholder="placeholder"
      :autocomplete="autocomplete"
      @input="onInput"
    />
    <button
      type="button"
      class="toggle"
      :aria-label="show ? '隐藏密码' : '显示密码'"
      @click="show = !show"
    >
      <AppIcon :name="show ? 'eyeOff' : 'eye'" :size="18" />
    </button>
  </div>
</template>

<style scoped>
.pw-wrap {
  position: relative;
}
.toggle {
  position: absolute;
  right: 6px;
  top: 50%;
  transform: translateY(-50%);
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 50%;
  background: none;
  color: var(--ink-3);
}
.toggle:hover { color: var(--ink); background: var(--surface-2); }
</style>
