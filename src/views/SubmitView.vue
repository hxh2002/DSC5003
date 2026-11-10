<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import AppIcon from '@/components/AppIcon.vue';
import { useTaxonomy } from '@/composables/useTaxonomy.js';
import { getEntry, saveEntry, uploadCover } from '@/services/entries.service.js';
import { toast } from '@/composables/useToast.js';
import { errorMessage } from '@/lib/errors.js';
import { validateImage } from '@/lib/image.js';
import { KIND_LABELS } from '@/lib/constants.js';

const props = defineProps({ id: { type: Number, default: null } });
const router = useRouter();
const { categories, districts, tags, load: loadTaxonomy } = useTaxonomy();

const isEdit = computed(() => Boolean(props.id));

const form = ref({
  kind: 'recommend',
  name: '',
  category_id: null,
  district_id: null,
  address: '',
  price: null,
  straight_km: null,
  drive_min: null,
  dine_in: true,
  delivery: false,
  delivery_spot: '',
  hours: '',
  letter: '',
  tips: '',
  cover_url: '',
  tag_ids: []
});

const loading = ref(false);
const saving = ref(false);
const coverFile = ref(null);
const coverPreview = ref('');

onMounted(async () => {
  await loadTaxonomy();
  if (isEdit.value) {
    loading.value = true;
    try {
      const e = await getEntry(props.id);
      if (e) {
        for (const key of Object.keys(form.value)) {
          if (e[key] !== undefined) form.value[key] = e[key];
        }
        coverPreview.value = e.cover_url || '';
      }
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      loading.value = false;
    }
  }
});

function toggleTag(id) {
  const cur = form.value.tag_ids;
  form.value.tag_ids = cur.includes(id) ? cur.filter((t) => t !== id) : [...cur, id];
}

async function onCover(e) {
  const f = e.target.files?.[0];
  if (!f) return;
  try {
    await validateImage(f, 'covers');
    coverFile.value = f;
    const reader = new FileReader();
    reader.onload = () => { coverPreview.value = reader.result; };
    reader.readAsDataURL(f);
  } catch (error) {
    toast.error(errorMessage(error));
  } finally {
    e.target.value = '';
  }
}

const valid = computed(() => form.value.name.trim() && form.value.category_id && form.value.district_id);

