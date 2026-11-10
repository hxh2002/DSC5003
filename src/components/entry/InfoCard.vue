<script setup>
import { computed } from 'vue';
import AppIcon from '@/components/AppIcon.vue';
import { formatKm, formatPrice } from '@/lib/format.js';
import { toast } from '@/composables/useToast.js';
const props = defineProps({ entry: { type: Object, required: true } });
const district = computed(() => [...new Set([props.entry.area, props.entry.district_name].filter(Boolean))].join(' · '));
const drive = computed(() => [formatKm(props.entry.drive_km), props.entry.drive_min != null ? `${props.entry.drive_min} 分钟` : ''].filter(Boolean).join(' · '));
const mapUrl = computed(() => `https://uri.amap.com/search?keyword=${encodeURIComponent(props.entry.address || props.entry.name)}&city=${encodeURIComponent('东莞')}&callnative=1`);
async function copyAddress() {
  try { await navigator.clipboard.writeText(props.entry.address); toast.success('地址已复制'); }
  catch { toast.error('复制失败'); }
}
</script>

<template>
  <section class="info card">
    <dl class="rows">
      <div v-if="entry.category_name" class="r"><dt><AppIcon name="bowl" :size="16" /><span>品类</span></dt><dd><RouterLink :to="{ path: '/explore', query: { cat: entry.category_id } }" class="cat"><span class="dot" :style="{ background: `oklch(var(--cover-ink-l) 0.12 ${entry.category_hue ?? 24})` }" />{{ entry.category_name }}</RouterLink></dd></div>
      <div v-if="district" class="r"><dt><AppIcon name="compass" :size="16" /><span>商圈</span></dt><dd><RouterLink :to="{ path: '/explore', query: { area: entry.area, district: entry.district_id || undefined } }" class="link">{{ district }}</RouterLink></dd></div>
      <div v-if="entry.address" class="r addr"><dt><AppIcon name="map" :size="16" /><span>地址</span></dt><dd><span>{{ entry.address }}</span><span class="addr-actions"><button type="button" class="btn btn-sm" @click="copyAddress"><AppIcon name="copy" :size="14" />复制</button><a :href="mapUrl" target="_blank" rel="noopener noreferrer" class="btn btn-sm"><AppIcon name="car" :size="14" />高德导航</a></span></dd></div>
      <div v-if="entry.price != null" class="r"><dt><AppIcon name="wallet" :size="16" /><span>人均</span></dt><dd class="mono strong">{{ formatPrice(entry.price) }}</dd></div>
      <div v-if="drive" class="r"><dt><AppIcon name="car" :size="16" /><span>驾车</span></dt><dd class="mono">{{ drive }}</dd></div>
      <div v-if="entry.straight_km != null" class="r"><dt><AppIcon name="flag" :size="16" /><span>直线</span></dt><dd class="mono">{{ formatKm(entry.straight_km) }}</dd></div>
      <div v-if="entry.hours" class="r"><dt><AppIcon name="clock" :size="16" /><span>营业</span></dt><dd>{{ entry.hours }}</dd></div>
      <div class="r"><dt><AppIcon name="home" :size="16" /><span>方式</span></dt><dd class="modes"><span class="badge" :class="{ 'badge-ok': entry.dine_in }"><AppIcon :name="entry.dine_in ? 'check' : 'x'" :size="12" />到店</span><span class="badge" :class="{ 'badge-ok': entry.delivery }"><AppIcon :name="entry.delivery ? 'check' : 'x'" :size="12" />外卖</span><span v-if="entry.delivery && entry.delivery_spot" class="spot">送至 {{ entry.delivery_spot }}</span></dd></div>
    </dl>
    <div v-if="entry.tag_names?.length" class="tags"><component :is="entry.tag_ids?.[i] ? 'RouterLink' : 'span'" v-for="(tag, i) in entry.tag_names" :key="tag" :to="entry.tag_ids?.[i] ? { path: '/explore', query: { tags: entry.tag_ids[i] } } : undefined" class="chip chip-sm"># {{ tag }}</component></div>
  </section>
</template>

<style scoped>
.info { padding: 6px 18px 16px; }
.rows { margin: 0; }
.r { display: grid; grid-template-columns: 72px minmax(0,1fr); align-items: start; gap: 12px; padding: 11px 0; border-bottom: 1px dashed var(--line); }
dt { display: flex; align-items: center; gap: 6px; line-height: 22px; font-size: var(--fs-xs); color: var(--ink-3); }
dd { min-width: 0; margin: 0; font-size: var(--fs-sm); word-break: break-word; line-height: 22px; }
.strong { font-weight: 700; font-size: var(--fs-base); }
.cat, .link { display: inline-flex; align-items: center; gap: 6px; font-weight: 600; }
.cat:hover, .link:hover { color: var(--accent); }
.dot { width: 8px; height: 8px; border-radius: 50%; }
.addr dd { display: flex; flex-direction: column; gap: 8px; }
.addr-actions { display: flex; flex-wrap: wrap; gap: 6px; }
.addr-actions .btn { height: 34px; }
.modes { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.badge:not(.badge-ok) { color: var(--ink-3); text-decoration: line-through; }
.spot { font-size: var(--fs-xs); color: var(--ink-2); }
.tags { display: flex; flex-wrap: wrap; gap: 6px; padding-top: 14px; }
.tags .chip { height: 28px; }
</style>
