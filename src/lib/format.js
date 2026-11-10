// 研究标本编号
export function serialNo(id) {
  return `No.${String(id ?? 0).padStart(3, '0')}`;
}

export function formatScore(v) {
  const n = Number(v);
  return (Number.isFinite(n) ? n : 0).toFixed(1);
}

export function formatPrice(v) {
  if (v == null || v === '') return '';
  const n = Number(v);
  return Number.isFinite(n) ? `¥${Math.round(n)}` : '';
}

export function formatKm(v) {
  if (v == null || v === '') return '';
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) return '';
  return n < 1 ? `${Math.round(n * 1000)} m` : `${n.toFixed(n < 10 ? 1 : 0)} km`;
}

export function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

export function formatRelative(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const seconds = (Date.now() - d.getTime()) / 1000;
  if (seconds < 60) return '刚刚';
  if (seconds < 3600) return `${Math.floor(seconds / 60)} 分钟前`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} 小时前`;
  if (seconds < 2592000) return `${Math.floor(seconds / 86400)} 天前`;
  return formatDate(d);
}

export function formatCount(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return '0';
  if (v < 1000) return String(v);
  if (v < 10000) return `${(v / 1000).toFixed(1)}k`;
  return `${(v / 10000).toFixed(1)}w`;
}
