// 编号格式：FRP-0001
export function serialNo(id) {
  return `FRP-${String(id).padStart(4, '0')}`;
}

// 评分：保留一位小数，0 显示为 —
export function formatScore(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return '—';
  return n.toFixed(1);
}

// 价格
export function formatPrice(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return '';
  return `¥${n}`;
}

// 距离
export function formatKm(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return '';
  return n < 1 ? `${Math.round(n * 1000)}m` : `${n.toFixed(1)}km`;
}

// 日期
export function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = Date.now();
  const diff = now - d.getTime();
  const day = 86400000;
  if (diff < day) return '今天';
  if (diff < 2 * day) return '昨天';
  if (diff < 7 * day) return `${Math.floor(diff / day)} 天前`;
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

// 相对时间（评论）
export function formatRelative(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  const min = 60000;
  if (diff < min) return '刚刚';
  if (diff < 60 * min) return `${Math.floor(diff / min)} 分钟前`;
  if (diff < 24 * 60 * min) return `${Math.floor(diff / (60 * min))} 小时前`;
  if (diff < 7 * 24 * 60 * min) return `${Math.floor(diff / (24 * 60 * min))} 天前`;
  return formatDate(iso);
}

// 数字千分位
export function formatCount(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return '0';
  if (v < 1000) return String(v);
  if (v < 10000) return `${(v / 1000).toFixed(1)}k`;
  return `${(v / 10000).toFixed(1)}w`;
}
