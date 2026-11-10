<script setup>
import { ref } from 'vue';
import AppIcon from '@/components/AppIcon.vue';
defineOptions({ inheritAttrs: false });
defineProps({ modelValue: { type: String, default: '' } });
const emit = defineEmits(['update:modelValue']);
const show = ref(false);
</script>

<template>
  <div class="pw">
    <input v-bind="$attrs" class="input" :value="modelValue" :type="show ? 'text' : 'password'" @input="emit('update:modelValue', $event.target.value)" />
    <button type="button" class="toggle" :aria-label="show ? '隐藏密码' : '显示密码'" :aria-pressed="show" @click="show = !show">
      <AppIcon :name="show ? 'eyeOff' : 'eye'" :size="18" />
    </button>
  </div>
</template>

<style scoped>
.pw { position: relative; }
.pw .input { padding-right: 48px; }
.toggle { position: absolute; top: 50%; right: 2px; transform: translateY(-50%); display: grid; place-items: center; width: 42px; height: 42px; border: 0; border-radius: var(--radius-sm); background: none; color: var(--ink-3); transition: color var(--dur-fast); }
.toggle:hover { color: var(--ink); }
</style>
