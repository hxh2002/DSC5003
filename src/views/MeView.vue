<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AppIcon from '@/components/AppIcon.vue';
import ResearcherHeader from '@/components/ResearcherHeader.vue';
import ArchiveEntryGrid from '@/components/ArchiveEntryGrid.vue';
import ArchiveInviteTicket from '@/components/ArchiveInviteTicket.vue';
import StarRating from '@/components/StarRating.vue';
import { useAuth } from '@/composables/useAuth.js';
import { confirm } from '@/composables/useConfirm.js';
import { toast } from '@/composables/useToast.js';
import { myEntries, deleteEntry } from '@/services/entries.service.js';
import { myFavorites } from '@/services/interactions.service.js';
import { supabase } from '@/lib/supabase.js';
import { errorMessage } from '@/lib/errors.js';
import { formatDate } from '@/lib/format.js';
const route = useRoute(), router = useRouter();
const { user, account, isAdmin, isBanned, refresh, logout } = useAuth();
const tabs = [{key:'entries',label:'我的推荐信',short:'推荐信',icon:'pen'},{key:'favorites',label:'收藏',short:'收藏',icon:'bookmark'},{key:'ratings',label:'我的评价',short:'评价',icon:'star'},{key:'invite',label:'邀请',short:'邀请',icon:'ticket'}];
const tab = computed(() => tabs.some(t => t.key === route.query.tab) ? route.query.tab : 'entries');
function selectTab(key) { router.replace({query:{...route.query,tab:key === 'entries' ? undefined : key}}); }
const entries = reactive({rows:[],loading:true,error:false});
const favorites = reactive({rows:[],count:null,loading:true,error:false});
const ratings = reactive({rows:[],list:[],count:null,loading:true,error:false});
const stats = computed(() => [{key:'entries',label:'推荐数',value:entries.loading ? null : entries.rows.length},{key:'ratings',label:'评价数',value:ratings.count},{key:'favorites',label:'收藏数',value:favorites.count}]);
const visibleCount = ref(24);
const visibleEntries = computed(() => entries.rows.slice(0, visibleCount.value));
const myScores = computed(() => new Map(ratings.list.map(r => [r.entry_id,r])));
async function loadEntries() {
  entries.loading=true; entries.error=false;
  try { entries.rows=await myEntries('recommend'); } catch(e) { entries.error=true; toast.error(errorMessage(e)); } finally { entries.loading=false; }
}
async function loadFavorites() {
  favorites.loading=true; favorites.error=false;
  try {
    const [rows,count] = await Promise.all([myFavorites(),supabase.from('favorites').select('entry_id',{count:'exact',head:true}).eq('user_id',user.value.id)]);
    if(count.error) throw count.error;
    favorites.rows=rows; favorites.count=count.count || 0;
  } catch(e) { favorites.error=true; toast.error(errorMessage(e)); } finally { favorites.loading=false; }
}
async function loadRatings() {
  ratings.loading=true; ratings.error=false;
  try {
    const {data,error} = await supabase.from('ratings').select('entry_id,score,updated_at').eq('user_id',user.value.id).order('updated_at',{ascending:false});
    if(error) throw error;
    ratings.list=data || []; ratings.count=ratings.list.length;
    if(!ratings.list.length) { ratings.rows=[]; return; }
    const ids=ratings.list.slice(0,200).map(r => r.entry_id);
    const result=await supabase.from('entry_cards').select('*').in('id',ids).eq('status','published');
    if(result.error) throw result.error;
    const map=new Map(result.data.map(e => [e.id,e])); ratings.rows=ids.map(id => map.get(id)).filter(Boolean);
  } catch(e) { ratings.error=true; toast.error(errorMessage(e)); } finally { ratings.loading=false; }
}
onMounted(() => { loadEntries(); loadFavorites(); loadRatings(); if(!account.value) refresh(); });
async function remove(entry) {
  if(!await confirm({title:`删除「${entry.name}」？`,confirmText:'删除',danger:true})) return;
  try { await deleteEntry(entry.id); entries.rows=entries.rows.filter(e => e.id !== entry.id); toast.success('已删除'); } catch(e) { toast.error(errorMessage(e)); }
}
async function doLogout() { await logout(); toast.info('已退出登录'); router.replace('/'); }
</script>
<template>
  <div class="container me">
    <ResearcherHeader v-if="account" :profile="account" eyebrow="My Research File" class="rise">
      <template #actions><RouterLink to="/settings" class="btn"><AppIcon name="settings" :size="16" />资料设置</RouterLink><RouterLink v-if="isAdmin" to="/admin" class="btn btn-ink"><AppIcon name="shield" :size="16" />管理后台</RouterLink></template>
      <div class="stats"><button v-for="s in stats" :key="s.key" class="stat" @click="selectTab(s.key)"><strong class="mono stat-num"><span v-if="s.value === null" class="skeleton stat-sk" /><template v-else>{{ s.value }}</template></strong><span class="stat-label">{{ s.label }}</span></button></div>
    </ResearcherHeader><div v-else class="skeleton head-sk" />
    <div v-if="isBanned" class="banned row"><AppIcon name="warning" :size="16" />账号已被限制</div>
    <nav class="tabs" role="tablist" aria-label="档案分区"><button v-for="t in tabs" :key="t.key" role="tab" class="tab" :class="{active:tab === t.key}" :aria-selected="tab === t.key" @click="selectTab(t.key)"><AppIcon :name="t.icon" :size="16" /><span class="tab-long">{{ t.label }}</span><span class="tab-short">{{ t.short }}</span></button></nav>
    <section class="panel-area"><Transition name="fade" mode="out-in">
      <div v-if="tab === 'entries'" key="entries" class="stack"><ArchiveEntryGrid :rows="visibleEntries" :loading="entries.loading" :error="entries.error" show-status empty-icon="pen" empty-title="还没有写过推荐信" @retry="loadEntries"><template #empty><RouterLink v-if="!isBanned" to="/submit" class="btn btn-primary"><AppIcon name="pen" :size="16" />写推荐信</RouterLink></template><template #extra="{entry}"><div v-if="entry.status !== 'published'" class="entry-extra" :class="entry.status"><p v-if="entry.status === 'rejected' && entry.reject_reason" class="reason"><AppIcon name="flag" :size="14" /><span>{{ entry.reject_reason }}</span></p><div class="row extra-actions"><span class="mono muted">{{ formatDate(entry.updated_at || entry.created_at) }}</span><span class="spacer" /><RouterLink v-if="!isBanned" :to="`/entry/${entry.id}/edit`" class="btn btn-sm"><AppIcon name="edit" :size="14" />编辑</RouterLink><button class="btn btn-sm btn-danger" @click="remove(entry)"><AppIcon name="trash" :size="14" />删除</button></div></div></template></ArchiveEntryGrid><div v-if="visibleCount < entries.rows.length" class="more"><button class="btn" @click="visibleCount += 24">加载更多</button></div></div>
      <div v-else-if="tab === 'favorites'" key="favorites"><ArchiveEntryGrid :rows="favorites.rows" :loading="favorites.loading" :error="favorites.error" empty-icon="bookmark" empty-title="还没有收藏" @retry="loadFavorites"><template #empty><RouterLink to="/explore" class="btn btn-primary"><AppIcon name="compass" :size="16" />去探索</RouterLink></template></ArchiveEntryGrid></div>
      <div v-else-if="tab === 'ratings'" key="ratings"><ArchiveEntryGrid :rows="ratings.rows" :loading="ratings.loading" :error="ratings.error" empty-icon="star" empty-title="还没有打过分" @retry="loadRatings"><template #empty><RouterLink to="/explore" class="btn btn-primary"><AppIcon name="compass" :size="16" />去探索</RouterLink></template><template #extra="{entry}"><div v-if="myScores.get(entry.id)" class="my-score row"><span class="eyebrow">我的评分</span><StarRating :value="myScores.get(entry.id).score" :size="14" /><span class="spacer" /><span class="mono muted">{{ formatDate(myScores.get(entry.id).updated_at) }}</span></div></template></ArchiveEntryGrid></div>
      <div v-else key="invite"><ArchiveInviteTicket v-if="account" :account="account" /><div v-else class="skeleton head-sk" /></div>
    </Transition></section>
    <div class="logout"><button class="btn btn-ghost" @click="doLogout"><AppIcon name="logout" :size="16" />退出登录</button></div>
  </div>
