import { NextResponse, type NextRequest } from 'next/server';

// Kiểm tra lạc quan: chỉ xem có cookie phiên hay không, không gọi API.
// Kiểm tra vai trò nằm ở layout (RoleGate), quyền thật do API kiểm (NFR-01).
// Tên cookie giữ đồng bộ với src/lib/auth/session.ts.
const SESSION_COOKIE = 'fg_session';
// fg_session hết hạn sau 30 phút nhưng fg_session_exp còn lâu hơn: có cookie này vẫn cho vào để trang tự làm mới phiên.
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
