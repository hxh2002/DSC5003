import { supabase } from '@/lib/supabase.js';
import { validateImage } from '@/lib/image.js';

// 列表查询（带筛选、排序、分页）
export async function listEntries({ kind, q, authorId, categoryId, districtId, area, tagIds, mode, priceMax, kmMax, featured, sort, limit, offset }) {
  let qb = supabase.from('entry_cards').select('*', { count: 'exact' });

  qb = qb.eq('kind', kind || 'recommend').eq('status', 'published');

  if (q) qb = qb.ilike('search_text', `%${q}%`);
  if (authorId) qb = qb.eq('author_id', authorId);
  if (categoryId) qb = qb.eq('category_id', categoryId);
  if (districtId) qb = qb.eq('district_id', districtId);
  if (area) qb = qb.eq('area', area);
  if (featured != null) qb = qb.eq('is_featured', featured);
  if (tagIds?.length) qb = qb.contains('tag_ids', tagIds);
  if (mode === 'dine_in') qb = qb.eq('dine_in', true);
  if (mode === 'delivery') qb = qb.eq('delivery', true);
  if (priceMax) qb = qb.lte('price', priceMax);
  if (kmMax) qb = qb.lte('straight_km', kmMax);

  switch (sort) {
    case 'rating':
      qb = qb.order('rating_avg', { ascending: false, nullsFirst: false }).order('rating_count', { ascending: false });
      break;
    case 'rating_count':
      qb = qb.order('rating_count', { ascending: false });
      break;
    case 'price_asc':
      qb = qb.order('price', { ascending: true, nullsFirst: false });
      break;
    case 'price_desc':
      qb = qb.order('price', { ascending: false });
      break;
    case 'distance':
      qb = qb.order('straight_km', { ascending: true, nullsFirst: false });
      break;
    default:
      qb = qb.order('created_at', { ascending: false });
  }

  if (limit) qb = qb.range(offset || 0, (offset || 0) + limit - 1);

  const { data, error, count } = await qb;
  if (error) throw error;
  return { rows: data || [], count: count || 0 };
}

// 单条详情
export async function getEntry(id) {
  const { data, error } = await supabase.from('entry_cards').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

// 首页统计
export async function siteStats() {
  const { data, error } = await supabase.rpc('site_stats');
  if (error) throw error;
  return data;
}

// 精选标本（首页右侧）
export async function featuredEntry() {
  const { data, error } = await supabase
    .from('entry_cards')
    .select('*')
    .eq('kind', 'recommend')
    .eq('status', 'published')
    .eq('is_featured', true)
    .order('rating_avg', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// 首页只展示公开条目的未隐藏评论，管理员也遵循相同过滤。
export async function latestPublicComments({ limit = 6 } = {}) {
  const { data, error } = await supabase
    .from('comments')
    .select('id,entry_id,body,created_at,author:profiles!comments_user_id_fkey(display_name,avatar_url),entry:entries!inner(name,kind,status)')
    .eq('is_hidden', false)
    .eq('entry.status', 'published')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data || []).map(({ author, entry, ...comment }) => ({
    ...comment,
    author_name: author?.display_name || '研究员',
    author_avatar: author?.avatar_url,
    entry_name: entry.name,
    entry_kind: entry.kind
  }));
}

// 每批只读取 1000 条已发布推荐的商圈并累计数量，不依赖 PostgREST 聚合或额外 RPC。
export async function areaCounts() {
  const pageSize = 1000;
  const counts = new Map();
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from('entry_cards')
      .select('area')
      .eq('status', 'published')
      .eq('kind', 'recommend')
      .order('id')
      .range(offset, offset + pageSize - 1);
    if (error) throw error;
    const rows = data || [];
    for (const { area } of rows) {
      if (area) counts.set(area, (counts.get(area) || 0) + 1);
    }
    if (rows.length < pageSize) break;
  }
  return Array.from(counts, ([area, count]) => ({ area, count })).sort((a, b) => b.count - a.count);
}

// 保存条目（新建 / 编辑），返回 id
export async function saveEntry(payload) {
  const { data, error } = await supabase.rpc('save_entry', { payload });
  if (error) throw error;
  return data;
}

// 删除条目
export async function deleteEntry(id) {
  const { error } = await supabase.from('entries').delete().eq('id', id);
  if (error) throw error;
}

// 我的条目
export async function myEntries(kind) {
  const { data, error } = await supabase
    .from('entry_cards')
    .select('*')
    .eq('author_id', (await supabase.auth.getUser()).data.user?.id)
    .eq('kind', kind)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

// 上传封面
export async function uploadCover(file) {
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!auth.user) throw new Error('请先登录');
  const { ext, contentType } = await validateImage(file, 'covers');
  const path = `${auth.user.id}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from('covers').upload(path, file, { contentType });
  if (error) throw new Error('封面上传失败，请检查网络或账号权限后重试');
  const { data } = supabase.storage.from('covers').getPublicUrl(path);
  return data.publicUrl;
}
