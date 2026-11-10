import { supabase } from '@/lib/supabase.js';
import { uploadCover } from '@/services/entries.service.js';

// Only uploads made through this module in this session can be discarded.
const unpublishedPhotos = new Map();

export async function listSupplements(entryId, { offset = 0, limit = 20 } = {}) {
  const { data, error, count } = await supabase
    .from('supplement_feed')
    .select('*', { count: 'exact' })
    .eq('entry_id', entryId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(offset, offset + limit - 1);
  if (error) throw error;
  return { rows: data || [], count: count || 0 };
}

export async function addSupplement(entryId, payload = {}) {
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!auth.user) throw new Error('请先登录');
  const { body = '', photos = [], address = null, price = null, hours = null, tips = null } = payload;
  const { data, error } = await supabase
    .from('entry_supplements')
    .insert({ entry_id: entryId, user_id: auth.user.id, body, photos, address, price, hours, tips })
    .select('id')
    .single();
  if (error) throw error;
  for (const url of photos) unpublishedPhotos.delete(url);
  return data.id;
}

export async function uploadSupplementPhoto(file) {
  const url = await uploadCover(file);
  const base = supabase.storage.from('covers').getPublicUrl('').data.publicUrl;
  if (!url.startsWith(base)) throw new Error('图片地址无效');
  const path = url.slice(base.length);
  unpublishedPhotos.set(url, path);
  return url;
}

export async function removeUploadedPhoto(url) {
  const path = unpublishedPhotos.get(url);
  if (!path) throw new Error('只能清理本次尚未发布的补充图片');
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!auth.user) throw new Error('请先登录');
  const base = supabase.storage.from('covers').getPublicUrl('').data.publicUrl;
  if (url !== `${base}${path}` || !path.startsWith(`${auth.user.id}/`)
    || !/^[0-9a-f-]{36}\/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp|gif)$/.test(path)) {
    throw new Error('不能清理其他用户或其他存储空间的图片');
  }
  const { error } = await supabase.storage.from('covers').remove([path]);
  if (error) throw error;
  unpublishedPhotos.delete(url);
}
