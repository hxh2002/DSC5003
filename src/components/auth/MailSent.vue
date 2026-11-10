<script setup>
import AppIcon from '@/components/AppIcon.vue';

defineProps({
  email: String,
  title: { type: String, default: '验证邮件已发出' },
  resend: Function
});
</script>

<template>
  <div class="sent">
    <div class="ico"><AppIcon name="mail" :size="28" /></div>
    <h2 class="serif title">{{ title }}</h2>
    <p class="muted">
      我们已向 <b class="ink-2">{{ email }}</b> 发送了验证邮件，请查收并点击邮件中的链接完成验证。
    </p>
    <div class="actions">
      <slot />
      <button class="btn btn-ghost" :disabled="!resend" @click="resend?.()">
        <AppIcon name="refresh" :size="16" />没收到？重发
      </button>
    </div>
  </div>
</template>

<style scoped>
.sent {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  text-align: center;
  padding: 12px 0;
}
.ico {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: var(--accent-soft);
  color: var(--accent-ink);
}
.title { font-size: var(--fs-lg); }
p { font-size: var(--fs-sm); max-width: 320px; }
.actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  margin-top: 8px;
}
</style>
