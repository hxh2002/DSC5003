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
const districtGroups = computed(() => {
  const groups = new Map();
  for (const district of districts.value) {
    if (!district.area) continue;
    if (!groups.has(district.area)) groups.set(district.area, []);
    groups.get(district.area).push(district);
  }
  return Array.from(groups, ([area, districts]) => ({ area, districts }));
});
const modes = [{ value: '', label: '全部' }, { value: 'dine_in', label: '到店' }, { value: 'delivery', label: '外卖' }];
const areaDistricts = computed(() => districtGroups.value.find((group) => group.area === props.filters.area)?.districts || []);
const patch = (key, value) => emit('patch', { [key]: value });
const toggle = (key, value) => patch(key, props.filters[key] === value ? null : value);

function toggleArea(area) {
  emit('patch', { area: props.filters.area === area ? null : area, district: null });
}
function toggleTag(id) {
  const current = props.filters.tags;
  patch('tags', current.includes(id) ? current.filter((tag) => tag !== id) : [...current, id]);
}
</script>

<template>
  <div class="filters">
    <div v-if="showSort" class="group">
      <span class="eyebrow">排序</span>
      <div class="chips">
        <button v-for="option in SORT_OPTIONS" :key="option.value" type="button" class="chip" :aria-pressed="filters.sort === option.value" @click="patch('sort', option.value)">{{ option.label }}</button>
      </div>
    </div>
    <div class="group">
      <span class="eyebrow">方式</span>
      <div class="segmented" role="radiogroup" aria-label="方式">
        <button v-for="mode in modes" :key="mode.value" type="button" role="radio" :aria-checked="(filters.mode || '') === mode.value" @click="patch('mode', mode.value || null)">{{ mode.label }}</button>
      </div>
    </div>
    <div class="group">
      <span class="eyebrow">距离</span>
      <div class="chips">
        <button v-for="option in DISTANCE_OPTIONS" :key="option.value" type="button" class="chip" :aria-pressed="filters.km === option.value" @click="toggle('km', option.value)">{{ option.label }}</button>
      </div>
    </div>
    <div class="group">
      <span class="eyebrow">人均</span>
      <div class="chips">
        <button v-for="option in PRICE_OPTIONS" :key="option.value" type="button" class="chip" :aria-pressed="filters.price === option.value" @click="toggle('price', option.value)">{{ option.label }}</button>
      </div>
    </div>
    <div v-if="categories.length" class="group">
      <span class="eyebrow">品类</span>
      <div class="chips">
        <button v-for="category in categories" :key="category.id" type="button" class="chip" :aria-pressed="filters.cat === category.id" @click="toggle('cat', category.id)">
          <span class="dot" :style="{ background: `oklch(var(--cover-ink-l) 0.12 ${category.hue})` }" />{{ category.name }}
        </button>
      </div>
    </div>
    <div v-if="districtGroups.length" class="group">
      <span class="eyebrow">商圈</span>
      <div class="chips">
        <button v-for="group in districtGroups" :key="group.area" type="button" class="chip" :aria-pressed="filters.area === group.area" @click="toggleArea(group.area)">{{ group.area }}</button>
      </div>
      <Transition name="fade">
        <div v-if="areaDistricts.length > 1" class="chips sub">
          <button v-for="district in areaDistricts" :key="district.id" type="button" class="chip chip-sm" :aria-pressed="filters.district === district.id" @click="toggle('district', district.id)">{{ district.name }}</button>
        </div>
      </Transition>
    </div>
    <div v-if="tags.length" class="group">
      <span class="eyebrow">标签</span>
      <div class="chips">
        <button v-for="tag in tags" :key="tag.id" type="button" class="chip chip-sm" :aria-pressed="filters.tags.includes(tag.id)" @click="toggleTag(tag.id)"># {{ tag.name }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.filters { display: flex; flex-direction: column; gap: 22px; }
.group { display: flex; flex-direction: column; gap: 10px; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.chips .chip:not(.chip-sm) { min-height: 36px; }
.chips .chip-sm { height: 30px; }
.sub { padding: 10px; border-radius: var(--radius-sm); background: var(--surface-2); }
.dot { width: 7px; height: 7px; border-radius: 50%; }
.segmented { display: grid; grid-auto-columns: 1fr; grid-auto-flow: column; padding: 3px; border: 1px solid var(--line); border-radius: var(--radius-pill); background: var(--surface-2); }
.segmented button { height: 36px; border: 0; border-radius: var(--radius-pill); background: none; color: var(--ink-2); font-size: var(--fs-sm); font-weight: 600; transition: background-color var(--dur) var(--ease-out), color var(--dur-fast), box-shadow var(--dur); }
.segmented button[aria-checked='true'] { background: var(--surface); color: var(--ink); box-shadow: var(--shadow-1); }
</style>
