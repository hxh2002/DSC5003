import seed from './seed.json';

const params = new URLSearchParams(location.search);
const LOGGED_OUT = params.has('anon');

let rnd = 42;
const rand = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
const now = Date.now();
const iso = (daysAgo) => new Date(now - daysAgo * 864e5).toISOString();

const ADMIN = '00000000-0000-0000-0000-00000000000a';
const profiles = [
  { id: ADMIN, display_name: '高飞', avatar_url: null, bio: '东莞校区研究员，专注潮汕牛肉火锅与宵夜。', identity: 'phd', role: 'admin', invite_code: '12345678', invited_by: null, invite_quota: 10, invited_count: 3, is_banned: false, created_at: iso(120), email: 'gaofei@cityu-dg.edu.cn' },
  { id: 'u1', display_name: '小林同学', avatar_url: null, bio: '本科生，吃货一枚', identity: 'undergrad', role: 'user', invite_code: '22223333', invited_by: ADMIN, invite_quota: 3, invited_count: 0, is_banned: false, created_at: iso(60), email: 'lin@example.com' },
  { id: 'u2', display_name: 'Professor Chan', avatar_url: null, bio: null, identity: 'staff', role: 'user', invite_code: '33334444', invited_by: ADMIN, invite_quota: 3, invited_count: 1, is_banned: false, created_at: iso(40), email: 'chan@example.com' },
  { id: 'u3', display_name: '一个名字特别特别长的研究员同学', avatar_url: null, bio: '好吃的都在这', identity: 'postgrad', role: 'user', invite_code: '44445555', invited_by: 'u2', invite_quota: 3, invited_count: 0, is_banned: true, created_at: iso(20), email: 'verylongemailaddress.researcher@example.com' }
];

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
  author_id: i % 7 === 0 ? ADMIN : i % 5 === 0 ? 'u1' : null, reject_reason: null, reviewed_at: null,
  created_at: iso(58 - i), updated_at: iso(58 - i), tag_ids: e.tags.map((t) => byName(tags, t)?.id).filter(Boolean)
}));
// pending / rejected samples
entries.push({ ...entries[1], id: 101, name: '待审核：屏山村新开的猪脚饭', status: 'pending', is_featured: false, author_id: 'u1', created_at: iso(1), letter: '分量很足，猪脚卤得入味，十五块钱吃到撑。老板娘人很好，会多给一勺卤汁。', tips: '中午人多' });
entries.push({ ...entries[3], id: 102, name: '待审核：一家很难吃的麻辣烫', kind: 'avoid', status: 'pending', is_featured: false, author_id: 'u2', created_at: iso(2) });
entries.push({ ...entries[4], id: 103, name: '被退回的条目', status: 'rejected', reject_reason: '信息不完整，请补充地址', is_featured: false, author_id: ADMIN, created_at: iso(3) });

const ratings = [];
for (const e of entries) {
  if (e.id % 3 === 0 || e.letter?.length > 20) {
    for (const p of profiles) if (rand() > 0.35) ratings.push({ entry_id: e.id, user_id: p.id, score: 2 + Math.floor(rand() * 4), taste: 3 + Math.floor(rand() * 3), value: 2 + Math.floor(rand() * 4), vibe: 2 + Math.floor(rand() * 4), updated_at: iso(rand() * 30), created_at: iso(30) });
  }
}
const bodies = ['沙茶酱真的绝，下次还要来！', '人均有点贵，但牛肉确实新鲜。周末要排队半小时以上，建议工作日去。', '同意楼上，吊龙和匙柄是必点。', '外卖送到宿舍楼下大概 35 分钟，汤还是热的。', '踩雷了，等了一个小时才上菜……', 'ok', '这是一条很长很长的评论，用来测试排版在窄屏下是否会溢出：https://example.com/a/very/long/url/that/should/wrap/properly/in/the/comment/box'];
const comments = [];
let cid = 1;
for (const e of entries.slice(0, 20)) {
  const n = e.id === 8 ? 5 : e.id % 4;
  for (let k = 0; k < n; k++) {
    const p = profiles[(e.id + k) % profiles.length];
    comments.push({ id: cid++, entry_id: e.id, user_id: p.id, parent_id: k === 2 ? cid - 2 : null, body: bodies[(e.id + k) % bodies.length], is_hidden: cid % 9 === 0, edited_at: k === 1 ? iso(1) : null, created_at: iso(20 - k - e.id * 0.1) });
  }
}
const likes = comments.filter((c) => c.id % 2).map((c) => ({ comment_id: c.id, user_id: 'u1' }));
const favorites = [{ entry_id: 1, user_id: ADMIN, created_at: iso(3) }, { entry_id: 3, user_id: ADMIN, created_at: iso(4) }, { entry_id: 6, user_id: ADMIN, created_at: iso(5) }];

const me = () => (LOGGED_OUT ? null : ADMIN);
const prof = (id) => profiles.find((p) => p.id === id);

function entryCards() {
  return entries.map((e) => {
    const c = categories.find((x) => x.id === e.category_id);
    const d = districts.find((x) => x.id === e.district_id);
    const p = prof(e.author_id);
    const rs = ratings.filter((r) => r.entry_id === e.id);
    const avg = (k) => (rs.length ? rs.reduce((s, r) => s + (r[k] ?? 0), 0) / rs.length : null);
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
  invite_status: ({ p_code }) => (!p_code ? 'required' : p_code === '12345678' ? 'ok' : 'invalid'),
  admin_list_users: () => profiles.map((p) => ({ ...p, invited_by_name: prof(p.invited_by)?.display_name ?? null, entry_count: entries.filter((e) => e.author_id === p.id).length, comment_count: comments.filter((c) => c.user_id === p.id).length, rating_count: ratings.filter((r) => r.user_id === p.id).length, last_sign_in_at: iso(1), total_count: profiles.length })),
  save_entry: () => 999
};
const user = { id: ADMIN, email: 'gaofei@cityu-dg.edu.cn', user_metadata: { display_name: '高飞' } };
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
