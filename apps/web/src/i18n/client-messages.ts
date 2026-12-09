// Chỉ gửi xuống trình duyệt những khoá mà component 'use client' dùng (0004-N2).
// Gửi cả file thì trang nào, kể cả /login công khai, cũng mang theo chữ của mọi màn Portal/Admin
// và câu gợi ý dev. Component server dịch bằng getTranslations, không cần có ở đây.
// Thêm khoá cho component client thì thêm đường dẫn vào CLIENT_KEYS.
export const CLIENT_KEYS = [
  'language',
  'common.retry',
  'common.close',
  'pageError',
  'shell',
  'errors',
  'login.phone',
  'login.otp',
  'login.name',
  'login.agree',
  'login.sendCode',
  'login.createAndSignIn',
  'login.signIn',
  'login.changePhone',
  'login.newUser',
] as const;

type Tree = { [key: string]: unknown };

/** Lấy các nhánh theo đường dẫn chấm (`login.phone`), giữ nguyên cấu trúc lồng. */
export function pickMessages(messages: Tree, paths: readonly string[] = CLIENT_KEYS): Tree {
  const out: Tree = {};
  for (const path of paths) {
    const parts = path.split('.');
    let src: unknown = messages;
    for (const p of parts) src = src && typeof src === 'object' ? (src as Tree)[p] : undefined;
    if (src === undefined) continue;
    let dst = out;
    parts.slice(0, -1).forEach((p) => {
      dst = (dst[p] ??= {}) as Tree;
    });
    dst[parts[parts.length - 1]] = src;
  }
  return out;
}
