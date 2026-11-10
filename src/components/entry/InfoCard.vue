<script setup>
import AppIcon from '@/components/AppIcon.vue';
import { formatKm, formatPrice } from '@/lib/format.js';

defineProps({ entry: { type: Object, required: true } });
</script>

<template>
  <section class="info card">
    <h3 class="serif title">店铺信息</h3>
    <dl class="list">
      <div v-if="entry.category_name" class="row">
        <dt><AppIcon name="compass" :size="15" /></dt>
        <dd>{{ entry.category_name }}</dd>
      </div>
      <div v-if="entry.district_name" class="row">
        <dt><AppIcon name="home" :size="15" /></dt>
        <dd>{{ entry.district_name }}<span v-if="entry.area" class="muted"> · {{ entry.area }}</span></dd>
      </div>
      <div v-if="entry.address" class="row">
        <dt><AppIcon name="compass" :size="15" /></dt>
        <dd>{{ entry.address }}</dd>
      </div>
      <div v-if="entry.price" class="row">
        <dt><AppIcon name="ticket" :size="15" /></dt>
        <dd>{{ formatPrice(entry.price) }} / 人</dd>
      </div>
      <div v-if="entry.straight_km" class="row">
        <dt><AppIcon name="bike" :size="15" /></dt>
        <dd>直线 {{ formatKm(entry.straight_km) }}<span v-if="entry.drive_min"> · 车程约 {{ entry.drive_min }} 分钟</span></dd>
      </div>
      <div v-if="entry.hours" class="row">
        <dt><AppIcon name="clock" :size="15" /></dt>
        <dd>{{ entry.hours }}</dd>
      </div>
      <div class="row modes">
        <dt><AppIcon name="sliders" :size="15" /></dt>
        <dd>
          <span v-if="entry.dine_in" class="badge">到店</span>
          <span v-if="entry.delivery" class="badge badge-accent">外卖</span>
          <span v-if="entry.delivery_spot" class="muted small">{{ entry.delivery_spot }}</span>
        </dd>
      </div>
      <div v-if="entry.tag_names?.length" class="row tags">
        <dt><AppIcon name="sparkle" :size="15" /></dt>
        <dd>
          <span v-for="t in entry.tag_names" :key="t" class="chip chip-sm"># {{ t }}</span>
        </dd>
      </div>
    </dl>
  </section>
</template>

<style scoped>
.info { padding: 20px; }
.title { font-size: var(--fs-md); margin-bottom: 14px; }
.list { margin: 0; display: flex; flex-direction: column; gap: 10px; }
.row { display: flex; gap: 10px; align-items: flex-start; font-size: var(--fs-sm); }
dt { display: grid; place-items: center; width: 20px; color: var(--ink-3); padding-top: 2px; flex-shrink: 0; }
dd { margin: 0; color: var(--ink-2); min-width: 0; }
.modes dd, .tags dd { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.small { font-size: var(--fs-xs); }
</style>