</template>
<style scoped>
.me { display:flex; flex-direction:column; gap:20px; padding-top:clamp(16px,4vw,40px); padding-bottom:32px; }.head-sk { height:220px; border-radius:var(--radius-lg); }.stats { display:grid; grid-template-columns:repeat(3,1fr); }.stat { display:flex; flex-direction:column; align-items:center; gap:2px; padding:14px 8px; background:none; border:0; transition:background-color var(--dur-fast); }.stat + .stat { border-left:1px dashed var(--line-strong); }.stat:hover { background:var(--surface-2); }.stat-num { display:grid; place-items:center; min-height:1.4em; font-size:var(--fs-xl); line-height:1.2; }.stat-sk { display:inline-block; width:2em; height:.9em; }.stat-label { font-size:var(--fs-xs); color:var(--ink-3); }.banned { --gap:8px; border-radius:var(--radius-sm); background:var(--danger-soft); color:var(--danger); font-size:var(--fs-sm); padding:10px 14px; }
.tabs { display:grid; grid-template-columns:repeat(4,1fr); gap:4px; padding:4px; position:sticky; top:calc(var(--nav-h-narrow) + env(safe-area-inset-top,0px) + 8px); z-index:4; border-radius:var(--radius-pill); background:color-mix(in srgb,var(--surface-2) 92%,transparent); backdrop-filter:blur(8px); border:1px solid var(--line); }.tab { display:inline-flex; justify-content:center; align-items:center; gap:6px; height:40px; padding:0 10px; border:0; border-radius:var(--radius-pill); background:none; color:var(--ink-3); font-size:var(--fs-sm); font-weight:600; white-space:nowrap; transition:background-color var(--dur) var(--ease-out),color var(--dur),box-shadow var(--dur); }.tab:hover { color:var(--ink); }.tab.active { background:var(--surface); color:var(--ink); box-shadow:var(--shadow-1); }.tab.active :deep(svg) { color:var(--accent); }.tab-short { display:none; }.panel-area { min-height:240px; }.entry-extra { display:flex; flex-direction:column; gap:6px; padding:10px 12px; border-radius:var(--radius-md); border:1px dashed var(--line-strong); background:var(--bg-elev); }.entry-extra.rejected { border-color:color-mix(in srgb,var(--danger) 40%,var(--line)); }.reason { display:flex; gap:6px; color:var(--danger); font-size:var(--fs-sm); }.reason :deep(svg) { margin-top:3px; }.extra-actions { --gap:6px; font-size:var(--fs-xs); }.extra-actions .btn { height:36px; }.my-score { --gap:8px; border-radius:var(--radius-md); background:var(--bg-elev); border:1px dashed var(--line-strong); font-size:var(--fs-xs); padding:6px 12px; }.logout { display:flex; justify-content:center; border-top:1px dashed var(--line); padding-top:16px; }.logout .btn { color:var(--ink-3); }
.more { display:flex; justify-content:center; }
@media (min-width:900px) { .tabs { top:calc(var(--nav-h) + env(safe-area-inset-top,0px) + 12px); grid-template-columns:repeat(4,auto); width:max-content; }.tab { padding:0 18px; } }
@media (max-width:479px) { .tab-long { display:none; }.tab-short { display:inline; }.tab { gap:4px; padding:0 10px; } }
</style>
