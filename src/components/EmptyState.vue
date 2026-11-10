<script setup>
import AppIcon from './AppIcon.vue';

defineProps({
  icon: String,
  title: String,
  text: String
});
</script>

<template>
  <div class="empty">
    <div class="ico">
      <AppIcon :name="icon || 'compass'" :size="28" />
    </div>
    <h3 v-if="title" class="serif">{{ title }}</h3>
    <p v-if="text" class="muted">{{ text }}</p>
    <div v-if="$slots.default" class="slots">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 48px 20px;
  text-align: center;
}
.ico {
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: var(--surface-2);
  color: var(--ink-3);
  margin-bottom: 4px;
}
h3 {
  font-size: var(--fs-lg);
}
p {
  font-size: var(--fs-sm);
  max-width: 360px;
}
.slots {
  margin-top: 8px;
}
</style>
