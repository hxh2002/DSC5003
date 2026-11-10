<script setup>
import { computed, reactive, ref, watch } from 'vue';
import AppIcon from './AppIcon.vue';
import { supabase } from '@/lib/supabase.js';
import { toast } from '@/composables/useToast.js';
import { confirm } from '@/composables/useConfirm.js';
import { errorMessage } from '@/lib/errors.js';
import { saveCategory, deleteCategory } from '@/services/admin.service.js';

const props = defineProps({ table: String, title: String, items: Array, areas: Array });
const emit = defineEmits(['changed']);
const drafts = reactive({});
const fresh = reactive({ name: '', area: '', hue: 180 });
const busy = ref(new Set());
const hueOpen = ref(null);
const maxLength = computed(() => ({ categories: 20, districts: 40, tags: 12 })[props.table]);
const areaList = computed(() => `admin-areas-${props.table}`);
watch(() => props.items, items => {
  for (const key of Object.keys(drafts)) delete drafts[key];
  for (const item of items) drafts[item.id] = { name: item.name, sort: item.sort, hue: item.hue ?? 24, area: item.area || '' };
}, { immediate: true });
function color(hue) {
  return { background: `oklch(var(--cover-l) var(--cover-c) ${hue})`, color: `oklch(var(--cover-ink-l) .1 ${hue})` };
}
function dirty(item) {
  const d = drafts[item.id];
  return d.name.trim() !== item.name || Number(d.sort) !== item.sort || (props.table === 'categories' && d.hue !== (item.hue ?? 24)) || (props.table === 'districts' && d.area !== (item.area || ''));
}
function reset(item) {
  Object.assign(drafts[item.id], { name: item.name, sort: item.sort, hue: item.hue ?? 24, area: item.area || '' });
  hueOpen.value = null;
}
async function save(item) {
  const key = item?.id || 'new';
  if (busy.value.has(key)) return;
  const d = item ? drafts[item.id] : fresh;
  const name = d.name.trim();
  if (!name || name.length > maxLength.value) return toast.error(`名称需为 1–${maxLength.value} 字`);
  if (props.table === 'districts' && d.area.trim().length > 12) return toast.error('区域最多 12 字');
  const sort = item ? Number(d.sort) : Math.max(0, ...props.items.map(i => i.sort || 0)) + 10;
  if (!Number.isInteger(sort)) return toast.error('排序须为整数');
  const payload = { name, sort };
  if (item) payload.id = item.id;
  if (props.table === 'categories') payload.hue = Number(d.hue);
  if (props.table === 'districts') payload.area = d.area.trim() || '其他';
  busy.value.add(key);
  try {
    if (props.table === 'categories') await saveCategory(payload);
    else {
      const { error } = item ? await supabase.from(props.table).update(payload).eq('id', item.id) : await supabase.from(props.table).insert(payload);
      if (error) throw error;
    }
    if (!item) fresh.name = '';
    hueOpen.value = null;
    toast.success(item ? '已保存' : '已添加');
    emit('changed');
  } catch (e) { toast.error(errorMessage(e)); }
  finally { busy.value.delete(key); }
}
async function remove(item) {
  if (!await confirm({ title: `删除「${item.name}」`, message: '已关联的条目将解除关联', confirmText: '删除', danger: true })) return;
  busy.value.add(item.id);
  try {
    if (props.table === 'categories') await deleteCategory(item.id);
    else {
      const { error } = await supabase.from(props.table).delete().eq('id', item.id);
      if (error) throw error;
    }
    toast.success('已删除'); emit('changed');
  } catch (e) { toast.error(errorMessage(e)); }
  finally { busy.value.delete(item.id); }
}
</script>

