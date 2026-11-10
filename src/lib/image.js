// 图片兜底：加载失败时显示首字占位
export function coverStyle(entry) {
  if (entry?.cover_url) return { backgroundImage: `url(${entry.cover_url})` };
  return {};
}

export function firstChar(name) {
  if (!name) return '?';
  const ch = name.trim().charAt(0);
  return ch || '?';
}

// 头像颜色：根据名称哈希生成稳定色
export function avatarColor(name) {
  let h = 0;
  for (let i = 0; i < (name || '').length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
  return `oklch(var(--cover-ink-l) 0.12 ${h})`;
}

export async function validateImage(file, bucket) {
  const maxMB = bucket === 'avatars' ? 5 : 10;
  const label = bucket === 'avatars' ? '头像' : '封面';
  if (!file.size) throw new Error('图片不能为空，请重新选择');
  if (file.size > maxMB * 1024 * 1024) throw new Error(`${label}图片不能超过 ${maxMB} MB`);
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const startsWith = (signature, offset = 0) => signature.every((v, i) => bytes[offset + i] === v);
  let ext;
  let contentType;
  if (startsWith([0xff, 0xd8, 0xff])) {
    ext = 'jpg'; contentType = 'image/jpeg';
  } else if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    ext = 'png'; contentType = 'image/png';
  } else if (startsWith([0x47, 0x49, 0x46, 0x38, 0x37, 0x61]) || startsWith([0x47, 0x49, 0x46, 0x38, 0x39, 0x61])) {
    ext = 'gif'; contentType = 'image/gif';
  } else if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8)) {
    ext = 'webp'; contentType = 'image/webp';
  } else {
    throw new Error('请选择真实的 JPG、PNG、WebP 或 GIF 图片，不支持 SVG 等格式');
  }
  const url = URL.createObjectURL(new Blob([file], { type: contentType }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
  } catch {
    throw new Error('图片已损坏或无法读取，请重新选择');
  } finally {
    URL.revokeObjectURL(url);
  }
  return { ext, contentType };
}
