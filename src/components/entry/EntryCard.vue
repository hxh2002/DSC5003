<script setup>
import { computed } from 'vue';
import AppIcon from '@/components/AppIcon.vue';
import EntryCover from '@/components/EntryCover.vue';
import { formatKm, formatPrice, formatScore } from '@/lib/format.js';
import { STATUS_LABELS } from '@/lib/constants.js';

// entry: entry_cards 视图的一行；layout: 'card'（网格）| 'row'（列表 / 窄屏紧凑）
const props = defineProps({
  entry: { type: Object, required: true },
  layout: { type: String, default: 'card' },
  showStatus: Boolean
});

const meta = computed(() => {
  const e = props.entry;
  return [e.district_name, formatKm(e.drive_km), formatPrice(e.price) && `${formatPrice(e.price)}/人`].filter(Boolean);
});
</script>

<template>
  <RouterLink :to="`/entry/${entry.id}`" class="entry-card" :class="[`is-${layout}`, { avoid: entry.kind === 'avoid' }]">
    <div class="cover-wrap">
      <EntryCover :entry="entry" :ratio="layout === 'row' ? '1 / 1' : '4 / 3'" :show-serial="layout !== 'row'" />
      <span v-if="entry.is_featured" class="featured stamp">精选</span>
    </div>
    <div class="body">
      <div class="top row">
        <span v-if="entry.kind === 'avoid'" class="badge badge-danger"><AppIcon name="warning" :size="12" />避雷</span>
        <span v-else-if="entry.category_name" class="badge">{{ entry.category_name }}</span>
        <span v-if="showStatus && entry.status !== 'published'" class="badge" :class="entry.status === 'rejected' ? 'badge-danger' : 'badge-amber'">{{ STATUS_LABELS[entry.status] }}</span>
        <span class="spacer" />
        <span v-if="entry.rating_count" class="score mono"><AppIcon name="star" :size="13" class="star-ico" />{{ formatScore(entry.rating_avg) }}<small>({{ entry.rating_count }})</small></span>
      </div>
      <h3 class="name">{{ entry.name }}</h3>
      <p v-if="entry.letter" class="letter clamp-2">{{ entry.letter }}</p>
      <div class="meta">
        <span v-for="m in meta" :key="m">{{ m }}</span>
        <span v-if="entry.delivery" class="delivery"><AppIcon name="bike" :size="13" />外卖</span>
        <span v-if="entry.comment_count" class="comments"><AppIcon name="chat" :size="13" />{{ entry.comment_count }}</span>
      </div>
    </div>
  </RouterLink>
</template>

<style scoped>
.entry-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  overflow: hidden;
  transition: transform var(--dur) var(--ease-out), box-shadow var(--dur) var(--ease-out), border-color var(--dur);
}
.entry-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-2);
  border-color: var(--line-strong);
}
.entry-card:hover :deep(.cover img),
.entry-card:hover :deep(.glyph) {
  transform: scale(1.04);
}
.entry-card:active {
  transform: translateY(-1px) scale(0.995);
}
.cover-wrap {
  position: relative;
  border-radius: var(--radius-lg) var(--radius-lg) 0 0;
  overflow: hidden;
}
.featured {
  position: absolute;
  top: 10px;
  right: 10px;
  background: color-mix(in srgb, var(--surface) 80%, transparent);
  font-size: 11px;
  padding: 2px 8px;
}
.body {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 14px 16px 16px;
  min-width: 0;
}
.top {
  --gap: 6px;
  min-height: 22px;
}
.score {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: var(--fs-sm);
  font-weight: 600;
}
.score small {
  color: var(--ink-3);
  font-weight: 400;
  margin-left: 1px;
}
.star-ico {
  color: var(--star);
  fill: currentColor;
  stroke: none;
}
.name {
  font-size: var(--fs-md);
  line-height: 1.35;
}
.letter {
  font-size: var(--fs-sm);
  color: var(--ink-2);
}
.meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 12px;
  margin-top: auto;
  padding-top: 4px;
  font-size: var(--fs-xs);
  color: var(--ink-3);
}
.meta > span {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}

.entry-card.is-row {
  flex-direction: row;
  align-items: stretch;
}
.entry-card.is-row .cover-wrap {
  width: 96px;
  flex-shrink: 0;
  border-radius: var(--radius-lg) 0 0 var(--radius-lg);
}
.entry-card.is-row :deep(.cover) {
  height: 100%;
  aspect-ratio: auto !important;
}
.entry-card.is-row :deep(.glyph) {
  font-size: 64px;
}
.entry-card.is-row .featured {
  display: none;
}
.entry-card.is-row .body {
  flex: 1;
  padding: 12px 14px;
}
.entry-card.is-row .name {
  font-size: var(--fs-base);
}
.avoid .name {
  text-decoration: underline wavy color-mix(in srgb, var(--danger) 40%, transparent) 1px;
  text-underline-offset: 4px;
}
</style>
