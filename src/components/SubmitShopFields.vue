<script setup>
import { computed, ref, watch } from 'vue';
import AppIcon from './AppIcon.vue';
import { useTaxonomy } from '@/composables/useTaxonomy.js';
import { listEntries } from '@/services/entries.service.js';
import { onBeforeUnmount } from 'vue';
const props = defineProps({ form: { type: Object, required: true }, entryId: Number, showErrors: Boolean });
const { categories, districts } = useTaxonomy();
const areas = computed(() => [...new Set(districts.value.map(d => d.area))]);
const area = ref('');
watch([() => props.form.district_id, districts], () => {
  const district = districts.value.find(d => d.id === props.form.district_id);
  area.value = district?.area || area.value || areas.value[0] || '';
}, { immediate: true });
const visibleDistricts = computed(() => districts.value.filter(d => d.area === area.value));
const distanceOpen = ref(Boolean(props.form.drive_km || props.form.drive_min || props.form.straight_km));
const customSpot = ref(Boolean(props.form.delivery_spot && !['城莞', '智汇城'].includes(props.form.delivery_spot)));
const similar = ref([]);
let timer;
let sequence = 0;
watch(() => props.form.name, name => {
  clearTimeout(timer);
  const id = ++sequence;
  if (name.trim().length < 2) { similar.value = []; return; }
  timer = setTimeout(async () => {
    try {
      const { rows } = await listEntries({ kind: props.form.kind, q: name.replace(/[（(].*?[）)]/g, ' '), limit: 4 });
      if (sequence === id) similar.value = rows.filter(e => e.id !== props.entryId).slice(0, 3);
    } catch { if (sequence === id) similar.value = []; }
  }, 500);
});
onBeforeUnmount(() => { clearTimeout(timer); sequence++; });
function select(key, id) { props.form[key] = props.form[key] === id ? null : id; }
function spot(value) { customSpot.value = false; props.form.delivery_spot = props.form.delivery_spot === value ? '' : value; }
function otherSpot() { customSpot.value = true; if (['城莞', '智汇城'].includes(props.form.delivery_spot)) props.form.delivery_spot = ''; }
</script>
<template>
  <div class="shop stack">
    <div class="field">
      <label for="sf-name">店名 <span class="req">*</span></label>
      <input id="sf-name" v-model="form.name" class="input name-input serif" :class="{ invalid: showErrors && !form.name.trim() }" maxlength="60" placeholder="例：潮发潮汕牛肉店（里悦里店）" autocomplete="off" />
      <span v-if="showErrors && !form.name.trim()" class="field-error">请填写店名</span>
      <div v-if="similar.length" class="dup" role="status"><span class="dup-label"><AppIcon name="eye" :size="14" />已有相似条目</span><RouterLink v-for="entry in similar" :key="entry.id" :to="`/entry/${entry.id}`" target="_blank" class="dup-link">{{ entry.name }}</RouterLink></div>
    </div>
    <div class="field"><span class="field-label">品类</span><div class="chips">
      <button v-for="category in categories" :key="category.id" type="button" class="chip cat-chip" :class="{ on: form.category_id === category.id }" :aria-pressed="form.category_id === category.id" :style="form.category_id === category.id ? { color: `oklch(var(--cover-ink-l) .12 ${category.hue || 0})` } : null" @click="select('category_id', category.id)"><span class="swatch" :style="{ background: `oklch(85% .1 ${category.hue || 0})` }" />{{ category.name }}</button>
    </div></div>
    <div class="field"><span class="field-label">商圈</span>
      <div class="areas" role="tablist" aria-label="区域"><button v-for="a in areas" :key="a" type="button" role="tab" class="area-tab" :class="{ on: area === a, has: districts.some(d => d.area === a && d.id === form.district_id) }" :aria-selected="area === a" @click="area = a">{{ a }}</button></div>
      <div class="chips"><button v-for="d in visibleDistricts" :key="d.id" type="button" class="chip" :aria-pressed="form.district_id === d.id" @click="select('district_id', d.id)">{{ d.name }}</button></div>
    </div>
    <div class="field"><label for="sf-addr">地址</label><input id="sf-addr" v-model="form.address" class="input" maxlength="160" placeholder="镇街 · 路名门牌 · 楼层" autocomplete="off" /></div>
    <div class="grid-2">
      <div class="field"><label for="sf-price">人均</label><div class="affix"><span class="affix-pre mono">¥</span><input id="sf-price" v-model.number="form.price" class="input" type="number" inputmode="numeric" min="0" max="100000" step="1" placeholder="50" /><span class="affix-post">/人</span></div></div>
      <div class="field"><label for="sf-hours">营业时间</label><input id="sf-hours" v-model="form.hours" class="input" maxlength="60" placeholder="11:00–02:00" autocomplete="off" /></div>
    </div>
    <div class="group" :class="{ open: distanceOpen }">
      <button type="button" class="group-head" :aria-expanded="distanceOpen" @click="distanceOpen = !distanceOpen"><AppIcon name="car" :size="18" /><span>距离</span><span v-if="!distanceOpen" class="group-sum mono">{{ [form.drive_km && `${form.drive_km}km`, form.drive_min && `${form.drive_min}min`].filter(Boolean).join(' · ') || (form.straight_km ? `直线 ${form.straight_km}km` : '') }}</span><span class="spacer" /><span class="caret" /></button>
      <div class="group-body" :inert="!distanceOpen"><div class="group-inner"><div class="grid-3">
        <div v-for="item in [{ key: 'drive_km', label: '驾车', unit: 'km', placeholder: '8.4', step: '.1' }, { key: 'drive_min', label: '车程', unit: 'min', placeholder: '25', step: '1' }, { key: 'straight_km', label: '直线', unit: 'km', placeholder: '5.8', step: '.1' }]" :key="item.key" class="field"><label :for="`sf-${item.key}`">{{ item.label }}</label><div class="affix"><input :id="`sf-${item.key}`" v-model.number="form[item.key]" class="input" type="number" inputmode="decimal" min="0" :step="item.step" :placeholder="item.placeholder" /><span class="affix-post mono">{{ item.unit }}</span></div></div>
      </div></div></div>
    </div>
    <div class="field"><span class="field-label">方式</span><div class="chips"><button type="button" class="chip mode" :aria-pressed="form.dine_in" @click="form.dine_in = !form.dine_in"><AppIcon name="bowl" :size="15" />到店</button><button type="button" class="chip mode" :aria-pressed="form.delivery" @click="form.delivery = !form.delivery"><AppIcon name="bike" :size="15" />外卖</button></div></div>
    <div v-if="form.delivery" class="field"><span class="field-label">外卖送达点</span><div class="chips"><button v-for="s in ['城莞', '智汇城']" :key="s" type="button" class="chip" :aria-pressed="!customSpot && form.delivery_spot === s" @click="spot(s)">{{ s }}</button><button type="button" class="chip" :aria-pressed="customSpot" @click="otherSpot">其他</button></div><input v-if="customSpot" v-model="form.delivery_spot" class="input" maxlength="20" placeholder="送达点" aria-label="送达点" /></div>
  </div>
