<script setup>
import { ref } from 'vue';
import AppIcon from '@/components/AppIcon.vue';
import { listEntries } from '@/services/entries.service.js';
import { errorMessage } from '@/lib/errors.js';
import { formatScore } from '@/lib/format.js';

const pool = ref([]);
const picked = ref(null);
const rolling = ref(false);
const error = ref('');

async function roll() {
  rolling.value = true;
  error.value = '';
  try {
    if (!pool.value.length) {
      const res = await listEntries({ kind: 'recommend', sort: 'rating', limit: 100 });
      pool.value = res.rows;
    }
    if (!pool.value.length) { picked.value = null; return; }
    // 动画：快速切换
    let count = 0;
    const iv = setInterval(() => {
      picked.value = pool.value[Math.floor(Math.random() * pool.value.length)];
      count++;
      if (count > 14) {
        clearInterval(iv);
        rolling.value = false;
        picked.value = pool.value[Math.floor(Math.random() * pool.value.length)];
      }
    }, 80);
  } catch (e) {
    error.value = errorMessage(e);
    rolling.value = false;
  }
}
</script>

<template>
  <div class="pick">
    <div class="container">
      <header class="head">
        <span class="eyebrow">Lucky Draw · 今天吃什么</span>
        <h1 class="title serif">让命运决定你的午餐</h1>
        <p class="muted">从收录的美食中随机抽取一家，专治选择困难。</p>
      </header>

      <div class="stage">
        <div v-if="error" class="card err">{{ error }}</div>
        <RouterLink v-else-if="picked" :to="`/entry/${picked.id}`" class="result card" :class="{ roll: rolling }">
          <span class="stamp">就它了</span>
          <span class="name serif">{{ picked.name }}</span>
          <span class="meta">
            <span v-if="picked.category_name" class="badge">{{ picked.category_name }}</span>
            <span v-if="picked.rating_count" class="score mono"><AppIcon name="star" :size="13" class="star-ico" /> {{ formatScore(picked.rating_avg) }}</span>
          </span>
          <span class="letter clamp-2">{{ picked.letter }}</span>
        </RouterLink>
        <div v-else class="card placeholder">
          <AppIcon name="dice" :size="48" />
          <span class="muted">点击下方按钮开始抽签</span>
        </div>
      </div>

      <div class="actions">
        <button class="btn btn-primary btn-lg" :disabled="rolling" @click="roll">
          <AppIcon name="dice" :size="20" />{{ rolling ? '抽签中…' : picked ? '再来一次' : '开始抽签' }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pick { min-height: 70dvh; display: flex; flex-direction: column; }
.container { flex: 1; display: flex; flex-direction: column; }
.head { text-align: center; padding: clamp(40px, 8vw, 80px) 0 24px; }
.title { font-size: var(--fs-2xl); margin: 8px 0; }
.stage { flex: 1; display: grid; place-items: center; padding: 24px 0; }
.card { width: min(100%, 420px); padding: 32px; display: flex; flex-direction: column; gap: 12px; align-items: center; text-align: center; position: relative; }
.placeholder { color: var(--ink-3); gap: 16px; }
.err { color: var(--danger); }
.result { cursor: pointer; transition: transform var(--dur) var(--ease-out); }
.result:hover { transform: translateY(-4px); }
.result.roll { animation: shake 0.1s linear infinite; }
@keyframes shake { 0%,100% { transform: translateX(0); } 50% { transform: translateX(4px); } }
.name { font-size: var(--fs-xl); }
.meta { display: flex; gap: 8px; align-items: center; }
.score { display: inline-flex; align-items: center; gap: 3px; font-size: var(--fs-sm); color: var(--star); }
.star-ico { fill: currentColor; stroke: none; }
.letter { font-size: var(--fs-sm); color: var(--ink-2); }
.actions { display: flex; justify-content: center; padding: 24px 0 48px; }
</style>
