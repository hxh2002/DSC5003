import seed from './seed.json';

const params = new URLSearchParams(location.search);
const LOGGED_OUT = params.has('anon');

let rnd = 42, legacyRnd = 42;
const rand = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
const legacyRand = () => ((legacyRnd = (legacyRnd * 16807) % 2147483647) / 2147483647);
const now = Date.now();
const iso = (daysAgo) => new Date(now - daysAgo * 864e5).toISOString();
const timestamp = (value) => new Date(value).toISOString();
const PUBLISH_START = Date.parse('2026-08-26T00:00:00+08:00');
const PUBLISH_END = now - 60_000;
const randomTime = (start, end = now) => start + Math.floor(rand() * Math.max(1, end - start + 1));
const laterTime = (...values) => {
  const start = Math.max(...values) + 1000;
  return start < now ? randomTime(start) : now;
};
function shuffle(rows) {
  const copy = [...rows];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const ADMIN = '65fb0e42-6e32-450f-a15c-7781629e8fc2';
const profiles = [
  { id: '09ab74d7-bc02-4d78-a61a-90fb3d99aa5b', email: '357@qq.com', display_name: 'abccc', avatar_url: null, bio: null, identity: null, role: 'user', invite_code: '43176782', invited_by: ADMIN, invite_quota: 3, invited_count: 0, is_banned: false, created_at: '2026-11-10T15:52:16.543608+00:00' },
  { id: '2a8b2e31-25ca-4814-8e51-f7b73dde3114', email: '1843596859@qq.com', display_name: '小茶猫', avatar_url: null, bio: null, identity: null, role: 'user', invite_code: '88080684', invited_by: ADMIN, invite_quota: 3, invited_count: 0, is_banned: false, created_at: '2026-11-10T15:56:20.350517+00:00' },
  { id: '3a27dab4-9256-4f53-b099-dd6e35516395', email: '72640839@cityu-dg.edu.cn', display_name: '路不周', avatar_url: null, bio: null, identity: 'postgrad', role: 'user', invite_code: '83579923', invited_by: ADMIN, invite_quota: 3, invited_count: 0, is_banned: false, created_at: '2026-11-10T15:50:58.403921+00:00' },
  { id: '45970107-2fc6-495e-bbb1-d918ae7293c0', email: 'yyslsxhnh@163.com', display_name: '凉仙贝', avatar_url: null, bio: null, identity: null, role: 'admin', invite_code: '99443014', invited_by: ADMIN, invite_quota: 3, invited_count: 0, is_banned: false, created_at: '2026-11-10T15:22:48.256922+00:00' },
  { id: ADMIN, email: 'xinheng.huang@cityu-dg.edu.cn', display_name: '波奇酱', avatar_url: null, bio: null, identity: 'staff', role: 'admin', invite_code: '03925757', invited_by: null, invite_quota: 99, invited_count: 5, is_banned: false, created_at: '2026-11-10T07:53:44.771304+00:00' },
  { id: 'e29b5ac2-83bb-4948-8152-61fff0b01b1f', email: 'chuzeyu@163.com', display_name: 'CZY', avatar_url: null, bio: null, identity: null, role: 'user', invite_code: '69254404', invited_by: ADMIN, invite_quota: 3, invited_count: 0, is_banned: false, created_at: '2026-11-10T15:24:58.000812+00:00' }
];
let userBag = [];
function nextUser() {
  if (!userBag.length) userBag = shuffle(profiles);
  return userBag.pop();
}
function publication() {
  const author = nextUser();
  const created = randomTime(Math.max(PUBLISH_START, Date.parse(author.created_at)), PUBLISH_END);
  return { author_id: author.id, created_at: timestamp(created), updated_at: timestamp(created) };
}

const categories = seed.categories.map((c, i) => ({ id: i + 1, ...c }));
const districts = seed.districts.map((d, i) => ({ id: i + 1, ...d }));
const tags = seed.tags.map((t, i) => ({ id: i + 1, ...t }));
const byName = (arr, n) => arr.find((x) => x.name === n);

const entries = seed.entries.map((e, i) => ({
  id: i + 1, kind: e.kind, status: 'published', name: e.name,
  category_id: byName(categories, e.category)?.id ?? null,
  district_id: byName(districts, e.district)?.id ?? null,
  address: e.address, price: e.price, drive_km: e.drive_km, drive_min: e.drive_min, straight_km: e.straight_km,
  dine_in: e.dine_in, delivery: e.delivery, delivery_spot: e.delivery_spot, hours: e.hours,
  letter: e.letter, tips: e.tips, cover_url: null, photos: [], is_featured: [0, 2, 5, 9].includes(i),
  ...publication(), reject_reason: null, reviewed_at: null,
  tag_ids: e.tags.map((t) => byName(tags, t)?.id).filter(Boolean)
}));
// pending / rejected samples
entries.push({ ...entries[1], id: 101, name: '待审核：屏山村新开的猪脚饭', status: 'pending', is_featured: false, ...publication(), letter: '分量很足，猪脚卤得入味，十五块钱吃到撑。老板娘人很好，会多给一勺卤汁。', tips: '中午人多' });
entries.push({ ...entries[3], id: 102, name: '待审核：一家很难吃的麻辣烫', kind: 'avoid', status: 'pending', is_featured: false, ...publication() });
entries.push({ ...entries[4], id: 103, name: '被退回的条目', status: 'rejected', reject_reason: '信息不完整，请补充地址', is_featured: false, ...publication() });

const ratings = [];
for (const e of entries) {
  if (e.id % 3 === 0 || e.letter?.length > 20) {
    // 保留旧总分的随机序列，只移除小分。
    for (const p of profiles.slice(0, 4)) if (legacyRand() > 0.35) {
      const score = 2 + Math.floor(legacyRand() * 4);
      legacyRand(); legacyRand(); legacyRand(); legacyRand();
      const created = laterTime(Date.parse(e.created_at), Date.parse(p.created_at));
      ratings.push({ entry_id: e.id, user_id: p.id, score, taste: null, value: null, vibe: null, updated_at: timestamp(created), created_at: timestamp(created) });
    }
  }
  if (e.status !== 'published' || e.kind === 'avoid') continue;
  const existing = ratings.filter((r) => r.entry_id === e.id);
  const sum = existing.reduce((total, r) => total + r.score, 0);
  let minimum = existing.length;
  while (minimum < 6 && sum + 5 * (minimum - existing.length) < 4 * minimum) minimum++;
  if (sum + 5 * (minimum - existing.length) < 4 * minimum) continue;
  const low = Math.max(2, minimum);
  const target = low + Math.floor(rand() * (7 - low));
  const added = target - existing.length;
  const minFive = Math.max(0, 4 * target - sum - 4 * added);
  const five = minFive + Math.floor(rand() * (added - minFive + 1));
  const scores = shuffle([...Array(five).fill(5), ...Array(added - five).fill(4)]);
  const users = shuffle(profiles.filter((p) => !existing.some((r) => r.user_id === p.id))).slice(0, added);
  users.forEach((p, i) => {
    const created = laterTime(Date.parse(e.created_at), Date.parse(p.created_at));
    ratings.push({ entry_id: e.id, user_id: p.id, score: scores[i], taste: null, value: null, vibe: null, updated_at: timestamp(created), created_at: timestamp(created) });
  });
}
const bodies = ['沙茶酱真的绝，下次还要来！', '人均有点贵，但牛肉确实新鲜。周末要排队半小时以上，建议工作日去。', '同意楼上，吊龙和匙柄是必点。', '外卖送到宿舍楼下大概 35 分钟，汤还是热的。', '踩雷了，等了一个小时才上菜……', 'ok', '这是一条很长很长的评论，用来测试排版在窄屏下是否会溢出：https://example.com/a/very/long/url/that/should/wrap/properly/in/the/comment/box'];
const comments = [];
let cid = 1;
for (const e of entries.slice(0, 20)) {
  const n = e.id === 8 ? 5 : e.id % 4;
  let previous = Date.parse(e.created_at);
  for (let k = 0; k < n; k++) {
    const p = nextUser();
    const created = laterTime(previous, Date.parse(e.created_at), Date.parse(p.created_at));
    const edited = k === 1 ? laterTime(created) : null;
    comments.push({ id: cid++, entry_id: e.id, user_id: p.id, parent_id: k === 2 ? cid - 2 : null, body: bodies[(e.id + k) % bodies.length], is_hidden: cid % 9 === 0, edited_at: edited ? timestamp(edited) : null, created_at: timestamp(created) });
    previous = created;
  }
}
const likes = comments.filter((c) => c.id % 2).map((c) => ({ comment_id: c.id, user_id: '09ab74d7-bc02-4d78-a61a-90fb3d99aa5b' }));
const favorites = [{ entry_id: 1, user_id: ADMIN, created_at: iso(3) }, { entry_id: 3, user_id: ADMIN, created_at: iso(4) }, { entry_id: 6, user_id: ADMIN, created_at: iso(5) }];

const me = () => (LOGGED_OUT ? null : ADMIN);
const prof = (id) => profiles.find((p) => p.id === id);

function entryCards() {
  return entries.map((e) => {
    const c = categories.find((x) => x.id === e.category_id);
    const d = districts.find((x) => x.id === e.district_id);
    const p = prof(e.author_id);
    const rs = ratings.filter((r) => r.entry_id === e.id);
    const avg = (k) => {
      const values = rs.map((r) => r[k]).filter((v) => v != null);
      return values.length ? values.reduce((s, v) => s + v, 0) / values.length : null;
    };
    const tg = tags.filter((t) => e.tag_ids.includes(t.id));
    return {
      ...e, category_name: c?.name ?? null, category_hue: c?.hue ?? null, district_name: d?.name ?? null, area: d?.area ?? null,
      author_name: p?.display_name ?? null, author_avatar: p?.avatar_url ?? null,
      rating_avg: rs.length ? Math.round(avg('score') * 100) / 100 : 0, rating_count: rs.length,
      taste_avg: avg('taste'), value_avg: avg('value'), vibe_avg: avg('vibe'),
      comment_count: comments.filter((x) => x.entry_id === e.id && !x.is_hidden).length,
      favorite_count: favorites.filter((f) => f.entry_id === e.id).length,
      tag_ids: tg.map((t) => t.id), tag_names: tg.map((t) => t.name),
      search_text: [e.name, c?.name, d?.name, d?.area, e.address, e.letter, e.tips, e.hours, e.delivery_spot, tg.map((t) => t.name).join(' ')].filter(Boolean).join(' ')
    };
  });
}
function commentFeed() {
  return comments.map((cm) => {
    const e = entries.find((x) => x.id === cm.entry_id);
    const p = prof(cm.user_id);
    return { id: cm.id, entry_id: cm.entry_id, entry_name: e?.name, entry_kind: e?.kind, user_id: cm.user_id, author_name: p?.display_name, author_avatar: p?.avatar_url, author_role: p?.role, parent_id: cm.parent_id, body: cm.body, is_hidden: cm.is_hidden, edited_at: cm.edited_at, created_at: cm.created_at, like_count: likes.filter((l) => l.comment_id === cm.id).length, liked_by_me: likes.some((l) => l.comment_id === cm.id && l.user_id === me()), author_score: ratings.find((r) => r.entry_id === cm.entry_id && r.user_id === cm.user_id)?.score ?? null };
  });
}
const tables = {
  categories: () => categories, districts: () => districts, tags: () => tags, entries: () => entries,
  entry_cards: entryCards, comment_feed: commentFeed, ratings: () => ratings, comments: () => comments,
  comment_likes: () => likes, favorites: () => favorites, profiles: () => profiles
};
const store = { categories, districts, tags, entries, ratings, comments, comment_likes: likes, favorites, profiles };

const delay = (v) => new Promise((r) => setTimeout(() => r(v), 60));
class Query {
  constructor(table) { this.table = table; this.filters = []; this.orders = []; this.op = 'select'; this.lim = null; this.rng = null; this.one = null; this.wantCount = false; }
  select(_c, opts) { if (this.op === 'select') this.op = 'select'; else this.returning = true; if (opts?.count) this.wantCount = true; return this; }
  eq(k, v) { this.filters.push((r) => r[k] === v); return this; }
  neq(k, v) { this.filters.push((r) => r[k] !== v); return this; }
  in(k, vs) { this.filters.push((r) => vs.includes(r[k])); return this; }
  lte(k, v) { this.filters.push((r) => r[k] != null && r[k] <= v); return this; }
  gte(k, v) { this.filters.push((r) => r[k] != null && r[k] >= v); return this; }
  is(k, v) { this.filters.push((r) => r[k] === v); return this; }
  ilike(k, pat) { const s = pat.replace(/%/g, '').toLowerCase(); this.filters.push((r) => String(r[k] ?? '').toLowerCase().includes(s)); return this; }
  contains(k, vs) { this.filters.push((r) => vs.every((v) => (r[k] || []).includes(v))); return this; }
  order(k, o = {}) { this.orders.push([k, o.ascending !== false]); return this; }
  range(a, b) { this.rng = [a, b]; return this; }
  limit(n) { this.lim = n; return this; }
  maybeSingle() { this.one = 'maybe'; return this; }
  single() { this.one = 'single'; return this; }
  insert(v) { this.op = 'insert'; this.payload = v; return this; }
  update(v) { this.op = 'update'; this.payload = v; return this; }
  upsert(v) { this.op = 'upsert'; this.payload = v; return this; }
  delete() { this.op = 'delete'; return this; }
  run() {
    if (this.op !== 'select') {
      const arr = store[this.table];
      if (this.op === 'insert' || this.op === 'upsert') { const row = { id: Math.floor(Math.random() * 1e6), created_at: new Date().toISOString(), ...this.payload }; arr?.push(row); return { data: this.one ? { id: row.id } : [row], error: null }; }
      if (this.op === 'update') { arr?.filter((r) => this.filters.every((f) => f(r))).forEach((r) => Object.assign(r, this.payload)); return { data: null, error: null }; }
      if (this.op === 'delete') { if (arr) for (let i = arr.length - 1; i >= 0; i--) if (this.filters.every((f) => f(arr[i]))) arr.splice(i, 1); return { data: null, error: null }; }
    }
    let rows = (tables[this.table]?.() ?? []).filter((r) => this.filters.every((f) => f(r)));
    const ords = [...this.orders].reverse();
    for (const [k, asc] of ords) rows = [...rows].sort((a, b) => { const x = a[k], y = b[k]; if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return (x > y ? 1 : x < y ? -1 : 0) * (asc ? 1 : -1); });
    const count = rows.length;
    if (this.rng) rows = rows.slice(this.rng[0], this.rng[1] + 1);
    if (this.lim != null) rows = rows.slice(0, this.lim);
    rows = rows.map((r) => ({ ...r }));
    if (this.one) return { data: rows[0] ?? null, error: null, count };
    return { data: rows, error: null, count };
  }
  then(res, rej) { return delay(this.run()).then(res, rej); }
}

function account() {
  const p = prof(ADMIN);
  return { ...p, invitees: profiles.filter((x) => x.invited_by === ADMIN).map(({ id, display_name, avatar_url, created_at }) => ({ id, display_name, avatar_url, created_at })) };
}
const rpcs = {
  site_stats: () => ({ entries: entries.filter((e) => e.status === 'published' && e.kind === 'recommend').length, avoids: entries.filter((e) => e.status === 'published' && e.kind === 'avoid').length, researchers: profiles.length, ratings: ratings.length, comments: comments.filter((c) => !c.is_hidden).length, pending: me() ? 2 : null }),
  my_account: () => (me() ? account() : null),
  invite_status: ({ p_code }) => (!p_code ? 'required' : profiles.some((p) => p.invite_code === p_code) ? 'ok' : 'invalid'),
  admin_list_users: () => profiles.map((p) => ({ ...p, invited_by_name: prof(p.invited_by)?.display_name ?? null, entry_count: entries.filter((e) => e.author_id === p.id).length, comment_count: comments.filter((c) => c.user_id === p.id).length, rating_count: ratings.filter((r) => r.user_id === p.id).length, last_sign_in_at: iso(1), total_count: profiles.length })),
  save_entry: () => 999
};
const user = { id: ADMIN, email: prof(ADMIN).email, user_metadata: { display_name: prof(ADMIN).display_name } };
const session = { user, access_token: 'x' };

export const hasSupabaseConfig = true;
export const supabase = {
  from: (t) => new Query(t),
  rpc: (name, args = {}) => delay({ data: rpcs[name] ? rpcs[name](args) : null, error: null }),
  auth: {
    getSession: async () => ({ data: { session: me() ? session : null }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    signInWithPassword: async () => { localStorage.removeItem('qa-anon'); return { data: { session, user }, error: null }; },
    signUp: async () => ({ data: { session: null, user }, error: null }),
    signOut: async () => { localStorage.setItem('qa-anon', '1'); return { error: null }; },
    resend: async () => ({ error: null }), resetPasswordForEmail: async () => ({ error: null }), updateUser: async () => ({ data: { user }, error: null })
  },
  storage: { from: () => ({ upload: async () => ({ data: {}, error: null }), getPublicUrl: (p) => ({ data: { publicUrl: `https://example.invalid/storage/v1/object/public/x/${p}` } }), remove: async () => ({ error: null }) }) }
};
export function db() { return supabase; }
