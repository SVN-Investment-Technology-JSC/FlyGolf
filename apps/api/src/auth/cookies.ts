import type { AuthConfig } from './auth.config';

// Four web session cookies (docs/decisions/0003, section C2). Only the API sets cookies; web reads fg_csrf and fg_session_exp.
export const COOKIE = {
  session: 'fg_session',
  refresh: 'fg_refresh',
  csrf: 'fg_csrf',
  sessionExp: 'fg_session_exp',
} as const;

export const REFRESH_COOKIE_PATH = '/api/v1/auth';

export interface CookieResponse {
  cookie(name: string, value: string, options: Record<string, unknown>): unknown;
}

export function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const name = part.slice(0, i).trim();
    if (!name || name in out) continue;
    try {
      out[name] = decodeURIComponent(part.slice(i + 1).trim());
    } catch {
      /* skip malformed cookie */
    }
  }
  return out;
}

export interface WebSession {
  accessToken: string;
  accessExpEpochMs: number;
  refreshToken: string;
  csrfToken: string;
}

export function writeSessionCookies(res: CookieResponse, cfg: AuthConfig, s: WebSession): void {
  const base = { sameSite: 'lax', secure: cfg.cookieSecure };
  const refreshAge = cfg.refreshTtlSeconds * 1000;
  res.cookie(COOKIE.session, s.accessToken, { ...base, httpOnly: true, path: '/', maxAge: cfg.accessTtlSeconds * 1000 });
  res.cookie(COOKIE.refresh, s.refreshToken, { ...base, httpOnly: true, path: REFRESH_COOKIE_PATH, maxAge: refreshAge });
  res.cookie(COOKIE.csrf, s.csrfToken, { ...base, httpOnly: false, path: '/', maxAge: refreshAge });
  res.cookie(COOKIE.sessionExp, String(s.accessExpEpochMs), { ...base, httpOnly: false, path: '/', maxAge: refreshAge });
}

// Clear with Max-Age=0 and the same Path used when setting; with a wrong Path the browser does not clear it.
export function clearSessionCookies(res: CookieResponse, cfg: AuthConfig): void {
  const base = { sameSite: 'lax', secure: cfg.cookieSecure, maxAge: 0 };
  res.cookie(COOKIE.session, '', { ...base, httpOnly: true, path: '/' });
  res.cookie(COOKIE.refresh, '', { ...base, httpOnly: true, path: REFRESH_COOKIE_PATH });
  res.cookie(COOKIE.csrf, '', { ...base, httpOnly: false, path: '/' });
  res.cookie(COOKIE.sessionExp, '', { ...base, httpOnly: false, path: '/' });
}
