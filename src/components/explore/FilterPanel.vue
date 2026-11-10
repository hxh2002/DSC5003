<script setup>
import { computed } from 'vue';
import { useTaxonomy } from '@/composables/useTaxonomy.js';
import { DISTANCE_OPTIONS, PRICE_OPTIONS, SORT_OPTIONS } from '@/lib/constants.js';

const props = defineProps({
  filters: { type: Object, required: true },
  showSort: Boolean
});
const emit = defineEmits(['patch']);

const { categories, districts, tags } = useTaxonomy();
const areas = computed(() => [...new Set(districts.value.map((d) => d.area).filter(Boolean))]);

function toggleTag(id) {
  const cur = props.filters.tags || [];
  emit('patch', { tags: cur.includes(id) ? cur.filter((t) => t !== id) : [...cur, id] });
}
</script>

<template>
  <div class="panel">
    <section v-if="showSort" class="group">
      <h4 class="label">排序</h4>
      <div class="chips">
        <button
          v-for="o in SORT_OPTIONS"
          :key="o.value"
          class="chip chip-sm"
          :aria-pressed="filters.sort === o.value"
          @click="emit('patch', { sort: o.value })"
        >{{ o.label }}</button>
      </div>
    </section>

    <section class="group">
      <h4 class="label">方式</h4>
      <div class="chips">
        <button class="chip chip-sm" :aria-pressed="filters.mode === 'dine_in'" @click="emit('patch', { mode: filters.mode === 'dine_in' ? null : 'dine_in' })">到店</button>
        <button class="chip chip-sm" :aria-pressed="filters.mode === 'delivery'" @click="emit('patch', { mode: filters.mode === 'delivery' ? null : 'delivery' })">外卖</button>
      </div>
    </section>

    <section class="group">
      <h4 class="label">距离</h4>
      <div class="chips">
        <button v-for="o in DISTANCE_OPTIONS" :key="o.value" class="chip chip-sm" :aria-pressed="filters.km === o.value" @click="emit('patch', { km: filters.km === o.value ? null : o.value })">{{ o.label }}</button>
      </div>
    </section>

    <section class="group">
      <h4 class="label">人均</h4>
      <div class="chips">
        <button v-for="o in PRICE_OPTIONS" :key="o.value" class="chip chip-sm" :aria-pressed="filters.price === o.value" @click="emit('patch', { price: filters.price === o.value ? null : o.value })">{{ o.label }}</button>
      </div>
    </section>

    <section class="group">
      <h4 class="label">品类</h4>
      <div class="chips">
        <button v-for="c in categories" :key="c.id" class="chip chip-sm" :aria-pressed="filters.cat === c.id" @click="emit('patch', { cat: filters.cat === c.id ? null : c.id })">{{ c.name }}</button>
      </div>
    </section>

    <section class="group">
      <h4 class="label">商圈</h4>
      <div class="chips">
        <button v-for="a in areas" :key="a" class="chip chip-sm" :aria-pressed="filters.area === a" @click="emit('patch', { area: filters.area === a ? null : a })">{{ a }}</button>
      </div>
      <div class="sub">
        <button v-for="d in districts" :key="d.id" class="chip chip-sm sub-chip" :aria-pressed="filters.district === d.id" @click="emit('patch', { district: filters.district === d.id ? null : d.id })">{{ d.name }}</button>
      </div>
    </section>

    <section class="group">
      <h4 class="label">标签</h4>
      <div class="chips">
        <button v-for="t in tags" :key="t.id" class="chip chip-sm" :aria-pressed="filters.tags?.includes(t.id)" @click="toggleTag(t.id)"># {{ t.name }}</button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.panel { display: flex; flex-direction: column; gap: 20px; }
.group { display: flex; flex-direction: column; gap: 10px; }
.label { font-size: var(--fs-xs); font-weight: 600; color: var(--ink-3); letter-spacing: 0.08em; text-transform: uppercase; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.sub { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; padding-top: 6px; border-top: 1px dashed var(--line); }
</style>
