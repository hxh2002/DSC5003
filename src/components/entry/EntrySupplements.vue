<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import UserAvatar from '@/components/UserAvatar.vue';
import { useAuth } from '@/composables/useAuth.js';
import { errorMessage } from '@/lib/errors.js';
import { validateImage } from '@/lib/image.js';
import { addSupplement, listSupplements, removeUploadedPhoto, uploadSupplementPhoto } from '@/services/supplements.service.js';

const props = defineProps({ entryId: { type: Number, required: true }, open: Boolean });
const route = useRoute();
const { user, isLoggedIn, isBanned } = useAuth();
const loginLink = computed(() => ({ path: '/login', query: { redirect: route.fullPath } }));
const canPost = computed(() => props.open && isLoggedIn.value && !isBanned.value);
const rows = ref([]);
const count = ref(0);
const page = ref(0);
const loading = ref(false);
const listError = ref('');
const expanded = ref(false);
const notice = ref('');
const draft = ref(newDraft());
let generation = 0;
let request = 0;

function newDraft() {
  return { body: '', address: '', price: '', hours: '', tips: '', photos: [], uploading: false, saving: false, removing: false, error: '', retired: false };
}
const busy = computed(() => draft.value.uploading || draft.value.saving || draft.value.removing);
const hasContent = computed(() => ['body', 'address', 'price', 'hours', 'tips'].some((key) => String(draft.value[key]).trim()) || draft.value.photos.length > 0);
const fields = [
  { key: 'address', label: '补充地址', max: 300 },
  { key: 'hours', label: '补充营业时间', max: 200 },
  { key: 'tips', label: '补充提示', max: 1000 }
];

async function cleanup(d) {
  await Promise.allSettled(d.photos.map((url) => removeUploadedPhoto(url)));
}
function retireDraft() {
  const d = draft.value;
  d.retired = true;
  if (!d.saving) void cleanup(d);
  draft.value = newDraft();
  expanded.value = false;
  notice.value = '';
}
async function loadPage(target = page.value) {
  if (!props.open) return;
  const token = generation;
  const currentRequest = ++request;
  const id = props.entryId;
  loading.value = true;
  listError.value = '';
  page.value = target;
  rows.value = [];
  try {
    const result = await listSupplements(id, { offset: target * 20, limit: 20 });
    if (token !== generation || currentRequest !== request) return;
    rows.value = result.rows;
    count.value = result.count;
  } catch (e) {
    if (token === generation && currentRequest === request) listError.value = errorMessage(e);
  } finally {
    if (token === generation && currentRequest === request) loading.value = false;
  }
}
watch(() => [props.entryId, props.open], () => {
  generation++;
  request++;
  retireDraft();
  rows.value = [];
  count.value = 0;
  page.value = 0;
  listError.value = '';
  loading.value = false;
  void loadPage(0);
}, { immediate: true });
watch(() => user.value?.id, retireDraft);
onBeforeUnmount(() => { generation++; request++; retireDraft(); });

async function upload(event) {
  const files = Array.from(event.target.files || []);
  event.target.value = '';
  if (!files.length || !canPost.value || busy.value) return;
  const d = draft.value;
  d.error = '';
  if (d.photos.length + files.length > 9) {
    d.error = '每条补充最多 9 张图片，请减少选择后重试。';
    return;
  }
  d.uploading = true;
  try {
    for (const file of files) await validateImage(file, 'covers');
    for (const file of files) {
      if (d.retired) break;
      const url = await uploadSupplementPhoto(file);
      if (d.retired) {
        await removeUploadedPhoto(url);
        break;
      }
      d.photos.push(url);
    }
  } catch (e) {
    if (!d.retired) d.error = `上传失败：${errorMessage(e)}。已成功上传的图片已保留。`;
  } finally {
    d.uploading = false;
  }
}
async function removePhoto(url) {
  if (busy.value) return;
  const d = draft.value;
  d.removing = true;
  d.error = '';
  try {
    await removeUploadedPhoto(url);
    d.photos = d.photos.filter((photo) => photo !== url);
  } catch (e) {
    if (!d.retired) d.error = `移除失败：${errorMessage(e)}`;
  } finally {
    d.removing = false;
  }
}
async function submit() {
  if (!canPost.value || busy.value) return;
  const d = draft.value;
  d.error = '';
  notice.value = '';
  if (!hasContent.value) { d.error = '请至少填写一项内容或上传一张图片。'; return; }
  const payload = { photos: [...d.photos] };
  for (const [key, max] of [['body', 3000], ['address', 300], ['hours', 200], ['tips', 1000]]) {
    const text = d[key].trim();
    if (Array.from(text).length > max) { d.error = `内容超出长度限制（最多 ${max} 字）。`; return; }
    payload[key] = key === 'body' ? text : text || null;
  }
  const price = String(d.price).trim();
  if (price && (!Number.isFinite(Number(price)) || Number(price) < 0)) {
    d.error = '补充人均须为有限的非负数字。'; return;
  }
  payload.price = price ? Number(price) : null;
  const id = props.entryId;
  const token = generation;
  d.saving = true;
  try {
    await addSupplement(id, payload);
    d.photos = [];
    if (!d.retired && token === generation) {
      draft.value = newDraft();
      expanded.value = false;
      notice.value = '补充已公开发布；如需纠错，请新增一条补充。';
      void loadPage(0);
    }
  } catch (e) {
    if (!d.retired && token === generation) d.error = `发布失败：${errorMessage(e)}。草稿已保留，可重试。`;
  } finally {
    d.saving = false;
    if (d.retired) void cleanup(d);
  }
}
function fullTime(value) {
  return new Date(value).toLocaleString('zh-CN', {
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZoneName: 'short'
  });
}
</script>

