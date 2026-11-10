<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import AppIcon from '@/components/AppIcon.vue';
import ResearcherHeader from '@/components/ResearcherHeader.vue';
import ArchiveEntryGrid from '@/components/ArchiveEntryGrid.vue';
import EmptyState from '@/components/EmptyState.vue';
import StarRating from '@/components/StarRating.vue';
import { useAuth } from '@/composables/useAuth.js';
import { listEntries } from '@/services/entries.service.js';
import { supabase } from '@/lib/supabase.js';
import { toast } from '@/composables/useToast.js';
import { errorMessage } from '@/lib/errors.js';
import { formatDate } from '@/lib/format.js';
const route = useRoute();
const { user } = useAuth();
const profile = ref(null), state = ref('loading');
const entries = reactive({rows:[],count:0,loading:true,error:false});
const comments = reactive({rows:[],loading:true,error:false});
const isMe = computed(() => user.value?.id === route.params.id);
let request = 0;
async function loadEntries(more=false, current=request) {
  entries.loading=true; entries.error=false;
  try { const result=await listEntries({kind:'recommend',authorId:route.params.id,limit:24,offset:more ? entries.rows.length : 0}); if(current !== request) return; entries.rows=more ? [...entries.rows,...result.rows] : result.rows; entries.count=result.count; }
  catch(e) { if(current === request) { entries.error=true; toast.error(errorMessage(e)); } }
  finally { if(current === request) entries.loading=false; }
}
async function loadComments(current=request) {
  comments.loading=true; comments.error=false;
  try {
    const {data,error}=await supabase.from('comment_feed').select('id,entry_id,entry_name,entry_kind,body,parent_id,like_count,author_score,created_at').eq('user_id',route.params.id).eq('is_hidden',false).order('created_at',{ascending:false}).limit(10);
    if(current !== request) return; if(error) throw error; comments.rows=data || [];
  } catch(e) { if(current === request) { comments.error=true; toast.error(errorMessage(e)); } }
  finally { if(current === request) comments.loading=false; }
}
async function load() {
  const current=++request, id=route.params.id;
  state.value='loading'; profile.value=null; entries.rows=[]; entries.count=0; comments.rows=[];
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) { state.value='missing'; return; }
  try {
    const {data,error}=await supabase.from('profiles').select('id,display_name,avatar_url,bio,identity,role,created_at').eq('id',id).maybeSingle();
    if(current !== request) return; if(error) throw error;
    profile.value=data; state.value=data ? 'ok' : 'missing'; if(data) { loadEntries(false,current); loadComments(current); }
  } catch(e) { if(current === request) { state.value='error'; toast.error(errorMessage(e)); } }
}
watch(() => route.params.id,load,{immediate:true});
</script>
<template>
  <div class="container user-page">
    <template v-if="state === 'loading'"><div class="skeleton head-sk" /><div class="layout"><div class="skeleton loading-main" /><div class="skeleton loading-side" /></div></template>
    <EmptyState v-else-if="state === 'missing'" icon="user" title="没有找到这位研究员"><RouterLink to="/" class="btn btn-primary">回到首页</RouterLink></EmptyState>
    <EmptyState v-else-if="state === 'error'" icon="warning" title="加载失败"><button class="btn btn-primary" @click="load"><AppIcon name="refresh" :size="16" />重试</button></EmptyState>
    <template v-else><ResearcherHeader :profile="profile" class="rise"><template v-if="isMe" #actions><RouterLink to="/me" class="btn"><AppIcon name="user" :size="16" />我的档案</RouterLink><RouterLink to="/settings" class="btn btn-ghost"><AppIcon name="settings" :size="16" />编辑资料</RouterLink></template></ResearcherHeader>
      <div class="layout"><section class="col-main"><header class="sec-head"><h2>推荐信</h2><span v-if="!entries.loading || entries.rows.length" class="mono muted">{{ entries.count }}</span></header><ArchiveEntryGrid :rows="entries.rows" :loading="entries.loading" :error="entries.error" empty-icon="pen" empty-title="还没有发布推荐信" @retry="loadEntries(false)" /><div v-if="entries.rows.length < entries.count" class="more"><button class="btn" :disabled="entries.loading" @click="loadEntries(true)">{{ entries.loading ? '加载中…' : '加载更多' }}</button></div></section>
        <aside class="col-side"><header class="sec-head"><h2>最近评论</h2></header><div v-if="comments.loading" class="stack"><div v-for="i in 3" :key="i" class="skeleton comment-sk" /></div><EmptyState v-else-if="comments.error" icon="warning" title="加载失败"><button class="btn" @click="loadComments()"><AppIcon name="refresh" :size="16" />重试</button></EmptyState><ol v-else-if="comments.rows.length" class="comments"><li v-for="(c,i) in comments.rows" :key="c.id" class="rise" :style="{ '--i':i }"><RouterLink :to="`/entry/${c.entry_id}`" class="comment"><div class="c-top row"><span v-if="c.entry_kind === 'avoid'" class="badge badge-danger">避雷</span><strong class="c-entry">{{ c.entry_name }}</strong><StarRating v-if="c.author_score" :value="c.author_score" :size="12" /></div><p class="c-body clamp-3">{{ c.body }}</p><div class="c-meta row"><span class="mono">{{ formatDate(c.created_at) }}</span><span v-if="c.parent_id" class="row"><AppIcon name="reply" :size="12" />回复</span><span class="spacer" /><span v-if="c.like_count" class="row"><AppIcon name="thumb" :size="12" />{{ c.like_count }}</span></div></RouterLink></li></ol><EmptyState v-else icon="chat" title="还没有评论" /></aside>
      </div>
    </template>
  </div>
