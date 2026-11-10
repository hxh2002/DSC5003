import { supabase } from '@/lib/supabase.js';

// ---------- 评论 ----------
export async function listComments(entryId) {
  const { data, error } = await supabase
    .from('comment_feed')
    .select('*')
    .eq('entry_id', entryId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function addComment(entryId, userId, body, parentId) {
  const { data, error } = await supabase
    .from('comments')
    .insert({ entry_id: entryId, user_id: userId, body, parent_id: parentId })
    .select('id')
    .single();
  if (error) throw error;
  return data;
}

export async function editComment(id, body) {
  const { error } = await supabase.from('comments').update({ body, edited_at: new Date().toISOString() }).eq('id', id);
  if (error) throw error;
}

export async function deleteComment(id) {
  const { error } = await supabase.from('comments').delete().eq('id', id);
  if (error) throw error;
}

export async function setCommentLike(commentId, userId, liked) {
  if (liked) {
    const { error } = await supabase.from('comment_likes').upsert({ comment_id: commentId, user_id: userId });
    if (error) throw error;
  } else {
    const { error } = await supabase.from('comment_likes').delete().eq('comment_id', commentId).eq('user_id', userId);
    if (error) throw error;
  }
}

// ---------- 评分 ----------
export async function getMyRating(entryId, userId) {
  const { data, error } = await supabase
    .from('ratings')
    .select('score, taste, value, vibe')
    .eq('entry_id', entryId)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function saveRating(entryId, userId, { score, taste, value, vibe }) {
  const { error } = await supabase.from('ratings').upsert(
    { entry_id: entryId, user_id: userId, score, taste, value, vibe },
    { onConflict: 'entry_id,user_id' }
  );
  if (error) throw error;
}

export async function deleteRating(entryId, userId) {
  const { error } = await supabase.from('ratings').delete().eq('entry_id', entryId).eq('user_id', userId);
  if (error) throw error;
}

export async function getRatingDistribution(entryId) {
  const { data, error } = await supabase.from('ratings').select('score').eq('entry_id', entryId);
  if (error) throw error;
  const dist = [0, 0, 0, 0, 0];
  for (const r of data || []) {
    const s = Math.round(Number(r.score));
    if (s >= 1 && s <= 5) dist[s - 1]++;
  }
  return dist;
}

// ---------- 收藏 ----------
export async function isFavorite(entryId, userId) {
  const { data, error } = await supabase
    .from('favorites')
    .select('entry_id')
    .eq('entry_id', entryId)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

export async function setFavorite(entryId, userId, fav) {
  if (fav) {
    const { error } = await supabase.from('favorites').upsert({ entry_id: entryId, user_id: userId });
    if (error) throw error;
  } else {
    const { error } = await supabase.from('favorites').delete().eq('entry_id', entryId).eq('user_id', userId);
    if (error) throw error;
  }
}

// 我的收藏列表
export async function myFavorites() {
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!auth.user) return [];
  const { data: favorites, error: favoritesError } = await supabase
    .from('favorites')
    .select('entry_id')
    .eq('user_id', auth.user.id);
  if (favoritesError) throw favoritesError;
  const ids = (favorites || []).map((x) => x.entry_id);
  if (!ids.length) return [];
  const { data, error } = await supabase
    .from('entry_cards')
    .select('*')
    .in('id', ids);
  if (error) throw error;
  return data || [];
}
