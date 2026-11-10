<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import AppIcon from '@/components/AppIcon.vue';
import EmptyState from '@/components/EmptyState.vue';
import SubmitShopFields from '@/components/SubmitShopFields.vue';
import SubmitLetterPreview from '@/components/SubmitLetterPreview.vue';
import { useTaxonomy } from '@/composables/useTaxonomy.js';
import { useViewport } from '@/composables/useViewport.js';
import { useAuth } from '@/composables/useAuth.js';
import { getEntry, saveEntry, uploadCover } from '@/services/entries.service.js';
import { reviewEntry } from '@/services/admin.service.js';
import { toast } from '@/composables/useToast.js';
import { errorMessage } from '@/lib/errors.js';
import { validateImage } from '@/lib/image.js';
import { KIND_LABELS } from '@/lib/constants.js';
const props = defineProps({ id: { type: Number, default: null } });
const { categories, districts, tags, load } = useTaxonomy();
const { wide } = useViewport();
const { user, account, isAdmin, isBanned } = useAuth();
const initial = () => ({ kind: 'recommend', name: '', category_id: null, district_id: null, address: '', price: '', straight_km: '', drive_km: '', drive_min: '', dine_in: true, delivery: false, delivery_spot: '', hours: '', letter: '', tips: '', cover_url: '', tag_ids: [], status: 'published', is_featured: false });
const form = reactive(initial());
const isEdit = computed(() => Boolean(props.id));
const avoid = computed(() => form.kind === 'avoid');
const step = ref(1);
const steps = computed(() => ['店铺', '标签', avoid.value ? '理由' : '推荐语', '预览']);
const loading = ref(false);
const loadError = ref('');
const denied = ref(false);
const original = ref(null);
const saving = ref(false);
const showErrors = ref(false);
const photos = ref([]);
const selected = ref(null);
const dragging = ref(null);
const photoInput = ref(null);
const result = ref(null);
const draft = ref(null);
const draftKey = computed(() => `frp-submit-draft:${user.value?.id}`);
const uploading = computed(() => photos.value.some(p => p.uploading));
const preview = computed(() => {
  const category = categories.value.find(c => c.id === form.category_id);
  const district = districts.value.find(d => d.id === form.district_id);
  return { ...form, id: props.id || 0, name: form.name.trim(), category_name: category?.name, category_hue: category?.hue, district_name: district?.name, area: district?.area, price: form.price === '' ? null : form.price, cover_url: photos.value[0]?.url || photos.value[0]?.preview || '', tag_names: tags.value.filter(t => form.tag_ids.includes(t.id)).map(t => t.name), rating_count: 0, rating_avg: 0 };
});
async function loadEntry() {
  loading.value = true;
  loadError.value = '';
  try {
    const entry = await getEntry(props.id);
    if (!entry) throw new Error('没有找到这条推荐');
    original.value = entry;
    if (!isAdmin.value && (entry.author_id !== user.value?.id || entry.status === 'published')) { denied.value = true; return; }
    for (const key of Object.keys(form)) if (entry[key] != null) form[key] = entry[key];
    photos.value = [...new Set([entry.cover_url, ...(entry.photos || [])].filter(Boolean))].slice(0, 9).map(url => ({ key: crypto.randomUUID(), url }));
  } catch (e) { loadError.value = errorMessage(e); }
  finally { loading.value = false; }
}
onMounted(async () => {
  await load().catch(e => toast.error(errorMessage(e)));
  if (props.id) await loadEntry();
  else if (user.value) {
    try { const saved = JSON.parse(localStorage.getItem(draftKey.value)); if (saved?.form) draft.value = saved; } catch {}
  }
});
let draftTimer;
watch([form, photos], () => {
  if (isEdit.value || result.value || !user.value) return;
  clearTimeout(draftTimer);
  draftTimer = setTimeout(() => {
    if (!form.name.trim() && !form.letter.trim() && !form.address.trim() && !form.category_id && !photos.value.length) return;
    try { localStorage.setItem(draftKey.value, JSON.stringify({ form, photos: photos.value.filter(p => p.url).map(p => p.url), savedAt: Date.now() })); draft.value = null; } catch {}
  }, 600);
}, { deep: true });
function discardDraft() { localStorage.removeItem(draftKey.value); draft.value = null; }
function restoreDraft() {
  clearTimeout(draftTimer);
  Object.assign(form, initial(), draft.value.form);
  photos.value = (draft.value.photos || []).map(url => ({ key: crypto.randomUUID(), url }));
  draft.value = null;
}
function go(next) {
  if (next > 1 && !form.name.trim()) { showErrors.value = true; toast.error('请填写店名'); return; }
  step.value = next;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function toggleTag(id) { form.tag_ids = form.tag_ids.includes(id) ? form.tag_ids.filter(t => t !== id) : [...form.tag_ids, id]; }
function setStatus(status) {
  form.status = status;
  if (status !== 'published') form.is_featured = false;
}
async function onPhotos(event) {
  const files = [...(event.target.files || [])];
  event.target.value = '';
  if (files.length > 9 - photos.value.length) toast.info('最多 9 张');
  for (const file of files.slice(0, 9 - photos.value.length)) {
    let photo;
    try {
      await validateImage(file, 'covers');
      photo = reactive({ key: crypto.randomUUID(), preview: URL.createObjectURL(file), url: '', uploading: true });
      photos.value.push(photo);
      photo.url = await uploadCover(file);
    } catch (e) { if (photo) removePhoto(photo.key); toast.error(errorMessage(e)); }
    finally { if (photo) photo.uploading = false; }
  }
}
function removePhoto(key) {
  const index = photos.value.findIndex(p => p.key === key);
  if (index < 0) return;
  const [photo] = photos.value.splice(index, 1);
  if (photo.preview) URL.revokeObjectURL(photo.preview);
  if (selected.value === key) selected.value = null;
}
function movePhoto(key, to) {
  const from = photos.value.findIndex(p => p.key === key);
  if (from < 0 || to < 0 || to >= photos.value.length || from === to) return;
  photos.value.splice(to, 0, photos.value.splice(from, 1)[0]);
}
const selectedIndex = computed(() => photos.value.findIndex(p => p.key === selected.value));
async function submit() {
  showErrors.value = true;
  if (!form.name.trim()) { toast.error('请填写店名'); if (!wide.value) go(1); document.getElementById('sf-name')?.focus(); return; }
  if (saving.value || uploading.value) return;
  saving.value = true;
  try {
    const urls = photos.value.filter(p => p.url).map(p => p.url);
    const payload = { ...form, id: props.id || null, name: form.name.trim(), cover_url: urls[0] || null, photos: urls, status: isAdmin.value ? form.status : null, delivery_spot: form.delivery ? form.delivery_spot.trim() || null : null };
    for (const key of ['price', 'drive_km', 'straight_km', 'drive_min']) payload[key] = form[key] === '' || form[key] == null ? null : Number(form[key]);
    const id = await saveEntry(payload);
    if (isAdmin.value && form.status !== (isEdit.value ? original.value.status : 'published')) {
      await reviewEntry(Number(id || props.id), form.status, form.status === 'rejected' ? original.value?.reject_reason : null);
    }
    clearTimeout(draftTimer);
    if (!isEdit.value) discardDraft();
    result.value = { id: Number(id || props.id), name: payload.name, status: isAdmin.value ? form.status : 'pending' };
    window.scrollTo({ top: 0 });
  } catch (e) { toast.error(errorMessage(e)); }
  finally { saving.value = false; }
}
function again() {
  if (isEdit.value) { location.assign('/submit'); return; }
  for (const photo of photos.value) if (photo.preview) URL.revokeObjectURL(photo.preview);
  photos.value = []; Object.assign(form, initial()); result.value = null; step.value = 1; showErrors.value = false;
}
onBeforeUnmount(() => { clearTimeout(draftTimer); photos.value.forEach(p => p.preview && URL.revokeObjectURL(p.preview)); });
</script>

<template>
  <div class="submit container" :class="{ avoid }">
    <EmptyState v-if="isBanned" icon="lock" title="账号已被限制" class="state"><RouterLink to="/" class="btn">回到首页</RouterLink></EmptyState>
    <div v-else-if="loading" class="loading"><div class="skeleton" style="width: 220px; height: 42px" /><div class="skeleton" style="height: 320px; margin-top: 28px" /></div>
    <EmptyState v-else-if="loadError" icon="warning" :title="loadError" class="state"><button class="btn" @click="loadEntry">重试</button></EmptyState>
    <EmptyState v-else-if="denied" icon="lock" :title="original?.status === 'published' ? '已发布的条目无法修改' : '无法修改'" class="state"><RouterLink :to="`/entry/${id}`" class="btn">查看条目</RouterLink></EmptyState>
    <section v-else-if="result" class="sealed" aria-live="polite">
      <div class="scene" aria-hidden="true"><div class="envelope"><span class="env-back" /><span class="env-paper"><span class="mono">No.{{ String(result.id).padStart(3, '0') }}</span><strong class="serif">{{ result.name }}</strong><span class="paper-line" /><span class="paper-line short" /></span><span class="env-pocket" /><span class="env-flap" /><span class="seal serif">研</span></div><span class="stamp big-stamp">{{ result.status === 'published' ? '已发布' : '已投递' }}</span></div>
      <h2 class="serif">{{ result.status === 'published' ? '已发布' : '已投递，等待审核' }}</h2><p class="mono muted">No.{{ String(result.id).padStart(3, '0') }} · {{ result.name }}</p><div class="result-actions"><RouterLink :to="`/entry/${result.id}`" class="btn btn-primary btn-lg">查看</RouterLink><button class="btn btn-lg" @click="again">再写一封</button></div>
    </section>
    <template v-else>
      <div v-if="isAdmin && isEdit" class="admin-edit-note">
        <AppIcon name="shield" :size="18" />
        <span><strong>管理员修订</strong> · 可修改全部店铺资料、推荐内容、标签和照片，原作者与发布时间保持不变。</span>
        <span v-if="original?.author_name" class="admin-author">原作者：{{ original.author_name }}</span>
      </div>
      <header class="head"><div><p class="eyebrow">{{ isEdit ? 'Revision' : 'Field Notes · 投稿' }}</p><h1 class="title">{{ isEdit ? '修改' : '写' }}{{ KIND_LABELS[form.kind] }}</h1></div><div class="kind-switch" :class="{ right: avoid }" role="radiogroup" aria-label="类型"><span class="thumb" /><button v-for="kind in ['recommend', 'avoid']" :key="kind" type="button" role="radio" class="opt" :class="{ on: form.kind === kind }" :aria-checked="form.kind === kind" @click="form.kind = kind"><AppIcon :name="kind === 'recommend' ? 'mail' : 'warning'" :size="16" />{{ KIND_LABELS[kind] }}</button></div></header>
      <div v-if="draft" class="draft-bar"><AppIcon name="mail" :size="16" /><span>未写完的信 {{ draft.form.name ? `·「${draft.form.name}」` : '' }}</span><span class="spacer" /><button type="button" class="btn btn-sm btn-ghost" @click="discardDraft">丢弃</button><button type="button" class="btn btn-sm btn-ink" @click="restoreDraft">恢复</button></div>
      <div v-if="original?.status === 'rejected'" class="reject"><span class="stamp">退回</span><div><strong>未通过审核</strong><p>{{ original.reject_reason }}</p></div></div>
      <ol v-if="!wide" class="progress" aria-label="步骤"><li v-for="(label, index) in steps" :key="label" :class="{ on: step === index + 1, done: step > index + 1 }"><button type="button" class="pstep" :aria-current="step === index + 1 ? 'step' : undefined" @click="go(index + 1)"><span class="pdot mono"><AppIcon v-if="step > index + 1" name="check" :size="12" /><template v-else>{{ index + 1 }}</template></span><span class="plabel">{{ label }}</span></button></li></ol>
      <div class="layout">
        <form class="sheet" novalidate @submit.prevent="submit">
          <section v-show="wide || step === 1" class="sec panel rise"><h2 v-if="wide" class="sec-title"><span class="sec-no mono">01</span>店铺</h2><SubmitShopFields :form="form" :entry-id="id" :show-errors="showErrors" /></section>
          <section v-show="wide || step === 2" class="sec panel rise"><h2 v-if="wide" class="sec-title"><span class="sec-no mono">02</span>标签</h2><div class="chips"><button v-for="tag in tags" :key="tag.id" type="button" class="chip tag" :aria-pressed="form.tag_ids.includes(tag.id)" @click="toggleTag(tag.id)"><AppIcon :name="form.tag_ids.includes(tag.id) ? 'check' : 'tag'" :size="13" />{{ tag.name }}</button></div><p v-if="form.tag_ids.length" class="count mono">已选 {{ form.tag_ids.length }}</p></section>
          <section v-show="wide || step === 3" class="sec panel rise"><h2 v-if="wide" class="sec-title"><span class="sec-no mono">03</span>{{ avoid ? '理由' : '推荐语' }}</h2><div class="stack letter-fields"><div class="field"><label for="sf-letter">{{ avoid ? '避雷理由' : '推荐语' }}</label><div class="letter-paper"><span class="salute serif">{{ avoid ? '各位同学请注意：' : '致 城大（东莞）的同学们：' }}</span><textarea id="sf-letter" v-model="form.letter" class="paper-text serif" maxlength="2000" :placeholder="avoid ? '踩到了什么雷' : '招牌菜、口味、值得专程去的理由'" rows="8" /><span class="counter mono">{{ form.letter.length }}/2000</span></div></div><div class="field"><label for="sf-tips">备注</label><textarea id="sf-tips" v-model="form.tips" class="textarea tips" maxlength="500" placeholder="位置、排队、点单建议" rows="3" /><span class="field-hint mono counter-sm">{{ form.tips.length }}/500</span></div></div>
            <div class="field photos-field"><span class="field-label">照片</span><ul class="photo-grid"><li v-for="(photo, index) in photos" :key="photo.key" class="tile" :class="{ selected: selected === photo.key }" :draggable="!photo.uploading" @dragstart="dragging = photo.key" @dragenter.prevent="dragging && movePhoto(dragging, index)" @dragover.prevent @dragend="dragging = null" @drop.prevent="dragging = null"><button type="button" class="tile-btn" :aria-label="`第 ${index + 1} 张`" :aria-pressed="selected === photo.key" @click="selected = selected === photo.key ? null : photo.key"><img :src="photo.url || photo.preview" alt="" /></button><span v-if="index === 0" class="cover-tag">封面</span><span v-if="photo.uploading" class="photo-busy"><span class="spin" /></span><button type="button" class="remove" aria-label="移除" @click="removePhoto(photo.key)"><AppIcon name="x" :size="14" /></button></li><li v-if="photos.length < 9" class="tile"><button type="button" class="add" @click="photoInput?.click()"><AppIcon name="camera" :size="24" /><span class="mono">{{ photos.length }}/9</span></button></li></ul><input ref="photoInput" type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden @change="onPhotos" /><div v-if="selectedIndex !== -1" class="tools"><button type="button" class="btn btn-sm" :disabled="selectedIndex === 0" @click="movePhoto(selected, 0)">设为封面</button><button type="button" class="btn btn-sm" :disabled="selectedIndex === 0" @click="movePhoto(selected, selectedIndex - 1)">前移</button><button type="button" class="btn btn-sm" :disabled="selectedIndex === photos.length - 1" @click="movePhoto(selected, selectedIndex + 1)">后移</button></div></div>
          </section>
          <div v-if="!wide && step === 4" class="mobile-preview"><SubmitLetterPreview :entry="preview" :author-name="account?.display_name" /></div>
          <section v-if="isAdmin && (wide || step === 4)" class="sec panel admin-state">
            <h2 v-if="wide" class="sec-title"><span class="sec-no mono">04</span>发布管理</h2>
            <div class="field"><span class="field-label">状态</span><div class="chips"><button v-for="status in ['published', 'pending', ...(original?.status === 'rejected' ? ['rejected'] : [])]" :key="status" type="button" class="chip" :aria-pressed="form.status === status" @click="setStatus(status)">{{ { published: '已发布', pending: '待审核', rejected: '未通过' }[status] }}</button></div></div>
            <div class="field"><span class="field-label">首页展示</span><div class="chips"><button type="button" class="chip" :aria-pressed="form.is_featured" :disabled="form.status !== 'published'" @click="form.is_featured = !form.is_featured"><AppIcon name="star" :size="14" />{{ form.is_featured ? '已设为精选' : '设为精选' }}</button></div></div>
          </section>
          <div v-if="wide" class="submit-row"><RouterLink v-if="isEdit" :to="`/entry/${id}`" class="btn btn-lg btn-ghost">取消</RouterLink><span class="spacer" /><button type="submit" class="btn btn-primary btn-lg seal-btn" :disabled="saving || uploading"><AppIcon name="mail" :size="18" />{{ saving ? '提交中…' : isAdmin ? (form.status === 'published' ? '发布' : '保存') : isEdit ? '重新投递' : '封缄投递' }}</button></div>
        </form>
        <aside v-if="wide" class="aside"><div class="aside-inner"><p class="eyebrow aside-label">Preview</p><SubmitLetterPreview :entry="preview" :author-name="account?.display_name" /></div></aside>
      </div>
      <div v-if="!wide" class="stepbar"><button v-if="step > 1" type="button" class="btn btn-lg btn-icon back" aria-label="上一步" @click="go(step - 1)"><AppIcon name="arrowLeft" :size="18" /></button><button v-if="step < 4" type="button" class="btn btn-lg btn-ink grow" @click="go(step + 1)">下一步 · {{ steps[step] }}</button><button v-else type="button" class="btn btn-lg btn-primary grow" :disabled="saving || uploading" @click="submit"><AppIcon name="mail" :size="18" />{{ saving ? '提交中…' : isAdmin ? (form.status === 'published' ? '发布' : '保存') : isEdit ? '重新投递' : '封缄投递' }}</button></div>
    </template>
  </div>
</template>

<style scoped>
.submit { padding-top: clamp(20px, 4vw, 40px); padding-bottom: 48px; }
.submit.avoid { --accent: var(--danger); --accent-ink: var(--danger); --accent-soft: var(--danger-soft); --accent-wash: var(--danger-soft); }
.state { padding-block: 64px; }
.admin-edit-note { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 12px; margin-bottom: 20px; padding: 12px 16px; border: 1px solid var(--accent-soft); border-radius: var(--radius-md); background: var(--accent-wash); color: var(--accent-ink); font-size: var(--fs-sm); }
.admin-edit-note > svg { flex-shrink: 0; }
.admin-author { margin-left: auto; color: var(--ink-2); font-size: var(--fs-xs); }
.admin-state { display: grid; gap: 18px; }
.admin-state .sec-title { margin-bottom: 0; }
.head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 16px 24px; margin-bottom: 24px; }
.title { font-size: var(--fs-2xl); margin-top: 4px; }
.avoid .title { color: var(--danger); }
.kind-switch { display: inline-flex; padding: 4px; position: relative; border: 1px solid var(--line); border-radius: var(--radius-pill); background: var(--surface-2); }
.thumb { position: absolute; top: 4px; bottom: 4px; left: 4px; width: calc(50% - 4px); border-radius: var(--radius-pill); background: var(--surface); box-shadow: var(--shadow-1); transition: transform var(--dur); }
.right .thumb { transform: translateX(100%); }
.opt { position: relative; display: inline-flex; justify-content: center; align-items: center; gap: 6px; min-width: 108px; height: 40px; padding: 0 16px; border: 0; background: none; font-size: var(--fs-sm); font-weight: 600; color: var(--ink-3); }
.opt.on { color: var(--ink); }.right .opt.on { color: var(--danger); }
.layout { display: grid; grid-template-columns: minmax(0, 1fr) minmax(300px, 380px); align-items: start; gap: clamp(24px, 3vw, 48px); }
.sheet { display: flex; flex-direction: column; gap: 20px; min-width: 0; }
.sec-title { display: flex; align-items: baseline; gap: 12px; margin-bottom: 20px; font-size: var(--fs-lg); }
.sec-no { font-size: var(--fs-xs); font-weight: 400; color: var(--accent); letter-spacing: .1em; }
.chips { display: flex; flex-wrap: wrap; gap: 8px; }.chips .chip { height: 40px; padding: 0 14px; }
.tag[aria-pressed=true] { background: var(--accent); border-color: var(--accent); color: var(--accent-contrast); }
.count { margin-top: 12px; font-size: var(--fs-xs); color: var(--ink-3); }
.letter-fields { --gap: 22px; }
.letter-paper { --rule: 32px; position: relative; border-radius: var(--radius-sm) var(--radius-sm) var(--radius-lg) var(--radius-sm); border: 1px solid var(--line); background-color: var(--bg-elev); background-image: linear-gradient(90deg, transparent 22px, color-mix(in srgb, var(--accent) 30%, transparent) 22px 23px, transparent 23px), repeating-linear-gradient(180deg, transparent 0 calc(var(--rule) - 1px), var(--line) calc(var(--rule) - 1px) var(--rule)); background-position: 0 0, 0 22px; box-shadow: var(--shadow-1); padding: 22px 22px 34px 34px; }
.letter-paper:focus-within { border-color: var(--accent); box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent) 14%, transparent); }
.salute { display: block; height: var(--rule); line-height: var(--rule); color: var(--ink-2); font-weight: 600; }
.paper-text { display: block; width: 100%; min-height: calc(var(--rule) * 7); resize: vertical; font-size: 16px; line-height: var(--rule); color: var(--ink); border: 0; background: none; outline: none; padding: 0; }
.paper-text::placeholder { color: var(--ink-3); }.counter { position: absolute; bottom: 10px; right: 14px; color: var(--ink-3); font-size: 11px; }.counter-sm { align-self: flex-end; }.tips { min-height: 88px; }
.photos-field { margin-top: 22px; }.photo-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 10px; margin: 0; padding: 0; list-style: none; }
.tile { position: relative; aspect-ratio: 1; border-radius: var(--radius-md); background: var(--surface-2); overflow: hidden; }.tile.selected { box-shadow: 0 0 0 2px var(--surface), 0 0 0 4px var(--accent); }.tile-btn { display: block; width: 100%; height: 100%; border: 0; padding: 0; cursor: grab; }.tile img { width: 100%; height: 100%; object-fit: cover; }.cover-tag { position: absolute; bottom: 6px; left: 6px; padding: 1px 7px; background: var(--accent); color: var(--accent-contrast); border-radius: var(--radius-xs); font-size: 11px; }.remove { position: absolute; top: 6px; right: 6px; width: 24px; height: 24px; display: grid; place-items: center; border: 0; border-radius: 50%; background: #0008; color: #fff; }.add { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; border: 1.5px dashed var(--line-strong); border-radius: var(--radius-md); background: var(--bg-elev); color: var(--ink-3); font-size: var(--fs-xs); }.photo-busy { position: absolute; inset: 0; display: grid; place-items: center; background: var(--overlay); color: white; }.tools { display: flex; gap: 8px; margin-top: 12px; }
.submit-row { display: flex; align-items: center; gap: 12px; padding-top: 4px; }.seal-btn { min-width: 168px; }.aside { position: sticky; top: calc(var(--nav-h) + 24px); }.aside-inner { max-height: calc(100dvh - var(--nav-h) - 48px); overflow-y: auto; scrollbar-width: thin; padding: 2px 4px 8px; }.aside-label { margin-bottom: 10px; }
.draft-bar { display: flex; align-items: center; gap: 10px; padding: 6px 8px 6px 14px; min-height: 48px; margin-bottom: 20px; border: 1px dashed var(--line-strong); border-radius: var(--radius-md); background: var(--bg-elev); font-size: var(--fs-sm); }.reject { display: flex; align-items: center; gap: 18px; margin-bottom: 20px; padding: 14px 18px; border-radius: var(--radius-md); background: var(--danger-soft); color: var(--danger); }
.progress { display: grid; grid-template-columns: repeat(4, 1fr); margin: 0 0 20px; padding: 0; list-style: none; }.progress li { position: relative; }.progress li + li:before { content: ''; position: absolute; top: 19px; left: calc(16px - 50%); right: calc(50% + 16px); height: 2px; background: var(--line); }.progress li.on:before, .progress li.done:before { background: var(--accent); }.pstep { display: flex; flex-direction: column; align-items: center; gap: 4px; width: 100%; min-height: 48px; padding: 6px 0 0; border: 0; background: none; color: var(--ink-3); font-size: var(--fs-xs); }.pdot { display: grid; place-items: center; width: 26px; height: 26px; border: 1.5px solid var(--line-strong); border-radius: 50%; background: var(--surface); font-size: 12px; }.on .pdot { background: var(--accent); border-color: var(--accent); color: var(--accent-contrast); transform: scale(1.12); }.done .pdot { border-color: var(--accent); color: var(--accent); }.on .plabel { color: var(--ink); font-weight: 600; }
.stepbar { position: sticky; bottom: calc(var(--tabbar-h) + var(--safe-bottom)); z-index: 5; display: flex; gap: 10px; margin: 8px calc(-1 * clamp(16px, 4vw, 40px)) 0; padding: 12px clamp(16px, 4vw, 40px); border-top: 1px solid var(--line); background: color-mix(in srgb, var(--bg) 88%, transparent); backdrop-filter: blur(10px); }.grow { flex: 1; }.back { flex-shrink: 0; width: 48px; }.spin { width: 16px; height: 16px; border: 2px solid; border-right-color: transparent; border-radius: 50%; animation: spin .7s linear infinite; }
.sealed { display: flex; flex-direction: column; align-items: center; text-align: center; padding: clamp(32px, 8vw, 72px) 16px; }.scene { position: relative; width: min(300px, 80vw); aspect-ratio: 3/2; margin-bottom: 36px; perspective: 800px; }.envelope { position: absolute; inset: 0; }.env-back, .env-pocket, .env-flap { position: absolute; inset: 0; border-radius: var(--radius-sm); }.env-back { background: var(--surface-3); box-shadow: var(--shadow-2); }.env-paper { display: flex; flex-direction: column; gap: 8px; position: absolute; top: 8%; left: 9%; right: 9%; height: 84%; padding: 14px 16px; border: 1px solid var(--line); border-radius: var(--radius-xs); background: var(--surface); font-size: 11px; animation: paper-in .7s both; }.env-paper strong { color: var(--ink); font-size: var(--fs-base); }.paper-line { width: 100%; height: 6px; border-radius: 3px; background: var(--surface-2); }.paper-line.short { width: 64%; }.env-pocket { z-index: 2; background: var(--surface-2); clip-path: polygon(0 0, 50% 55%, 100% 0, 100% 100%, 0 100%); }.env-flap { z-index: 3; height: 62%; background: var(--surface-3); clip-path: polygon(0 0, 100% 0, 50% 100%); transform-origin: top; animation: close .52s .72s both; }.seal { position: absolute; top: 62%; left: 50%; z-index: 4; display: grid; place-items: center; width: 40px; height: 40px; margin: -20px 0 0 -20px; border-radius: 50%; background: var(--accent); color: var(--accent-contrast); font-size: 18px; font-weight: 800; box-shadow: 0 0 0 4px var(--accent-soft); animation: pop .42s 1.18s both; }.big-stamp { position: absolute; z-index: 5; top: -14%; right: -10%; padding: 8px 16px; border-width: 3px; background: var(--surface); animation: stamp-in .52s 1.5s both; }.sealed h2 { font-size: var(--fs-xl); }.result-actions { display: flex; gap: 12px; margin-top: 28px; }
@keyframes spin { to { transform: rotate(360deg); } }@keyframes paper-in { from { opacity: 0; transform: translateY(-115%); } to { opacity: 1; transform: none; } }@keyframes close { from { transform: rotateX(180deg); } to { transform: rotateX(0); } }
@media (max-width: 899px) { .head { align-items: flex-start; }.layout { display: block; }.sheet { min-height: 50dvh; }.sec.panel { padding: 0; border: 0; border-radius: 0; background: none; box-shadow: none; }.sheet > [style*="display: none"] { display: none !important; }.mobile-preview { padding-bottom: 12px; } }
@media (prefers-reduced-motion: reduce) { .env-paper, .env-flap, .seal, .big-stamp { animation: none; } }
</style>