</template>
<style scoped>
.user-page { display:flex; flex-direction:column; gap:28px; padding-top:clamp(16px,4vw,40px); padding-bottom:32px; }.head-sk { height:180px; border-radius:var(--radius-lg); }.layout { display:grid; gap:32px; }.col-main,.col-side { min-width:0; }.sec-head { display:flex; align-items:baseline; gap:10px; border-bottom:1px dashed var(--line-strong); margin-bottom:14px; padding-bottom:10px; }.sec-head h2 { font-size:var(--fs-lg); }.more { display:flex; justify-content:center; margin-top:20px; }.comments { display:flex; flex-direction:column; gap:10px; margin:0; padding:0; list-style:none; }.comment { display:flex; flex-direction:column; gap:6px; padding:14px 16px; border:1px solid var(--line); border-radius:var(--radius-md); background:var(--surface); transition:border-color var(--dur-fast),transform var(--dur-fast) var(--ease-out); }.comment:hover { border-color:var(--line-strong); transform:translateY(-1px); }.c-top { --gap:8px; }.c-entry { min-width:0; font-family:var(--font-serif); text-overflow:ellipsis; white-space:nowrap; flex:1; overflow:hidden; }.c-body { color:var(--ink-2); font-size:var(--fs-sm); white-space:pre-line; }.c-meta { --gap:10px; font-size:var(--fs-xs); color:var(--ink-3); }.c-meta .row { --gap:3px; }.loading-main { height:320px; border-radius:var(--radius-lg); }.loading-side { height:240px; border-radius:var(--radius-lg); }.comment-sk { height:96px; border-radius:var(--radius-md); }
.user-page > :deep(.empty) { padding-block:48px; }.user-page > :deep(.empty .ico) { width:64px; height:64px; border:1px dashed var(--line-strong); background:none; }.user-page > :deep(.empty h3) { font-size:var(--fs-md); }
@media (min-width:900px) { .layout { grid-template-columns:minmax(0,1fr) 340px; align-items:start; }.col-side { top:calc(var(--nav-h) + 24px); position:sticky; } }
</style>
