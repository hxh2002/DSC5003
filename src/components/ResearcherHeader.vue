<script setup>
import { computed } from 'vue';
import AppIcon from '@/components/AppIcon.vue';
import UserAvatar from '@/components/UserAvatar.vue';
import { IDENTITY_LABELS } from '@/lib/constants.js';
const joinedDate = (iso) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;
};

const props = defineProps({
  profile: { type: Object, required: true },
  eyebrow: { type: String, default: 'Researcher' }
});

const identity = computed(() => IDENTITY_LABELS[props.profile.identity] || props.profile.identity);
</script>

<template>
  <section class="rh card">
    <div class="rh-main">
      <div class="rh-avatar">
        <UserAvatar :src="profile.avatar_url" :name="profile.display_name" :size="88" />
      </div>
      <div class="rh-info">
        <span class="eyebrow">{{ eyebrow }}</span>
        <h1 class="rh-name serif">{{ profile.display_name || '研究员' }}</h1>
        <div class="rh-meta row wrap">
          <span v-if="profile.role === 'admin'" class="badge badge-accent"><AppIcon name="shield" :size="12" />管理员</span>
          <span v-if="identity" class="badge">{{ identity }}</span>
          <span v-if="profile.created_at" class="mono joined">加入于 {{ joinedDate(profile.created_at) }}</span>
        </div>
        <slot name="details" />
        <p v-if="profile.bio" class="rh-bio">{{ profile.bio }}</p>
      </div>
      <div v-if="$slots.actions" class="rh-actions"><slot name="actions" /></div>
    </div>
    <div v-if="$slots.default" class="rh-foot"><slot /></div>
  </section>
</template>

<style scoped>
.rh {
  background: linear-gradient(90deg, transparent 0 27px, color-mix(in srgb, var(--accent) 30%, transparent) 27px 28px, transparent 0),
    repeating-linear-gradient(180deg, transparent 0 27px, color-mix(in srgb, var(--line) 60%, transparent) 27px 28px), var(--surface);
  position: relative;
  overflow: hidden;
}
.rh-main { display: flex; flex-wrap: wrap; align-items: center; gap: 16px 24px; padding: clamp(20px, 3vw, 32px) clamp(16px, 3vw, 32px) clamp(16px, 2.5vw, 24px) clamp(40px, 5vw, 56px); }
.rh-avatar { border: 1px dashed var(--line-strong); background: var(--surface); animation: pop .48s var(--ease-spring) both; border-radius: 50%; padding: 4px; }
.rh-info { display: flex; flex-direction: column; flex: 1; gap: 6px; min-width: 200px; }
.rh-name { font-size: var(--fs-xl); word-break: break-all; }
.rh-meta { --gap: 8px; }
.joined { font-size: var(--fs-xs); color: var(--ink-3); }
.rh-bio { max-width: 56ch; color: var(--ink-2); font-size: var(--fs-sm); white-space: pre-line; }
.rh-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.rh-foot { border-top: 1px dashed var(--line-strong); background: color-mix(in srgb, var(--bg-elev) 80%, transparent); }
@media (max-width: 599px) {
  .rh-main { padding-left: 40px; }
  .rh-avatar :deep(.avatar) { width: 68px !important; height: 68px !important; font-size: 28px !important; }
  .rh-info { flex-basis: calc(100% - 100px); min-width: 0; }
  .rh-actions { width: 100%; }
  .rh-actions :slotted(*) { flex: 1; }
}
</style>
