<script setup>
import AppIcon from './AppIcon.vue';
import EmptyState from './EmptyState.vue';
import EntryCard from './entry/EntryCard.vue';
import { useViewport } from '@/composables/useViewport.js';
defineProps({ rows: { type: Array, default: () => [] }, loading: Boolean, error: Boolean, showStatus: Boolean, emptyIcon: { type: String, default: 'bowl' }, emptyTitle: String });
defineEmits(['retry']);
const { wide } = useViewport();
</script>
<template>
  <div v-if="loading && !rows.length" class="grid" :class="{ narrow: !wide }"><div v-for="i in 6" :key="i" class="skeleton sk" :class="{ narrow: !wide }" /></div>
  <EmptyState v-else-if="error && !rows.length" icon="warning" title="加载失败"><button class="btn" @click="$emit('retry')"><AppIcon name="refresh" :size="16" />重试</button></EmptyState>
  <EmptyState v-else-if="!rows.length" :icon="emptyIcon" :title="emptyTitle"><slot name="empty" /></EmptyState>
  <TransitionGroup v-else tag="div" name="list" class="grid" :class="{ narrow: !wide }">
    <div v-for="(entry, i) in rows" :key="entry.id" class="cell rise" :style="{ '--i': Math.min(i, 12) }"><EntryCard :entry="entry" :layout="wide ? 'card' : 'row'" :show-status="showStatus" /><slot name="extra" :entry="entry" /></div>
  </TransitionGroup>
</template>
<style scoped>
.grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(250px,1fr)); gap:20px; position:relative; }
.grid.narrow { grid-template-columns:1fr; gap:12px; }
.cell { display:flex; flex-direction:column; gap:8px; min-width:0; }
.cell > .entry-card { flex:1; }
.sk { border-radius:var(--radius-lg); height:300px; }
.sk.narrow { height:108px; }
</style>
