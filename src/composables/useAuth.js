import { computed, ref } from 'vue';
import { hasSupabaseConfig, supabase } from '@/lib/supabase.js';
import { getMyAccount, signOut } from '@/services/auth.service.js';

const user = ref(null);
// my_account() 的结果：id, email, display_name, avatar_url, bio, identity, role, is_banned,
// invite_code, invite_quota, invited_count, created_at, invitees[]
const account = ref(null);
const ready = ref(false);
const recovering = ref(false);
let initPromise = null;

async function loadAccount() {
  if (!user.value) {
    account.value = null;
    return;
  }
  const uid = user.value.id;
  try {
    const next = await getMyAccount();
    if (user.value?.id === uid) account.value = next;
  } catch {
    if (user.value?.id === uid) account.value = null;
  }
}

function init() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    if (!hasSupabaseConfig) {
      ready.value = true;
      return;
    }
    // 先订阅：PASSWORD_RECOVERY 会在客户端解析 URL 后的下一个 tick 发出，晚订阅会错过
    supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') recovering.value = true;
      const nextUser = session?.user ?? null;
      const changed = user.value?.id !== nextUser?.id;
      user.value = nextUser;
      if (changed) account.value = null;
      // 不能在回调里同步 await Supabase 请求，否则会死锁
      setTimeout(loadAccount, 0);
    });
    try {
      const { data } = await supabase.auth.getSession();
      user.value = data.session?.user ?? null;
      await loadAccount();
    } catch {
      user.value = null;
    }
    ready.value = true;
  })();
  return initPromise;
}

async function logout() {
  await signOut().catch(() => {});
  user.value = null;
  account.value = null;
}

const isLoggedIn = computed(() => Boolean(user.value));
const isAdmin = computed(() => account.value?.role === 'admin' && !account.value?.is_banned);
const isBanned = computed(() => Boolean(account.value?.is_banned));

export function useAuth() {
  return {
    user,
    account,
    ready,
    recovering,
    isLoggedIn,
    isAdmin,
    isBanned,
    configured: hasSupabaseConfig,
    init,
    refresh: loadAccount,
    logout
  };
}