<template>
  <section class="supplements" aria-label="公开补充">
    <header class="section-head">
      <div><span class="eyebrow">Supplementary Notes</span><h2 class="serif">研究员补充<span v-if="count" class="total mono">{{ count }}</span></h2></div>
      <button v-if="canPost" type="button" class="btn btn-ink" :aria-expanded="expanded" :disabled="busy" @click="expanded = !expanded">{{ expanded ? '收起表单' : '补充内容' }}</button>
    </header>
    <p class="hint">独立公开的补充记录，不覆盖原推荐或原有信息。发布后不可编辑、删除，纠错请新增记录。</p>
    <p v-if="!open" class="gate">条目审核通过后开放补充。</p>
    <p v-else-if="!isLoggedIn" class="gate">游客可阅读全部补充；<RouterLink :to="loginLink" class="login">登录后补充内容</RouterLink>。</p>
    <p v-else-if="isBanned" class="gate">账号已被限制，暂不能发布补充；仍可阅读公开记录。</p>
    <form v-if="expanded && canPost" class="paper composer" @submit.prevent="submit">
      <fieldset :disabled="busy">
        <legend class="serif">补上一页研究笔记</legend>
        <p class="hint">以下各项均选填，至少填写一项。提交后立即公开。</p>
        <label class="field">补充文字（最多 3000 字）<textarea v-model="draft.body" class="input" rows="4" maxlength="3000" /></label>
        <label v-for="field in fields" :key="field.key" class="field">{{ field.label }}（最多 {{ field.max }} 字）<textarea v-model="draft[field.key]" class="input" :rows="field.key === 'tips' ? 3 : 2" :maxlength="field.max" /></label>
        <label class="field">补充人均（元）<input v-model="draft.price" class="input" type="number" min="0" step="any" inputmode="decimal" placeholder="选填，0 表示免费" /></label>
        <label class="field">补充图片（{{ draft.photos.length }}/9）<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple :disabled="draft.photos.length >= 9" @change="upload" /></label>
        <p class="hint">每张最多 10 MB，支持 JPG、PNG、WebP、GIF；点击图片可查看原图。</p>
        <div v-if="draft.photos.length" class="photos">
          <div v-for="(photo, i) in draft.photos" :key="photo" class="preview">
            <a :href="photo" target="_blank" rel="noopener noreferrer" :aria-label="`查看待发布图片 ${i + 1}（新窗口）`"><img :src="photo" :alt="`待发布补充图片 ${i + 1}`" /></a>
            <button type="button" class="btn btn-sm" @click="removePhoto(photo)">移除第 {{ i + 1 }} 张</button>
          </div>
        </div>
      </fieldset>
      <p v-if="draft.error" class="error" role="alert">{{ draft.error }}</p>
      <p v-if="draft.uploading || draft.removing" role="status">{{ draft.uploading ? '图片上传中，请稍候…' : '正在移除图片…' }}</p>
      <button type="submit" class="btn btn-primary" :disabled="busy || !hasContent">{{ draft.saving ? '正在发布…' : '公开发布补充' }}</button>
    </form>
    <p v-if="notice" role="status" class="notice">{{ notice }}</p>
    <div v-if="open" class="feed" :aria-busy="loading">
      <p v-if="loading" class="state" role="status">正在翻阅补充记录…</p>
      <div v-else-if="listError" class="state" role="alert"><p>补充记录加载失败：{{ listError }}</p><button type="button" class="btn btn-sm" @click="loadPage()">重试</button></div>
      <p v-else-if="!rows.length" class="state">{{ page ? '本页暂无补充，请返回上一页。' : '还没有补充，欢迎添上你的研究发现。' }}</p>
      <template v-else>
        <article v-for="item in rows" :key="item.id" class="paper record">
          <header class="author">
            <RouterLink v-if="item.user_id" :to="`/u/${item.user_id}`" class="author-link"><UserAvatar :src="item.author_avatar" :name="item.author_name || '研究员'" :size="32" /><strong>{{ item.author_name || '研究员' }}</strong></RouterLink>
            <span v-else class="author-link"><UserAvatar name="已注销研究员" :size="32" /><strong>已注销研究员</strong></span>
            <time class="mono" :datetime="item.created_at">{{ fullTime(item.created_at) }}</time>
          </header>
          <p v-if="item.body" class="body serif">{{ item.body }}</p>
          <dl class="details">
            <template v-if="item.address"><dt>补充地址</dt><dd>{{ item.address }}</dd></template>
            <template v-if="item.price != null"><dt>补充人均</dt><dd>¥{{ item.price }} / 人</dd></template>
            <template v-if="item.hours"><dt>补充营业时间</dt><dd>{{ item.hours }}</dd></template>
            <template v-if="item.tips"><dt>补充提示</dt><dd>{{ item.tips }}</dd></template>
          </dl>
          <div v-if="item.photos?.length" class="record-photos"><p class="hint">补充图片 · 点击查看原图（新窗口）</p><div class="photos"><a v-for="(photo, i) in item.photos" :key="photo" :href="photo" target="_blank" rel="noopener noreferrer" :aria-label="`查看补充图片 ${i + 1}（新窗口）`"><img :src="photo" :alt="`补充图片 ${i + 1}`" loading="lazy" /></a></div></div>
        </article>
      </template>
      <nav v-if="count > 20 || page > 0" class="pagination" aria-label="补充分页">
        <button type="button" class="btn btn-sm" :disabled="loading || page === 0" @click="loadPage(page - 1)">上一页</button>
        <span class="mono">第 {{ page + 1 }} / {{ Math.max(page + 1, Math.ceil(count / 20)) }} 页</span>
        <button type="button" class="btn btn-sm" :disabled="loading || (page + 1) * 20 >= count" @click="loadPage(page + 1)">下一页</button>
      </nav>
    </div>
  </section>
