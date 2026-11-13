import { supabase } from '@/lib/supabase.js';
import { validateImage } from '@/lib/image.js';

// 获取当前账号（profiles + 邀请统计）
export async function getMyAccount() {
  const { data, error } = await supabase.rpc('my_account');
  if (error) throw error;
  return data;
}

// 注册
export async function signUp({ email, password, displayName, inviteCode }) {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      emailRedirectTo: `${location.origin}/auth/confirm`,
      data: { display_name: displayName.trim(), invite_code: inviteCode || null }
    }
  });
  if (error) throw error;
  return data;
}

// 登录
export async function signInWithPassword({ email, password }) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

// 退出
export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

// 邀请码状态
export async function inviteStatus(code) {
  const { data, error } = await supabase.rpc('invite_status', { p_code: code });
  if (error) throw error;
  return data;
}

// 重发验证邮件
export async function resendConfirmation(email) {
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim(),
    options: { emailRedirectTo: `${location.origin}/auth/confirm` }
  });
  if (error) throw error;
}

// 忘记密码
export async function forgotPassword(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${location.origin}/reset-password`
  });
  if (error) throw error;
}

// 重置密码
export async function resetPassword(password) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
}

// 更新资料
export async function updateProfile({ displayName, bio, avatarUrl, identity }) {
  const { data, error } = await supabase.rpc('update_profile', {
    p_display_name: displayName,
    p_bio: bio,
    p_avatar_url: avatarUrl,
    p_identity: identity
  });
  if (error) throw error;
  return data;
}

// 上传头像
export async function uploadAvatar(file) {
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!auth.user) throw new Error('请先登录');
  const { ext, contentType } = await validateImage(file, 'avatars');
  const path = `${auth.user.id}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from('avatars').upload(path, file, { contentType });
  if (error) throw new Error('头像上传失败，请检查网络或账号权限后重试');
  const { data } = supabase.storage.from('avatars').getPublicUrl(path);
  return data.publicUrl;
}