<template>
  <section class="tp panel">
    <header class="tp-head"><h3 class="serif">{{ title }}</h3><span class="mono muted">{{ items.length }}</span></header>
    <datalist v-if="table === 'districts'" :id="areaList"><option v-for="area in areas" :key="area" :value="area" /></datalist>
    <form class="add" @submit.prevent="save()">
      <div class="add-row">
        <input v-model="fresh.name" class="input" :maxlength="maxLength" :placeholder="`新${title}`" :aria-label="`新${title}`" />
        <input v-if="table === 'districts'" v-model="fresh.area" class="input area" :list="areaList" maxlength="12" placeholder="区域" aria-label="区域" />
        <button class="btn btn-ink btn-icon add-btn" aria-label="添加" :disabled="busy.has('new') || !fresh.name.trim()"><AppIcon name="plus" :size="18" /></button>
      </div>
      <div v-if="table === 'categories'" class="hue-picker"><span class="swatch serif" :style="color(fresh.hue)">{{ fresh.name.slice(0, 1) || '色' }}</span><input v-model.number="fresh.hue" class="range" type="range" min="0" max="359" aria-label="新品类色相" /><span class="mono val">{{ fresh.hue }}°</span></div>
    </form>
    <ul class="rows">
      <li v-for="item in items" :key="item.id" class="trow" :class="{ dirty: dirty(item), busy: busy.has(item.id) }">
        <div v-if="drafts[item.id]" class="trow-main">
          <button v-if="table === 'categories'" class="swatch serif" :style="color(drafts[item.id].hue)" aria-label="调整色相" :aria-expanded="hueOpen === item.id" @click="hueOpen = hueOpen === item.id ? null : item.id">{{ drafts[item.id].name.slice(0, 1) }}</button>
          <input v-model="drafts[item.id].name" class="input name" :maxlength="maxLength" aria-label="名称" @keydown.enter.prevent="save(item)" />
          <input v-if="table === 'districts'" v-model="drafts[item.id].area" class="input area" :list="areaList" maxlength="12" aria-label="区域" @keydown.enter.prevent="save(item)" />
          <input v-model.number="drafts[item.id].sort" class="input sort mono" type="number" step="1" aria-label="排序" @keydown.enter.prevent="save(item)" />
          <template v-if="dirty(item)"><button class="btn btn-sm btn-ghost btn-icon" aria-label="还原" :disabled="busy.has(item.id)" @click="reset(item)"><AppIcon name="refresh" :size="15" /></button><button class="btn btn-sm btn-primary btn-icon" aria-label="保存" :disabled="busy.has(item.id)" @click="save(item)"><AppIcon name="check" :size="16" /></button></template>
          <button v-else class="btn btn-sm btn-ghost btn-icon del" aria-label="删除" :disabled="busy.has(item.id)" @click="remove(item)"><AppIcon name="trash" :size="15" /></button>
        </div>
        <div v-if="table === 'categories' && hueOpen === item.id" class="hue-picker edit-hue"><input v-model.number="drafts[item.id].hue" class="range" type="range" min="0" max="359" aria-label="色相" /><span class="mono val">{{ drafts[item.id].hue }}°</span></div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.tp{display:flex;flex-direction:column;gap:14px;min-width:0;padding:18px}.tp-head{display:flex;justify-content:space-between;align-items:baseline}.tp-head h3{font-size:var(--fs-lg)}.tp-head .mono{font-size:var(--fs-xs)}.muted{color:var(--ink-3)}.add{display:flex;flex-direction:column;gap:10px;border-radius:var(--radius-md);border:1px dashed var(--line-strong);background:var(--bg-elev);padding:12px}.add-row{display:flex;gap:8px}.add-row .input{flex:1;min-width:0}.add-row .area{flex:0 0 96px}.add-btn{flex-shrink:0;width:44px;height:44px}.rows{display:flex;flex-direction:column;gap:6px;list-style:none;margin:0;padding:0}.trow{border-radius:var(--radius-sm)}.trow.dirty{background:var(--accent-wash)}.busy{opacity:.6;pointer-events:none}.trow-main{display:flex;align-items:center;gap:6px;padding:2px}.trow .input{background:transparent;border-color:transparent;min-height:40px;padding:6px 10px}.trow .input:hover{border-color:var(--line)}.trow .input:focus{border-color:var(--accent);background:var(--surface)}.trow .name{flex:1;min-width:0}.trow .area{flex:0 0 84px;min-width:0;color:var(--ink-2)}.trow .sort{flex:0 0 64px;min-width:0;text-align:right;font-size:var(--fs-sm);color:var(--ink-3)}.trow .btn-icon{flex-shrink:0;width:36px;height:36px}.swatch{display:grid;place-items:center;flex-shrink:0;width:36px;height:36px;border:0;border-radius:var(--radius-xs);font-size:16px;font-weight:800}.hue-picker{display:flex;align-items:center;gap:12px}.hue-picker .swatch{width:40px;height:40px;font-size:20px}.range{flex:1;min-width:0;height:10px;appearance:none;border-radius:6px;background:linear-gradient(90deg,#df9b9b,#d3ca8d,#9ace9d,#8bcaca,#9e9cde,#d893ce,#df9b9b);accent-color:var(--accent)}.val{width:40px;text-align:right;font-size:var(--fs-xs);color:var(--ink-3)}.edit-hue{padding:10px 8px 16px}.del{color:var(--ink-3)}.del:hover{color:var(--danger)}
</style>