</template>

<style scoped>
.supplements { min-width: 0; }
.section-head, .author, .author-link, .pagination { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.section-head { justify-content: space-between; margin-bottom: 10px; }
h2 { font-size: var(--fs-lg); }
.total { margin-left: 10px; font-size: var(--fs-sm); color: var(--ink-3); }
.hint, .gate { font-size: var(--fs-sm); color: var(--ink-2); line-height: 1.7; }
.gate { margin-top: 12px; padding: 12px; background: var(--surface-2); border-radius: var(--radius-sm); }
.login { text-decoration: underline; }
.paper { margin-top: 16px; border: 1px solid var(--line); border-radius: var(--radius-md); box-shadow: var(--shadow-1); padding: clamp(16px, 3vw, 28px); background: var(--surface); border-left: 3px solid var(--accent-soft); }
fieldset { border: 0; padding: 0; margin: 0 0 16px; min-width: 0; }
legend { font-weight: 700; margin-bottom: 8px; }
.field { display: flex; flex-direction: column; gap: 6px; margin-top: 14px; font-size: var(--fs-sm); }
.input { width: 100%; }
textarea { resize: vertical; }
input[type='file'] { width: 100%; min-width: 0; }
.photos { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-top: 10px; }
.photos a { display: block; }
.photos img { display: block; width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: var(--radius-sm); }
.preview { min-width: 0; }
.preview button { margin-top: 6px; width: 100%; padding-inline: 4px; }
.author { justify-content: space-between; border-bottom: 1px dashed var(--line); padding-bottom: 12px; margin-bottom: 12px; }
.author-link { min-width: 0; font-size: var(--fs-sm); word-break: break-word; }
a.author-link:hover { color: var(--accent); }
time { font-size: var(--fs-xs); color: var(--ink-3); }
.body, dd { white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.9; }
.body { background: repeating-linear-gradient(transparent 0 calc(1.9em - 1px), var(--line) calc(1.9em - 1px) 1.9em); }
.details { margin: 12px 0 0; }
dt { font-weight: 700; font-size: var(--fs-sm); color: var(--ink-2); margin-top: 8px; }
dd { margin: 0; }
.record-photos { margin-top: 16px; }
.error { color: var(--danger); margin-block: 12px; overflow-wrap: anywhere; }
.notice { color: var(--accent-ink); margin-top: 12px; }
.state { padding: 24px 0; color: var(--ink-3); line-height: 1.7; overflow-wrap: anywhere; }
.state button { margin-top: 10px; }
.pagination { justify-content: center; margin-top: 20px; font-size: var(--fs-sm); }
@media (max-width: 420px) { .photos { gap: 6px; } .preview button { font-size: 11px; } }
</style>
