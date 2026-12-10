/**
 * Ghép host của API vào đường dẫn tương đối API trả về, ví dụ `avatarUrl` = `/api/v1/uploads/avatars/x.png`.
 * URL tuyệt đối (sau này ảnh nằm ở S3/R2) giữ nguyên.
 */
export function assetUrl(path: string | null | undefined, apiUrl: string): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  const origin = /^(https?:\/\/[^/]+)/i.exec(apiUrl)?.[1];
  if (!origin) return path;
  return `${origin}${path.startsWith('/') ? '' : '/'}${path}`;
}
