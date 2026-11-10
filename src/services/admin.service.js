import { supabase } from '@/lib/supabase.js';

// 隐藏 / 恢复评论
export async function setCommentHidden(id, hidden) {
  const { error } = await supabase.from('comments').update({ is_hidden: hidden }).eq('id', id);
  if (error) throw error;
}

// 审核条目
export async function reviewEntry(id, status, rejectReason) {
  const { error } = await supabase
    .from('entries')
    .update({ status, reject_reason: rejectReason || null, reviewed_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;
}

// 设为 / 取消精选
export async function setFeatured(id, featured) {
  const { error } = await supabase.from('entries').update({ is_featured: featured }).eq('id', id);
  if (error) throw error;
}

// 用户列表
export async function adminListUsers() {
  const { data, error } = await supabase.rpc('admin_list_users');
  if (error) throw error;
  return data || [];
}

// 封禁 / 解封
export async function setUserBanned(id, banned) {
  const { error } = await supabase.from('profiles').update({ is_banned: banned }).eq('id', id);
  if (error) throw error;
}

// 设为管理员
export async function setUserRole(id, role) {
  const { error } = await supabase.from('profiles').update({ role }).eq('id', id);
  if (error) throw error;
}

// 待审核列表
export async function pendingEntries() {
  const { data, error } = await supabase
    .from('entry_cards')
    .select('*')
    .eq('status', 'pending')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data || [];
}

// 全部条目（管理）
export async function adminListEntries() {
  const { data, error } = await supabase.from('entry_cards').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

// 全部评论（管理）
export async function adminListComments() {
  const { data, error } = await supabase.from('comment_feed').select('*').order('created_at', { ascending: false }).limit(200);
  if (error) throw error;
  return data || [];
}

// 分类管理
export async function listCategoriesAdmin() {
  const { data, error } = await supabase.from('categories').select('*').order('sort');
  if (error) throw error;
  return data || [];
}

export async function saveCategory(cat) {
  const { error } = cat.id
    ? await supabase.from('categories').update(cat).eq('id', cat.id)
    : await supabase.from('categories').insert(cat);
  if (error) throw error;
}

export async function deleteCategory(id) {
  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) throw error;
}
