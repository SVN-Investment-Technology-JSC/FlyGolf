// Send to the browser only the keys that 'use client' components use (0004-N2).
// Sending the whole file makes every page, even the public /login, carry the text of every Portal/Admin screen
// and the dev hints. Server components translate with getTranslations and do not need to be here.
// When adding keys for a client component, add the path to CLIENT_KEYS.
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

// Keys for client components of the Portal, sent only on /portal pages (portal/layout.tsx), not on /login or /admin.
export const PORTAL_CLIENT_KEYS = ['portal.form', 'portal.pricing', 'portal.claim.form', 'portal.courseStatus', 'portal.status.forbidden', 'portal.status.form', 'portal.status.notices', 'portal.status.add', 'portal.course.edit', 'portal.course.weekdays', 'portal.requests.act'] as const;

type Tree = { [key: string]: unknown };

/** Pick branches by dotted path (`login.phone`), keeping the nested structure. */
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