</template>
<style scoped>
.shop { --gap: 22px; }
.req { color: var(--accent); }
.name-input { font-size: var(--fs-lg); min-height: 52px; font-weight: 600; }
.input.invalid { border-color: var(--danger); }
.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.chips .chip { height: 40px; padding: 0 14px; }
.swatch { width: 12px; height: 12px; border-radius: 50%; box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 25%, transparent); }
.cat-chip.on { border-color: currentColor; font-weight: 600; }
.cat-chip.on .swatch { background: currentColor !important; }
.areas { display: flex; gap: 2px; overflow-x: auto; scrollbar-width: none; border-bottom: 1px solid var(--line); margin-bottom: 4px; }
.area-tab { position: relative; flex-shrink: 0; height: 40px; padding: 0 12px; border: 0; background: none; font-size: var(--fs-sm); color: var(--ink-3); }
.area-tab.on { color: var(--ink); font-weight: 600; }
.area-tab.on:after { content: ''; position: absolute; bottom: 0; left: 10px; right: 10px; height: 2px; background: var(--accent); border-radius: 2px; }
.area-tab.has:before { content: ''; position: absolute; top: 9px; right: 4px; width: 5px; height: 5px; background: var(--accent); border-radius: 50%; }
.grid-2, .grid-3 { display: grid; gap: 14px; }
.grid-2 { grid-template-columns: 1fr 1fr; }
.grid-3 { grid-template-columns: repeat(3, 1fr); }
.affix { display: flex; align-items: center; position: relative; }
.affix .input { flex: 1; min-width: 0; }
.affix-pre { position: absolute; left: 14px; color: var(--ink-3); pointer-events: none; }
.affix-pre + .input { padding-left: 30px; }
.affix-post { position: absolute; right: 12px; color: var(--ink-3); font-size: var(--fs-xs); pointer-events: none; }
.affix .input:has(+ .affix-post) { padding-right: 40px; }
.affix input[type=number] { appearance: textfield; }
.affix input::-webkit-inner-spin-button, .affix input::-webkit-outer-spin-button { appearance: none; margin: 0; }
.group { border: 1px solid var(--line); border-radius: var(--radius-md); background: var(--bg-elev); }
.group-head { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 48px; padding: 0 14px; border: 0; background: none; text-align: left; color: var(--ink-2); font-size: var(--fs-sm); font-weight: 600; }
.group-sum { font-size: var(--fs-xs); color: var(--ink-3); font-weight: 400; }
.caret { width: 8px; height: 8px; border-right: 1.6px solid var(--ink-3); border-bottom: 1.6px solid var(--ink-3); transform: translateY(-2px) rotate(45deg); transition: transform var(--dur); }
.open .caret { transform: translateY(2px) rotate(-135deg); }
.group-body { display: grid; grid-template-rows: 0fr; transition: grid-template-rows var(--dur); }
.open .group-body { grid-template-rows: 1fr; }
.group-inner { overflow: hidden; }
.group-inner > .grid-3 { padding: 0 14px 14px; }
.mode[aria-pressed=true] { background: var(--accent-soft); color: var(--accent-ink); border-color: transparent; font-weight: 600; }
.dup { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; padding: 8px 12px; border-radius: var(--radius-sm); background: var(--amber-soft); font-size: var(--fs-xs); }
.dup-label { display: inline-flex; align-items: center; gap: 4px; color: var(--amber); font-weight: 600; }
.dup-link { color: var(--ink); text-decoration: underline; text-underline-offset: 3px; }
@media (max-width: 520px) { .grid-2 { grid-template-columns: 1fr; } .grid-3 { gap: 8px; } }
</style>
