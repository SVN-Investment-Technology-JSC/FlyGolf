import { NextResponse, type NextRequest } from 'next/server';

// Optimistic check: only looks for a session cookie, without calling the API.
// Role checks live in the layout (RoleGate); the API enforces real permissions (NFR-01).
// Keep cookie names in sync with src/lib/auth/session.ts.
const SESSION_COOKIE = 'fg_session';
// fg_session expires after 30 minutes but fg_session_exp lasts longer: with this cookie, still let the user in so the page can refresh the session.
const EXP_COOKIE = 'fg_session_exp';
const DEV_ROLE_COOKIE = 'fg_dev_role';
const devAuthEnabled = process.env.NODE_ENV !== 'production';

export function proxy(request: NextRequest) {
  const hasSession =
    request.cookies.has(SESSION_COOKIE) || request.cookies.has(EXP_COOKIE) || (devAuthEnabled && request.cookies.has(DEV_ROLE_COOKIE));
  if (hasSession) return NextResponse.next();

  const login = new URL('/login', request.url);
  login.searchParams.set('next', request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ['/portal/:path*', '/admin/:path*'],
};