async function submit() {
  if (!valid.value || saving.value) return;
  saving.value = true;
  try {
    let coverUrl = form.value.cover_url;
    if (coverFile.value) {
      coverUrl = await uploadCover(coverFile.value);
      form.value.cover_url = coverUrl;
      coverFile.value = null;
    }
    const id = await saveEntry({
      ...form.value,
      id: props.id || null,
      price: form.value.price === '' ? null : form.value.price,
      straight_km: form.value.straight_km === '' ? null : form.value.straight_km,
      drive_min: form.value.drive_min === '' ? null : form.value.drive_min,
      cover_url: coverUrl
    });
    toast.success(isEdit.value ? '已保存，等待审核' : '推荐信已提交，等待审核');
    router.push(`/entry/${id || props.id}`);
  } catch (e) {
    toast.error(errorMessage(e));
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div class="submit">
    <div class="container narrow">
      <header class="head">
        <span class="eyebrow">{{ isEdit ? 'Edit' : 'Submit' }} · {{ KIND_LABELS[form.kind] }}</span>
        <h1 class="title serif">{{ isEdit ? '编辑' : '写一封推荐信' }}</h1>
      </header>

      <div v-if="loading" class="loading">加载中…</div>

      <form v-else class="stack form" @submit.prevent="submit">
        <!-- 类型 -->
        <div class="field">
          <label>类型</label>
          <div class="kind-row">
            <button type="button" class="chip" :class="{ 'is-active': form.kind === 'recommend' }" @click="form.kind = 'recommend'">
              <AppIcon name="star" :size="14" /> 推荐
            </button>
            <button type="button" class="chip" :class="{ 'is-active': form.kind === 'avoid' }" @click="form.kind = 'avoid'">
              <AppIcon name="warning" :size="14" /> 避雷
            </button>
          </div>
        </div>

        <!-- 名称 -->
        <div class="field">
          <label for="s-name">店名</label>
          <input id="s-name" v-model="form.name" class="input" maxlength="60" placeholder="例如：潮汕牛肉火锅" />
        </div>

        <!-- 品类 & 商圈 -->
        <div class="grid-2">
          <div class="field">
            <label for="s-cat">品类</label>
            <select id="s-cat" v-model="form.category_id" class="select">
              <option :value="null">选择品类</option>
              <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
            </select>
          </div>
          <div class="field">
            <label for="s-dist">商圈</label>
            <select id="s-dist" v-model="form.district_id" class="select">
              <option :value="null">选择商圈</option>
              <option v-for="d in districts" :key="d.id" :value="d.id">{{ d.area }} · {{ d.name }}</option>
            </select>
          </div>
        </div>

        <!-- 地址 -->
        <div class="field">
          <label for="s-addr">地址</label>
          <input id="s-addr" v-model="form.address" class="input" placeholder="详细地址（选填）" />
        </div>

        <!-- 价格 & 距离 -->
        <div class="grid-3">
          <div class="field">
            <label for="s-price">人均 (¥)</label>
            <input id="s-price" v-model.number="form.price" class="input" type="number" min="0" placeholder="0" />
          </div>
          <div class="field">
            <label for="s-km">直线距离 (km)</label>
            <input id="s-km" v-model.number="form.straight_km" class="input" type="number" step="0.1" min="0" placeholder="0.0" />
          </div>
          <div class="field">
            <label for="s-drive">车程 (分钟)</label>
            <input id="s-drive" v-model.number="form.drive_min" class="input" type="number" min="0" placeholder="0" />
          </div>
        </div>

        <!-- 方式 -->
        <div class="field">
          <label>就餐方式</label>
          <div class="chips">
            <label class="chip check-chip"><input type="checkbox" v-model="form.dine_in" /> 到店</label>
            <label class="chip check-chip"><input type="checkbox" v-model="form.delivery" /> 外卖</label>
          </div>
        </div>

        <div v-if="form.delivery" class="field">
          <label for="s-spot">外卖送达点</label>
          <input id="s-spot" v-model="form.delivery_spot" class="input" placeholder="例如：宿舍楼下 / 校门口" />
        </div>

        <div class="field">
          <label for="s-hours">营业时间</label>
          <input id="s-hours" v-model="form.hours" class="input" placeholder="例如：11:00 - 22:00" />
        </div>

        <!-- 标签 -->
        <div class="field">
          <label>标签</label>
          <div class="chips">
            <button v-for="t in tags" :key="t.id" type="button" class="chip chip-sm" :aria-pressed="form.tag_ids.includes(t.id)" @click="toggleTag(t.id)"># {{ t.name }}</button>
          </div>
        </div>

        <!-- 封面 -->
        <div class="field">
          <label>封面图</label>
          <div class="cover-upload">
            <div v-if="coverPreview" class="preview">
              <img :src="coverPreview" alt="封面预览" />
              <button type="button" class="rm" @click="coverPreview = ''; coverFile = null; form.cover_url = ''"><AppIcon name="x" :size="14" /></button>
            </div>
            <label v-else class="upload-btn">
              <AppIcon name="plus" :size="20" />
              <span>上传封面</span>
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden @change="onCover" />
            </label>
          </div>
        </div>

        <!-- 推荐信正文 -->
        <div class="field">
          <label for="s-letter">推荐信正文</label>
          <textarea id="s-letter" v-model="form.letter" class="textarea" rows="6" placeholder="这家店为什么值得推荐？口味、环境、性价比…"></textarea>
        </div>

        <div class="field">
          <label for="s-tips">小贴士（选填）</label>
          <input id="s-tips" v-model="form.tips" class="input" placeholder="例如：周末人多，建议提前排队" />
        </div>

        <div class="actions">
          <button type="button" class="btn btn-ghost" @click="router.back()">取消</button>
          <button type="submit" class="btn btn-primary btn-lg" :disabled="!valid || saving">
            {{ saving ? '提交中…' : isEdit ? '保存修改' : '提交推荐信' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
.submit { padding: clamp(20px, 4vw, 40px) 0 80px; }
.narrow { max-width: 720px; }
.head { margin-bottom: 24px; }
.title { font-size: var(--fs-xl); margin-top: 6px; }
.form { --gap: 18px; }
.grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
.kind-row { display: flex; gap: 8px; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.check-chip { cursor: pointer; }
.check-chip input { display: none; }
.check-chip:has(input:checked) { background: var(--ink); border-color: var(--ink); color: var(--ink-inverse); }
.cover-upload { display: flex; }
.upload-btn { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; width: 160px; height: 120px; border: 2px dashed var(--line-strong); border-radius: var(--radius-md); color: var(--ink-3); cursor: pointer; transition: all var(--dur-fast); }
.upload-btn:hover { border-color: var(--accent); color: var(--accent); }
.preview { position: relative; width: 200px; height: 150px; border-radius: var(--radius-md); overflow: hidden; }
.preview img { width: 100%; height: 100%; object-fit: cover; }
.preview .rm { position: absolute; top: 6px; right: 6px; display: grid; place-items: center; width: 26px; height: 26px; border: 0; border-radius: 50%; background: color-mix(in srgb, var(--ink) 60%, transparent); color: #fff; }
.actions { display: flex; gap: 12px; justify-content: flex-end; padding-top: 8px; }
.loading { text-align: center; padding: 48px; color: var(--ink-3); }
@media (max-width: 640px) { .grid-2, .grid-3 { grid-template-columns: 1fr; } }
</style>
