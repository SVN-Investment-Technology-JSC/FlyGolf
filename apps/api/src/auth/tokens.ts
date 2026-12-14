import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

export const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
export const randomToken = (bytes: number) => randomBytes(bytes).toString('base64url');
export const randomOtp = () => String(randomInt(0, 1_000_000)).padStart(6, '0');

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export const hmac = (secret: string, value: string) => createHmac('sha256', secret).update(value).digest('hex');

// Access token: minimal HS256 JWT. Carries only sub (user) and sid (session); roles are NOT in the token.
export interface AccessClaims { sub: string; sid: string; iat: number; exp: number }

const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');

export function signAccess(secret: string, claims: Omit<AccessClaims, 'iat' | 'exp'>, ttlSeconds: number, now = Date.now()): { token: string; exp: number } {
  const iat = Math.floor(now / 1000);
  const exp = iat + ttlSeconds;
  const head = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ ...claims, iat, exp })}`;
  const sig = createHmac('sha256', secret).update(head).digest('base64url');
  return { token: `${head}.${sig}`, exp };
}

export function verifyAccess(secret: string, token: string, now = Date.now()): AccessClaims | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const expected = createHmac('sha256', secret).update(`${parts[0]}.${parts[1]}`).digest('base64url');
  if (!safeEqual(expected, parts[2])) return null;
  try {
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString());
    if (header.alg !== 'HS256') return null;
    const c = JSON.parse(Buffer.from(parts[1], 'base64url').toString()) as AccessClaims;
    if (typeof c.sub !== 'string' || typeof c.sid !== 'string' || typeof c.exp !== 'number') return null;
    return c.exp * 1000 > now ? c : null;
  } catch {
    return null;
  }
}
