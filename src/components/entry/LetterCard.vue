<script setup>
import AppIcon from '@/components/AppIcon.vue';

defineProps({ entry: { type: Object, required: true } });
</script>

<template>
  <section class="letter card">
    <header class="lh">
      <AppIcon name="pen" :size="16" />
      <span class="eyebrow">推荐信</span>
    </header>
    <div v-if="entry.letter" class="body serif">{{ entry.letter }}</div>
    <p v-else class="muted">暂无推荐信内容</p>
    <div v-if="entry.tips" class="tips">
      <span class="badge badge-olive">小贴士</span>
      <p>{{ entry.tips }}</p>
    </div>
  </section>
</template>

<style scoped>
.letter {
  padding: clamp(20px, 3vw, 28px);
}
.lh {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
  color: var(--accent-ink);
}
.body {
  font-size: var(--fs-md);
  line-height: 1.9;
  color: var(--ink);
  white-space: pre-wrap;
}
.tips {
  margin-top: 18px;
  padding: 14px 16px;
  background: var(--olive-soft);
  border-radius: var(--radius-md);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.tips p { font-size: var(--fs-sm); color: var(--ink-2); }
</style>
