import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const hasSupabaseConfig = Boolean(url && anonKey);

// 在 SDK 清理认证回调 URL 之前保存失败状态，避免将失效链接显示为成功。
const callbackHash = new URLSearchParams(window.location.hash.slice(1));
const callbackQuery = new URLSearchParams(window.location.search);
export const authLinkError = Boolean(
  callbackHash.get('error') || callbackHash.get('error_code') ||
  callbackQuery.get('error') || callbackQuery.get('error_code')
);

export const supabase = hasSupabaseConfig
  ? createClient(url, anonKey, {
      auth: { persistSession: true, autoRefreshToken: true },
      global: { headers: { 'x-application-name': 'frp' } }
    })
  : null;

export function db() {
  return supabase;
}
