// Supabase 错误 → 用户可读文案
const MAP = {
  'Invalid login credentials': '邮箱或密码错误',
  'Email not confirmed': '请先验证邮箱',
  'User already registered': '该邮箱已注册',
  'Password should be at least 6 characters': '密码至少 6 位',
  'Password should be at least 8 characters': '密码至少 8 位'
};

export function errorMessage(e) {
  if (!e) return '操作失败';
  const msg = e?.message || e?.error_description || String(e);
  return MAP[msg] || msg;
}
