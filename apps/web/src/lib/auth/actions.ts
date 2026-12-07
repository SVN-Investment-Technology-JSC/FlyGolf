'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { homeFor, isRole, safeNext } from './roles';
import { API_BASE_URL, DEV_ROLE_COOKIE, SESSION_COOKIE, devAuthEnabled } from './session';

/** Chỉ ở bản dev: vào với một vai trò để test phân quyền trước khi có API đăng nhập. */
export async function signInAsDev(formData: FormData): Promise<void> {
  if (!devAuthEnabled) {
    throw new Error('Không có đăng nhập giả ở bản production.');
  }
  const role = formData.get('role');
  if (!isRole(role)) {
    throw new Error('Vai trò không hợp lệ.');
  }

  const jar = await cookies();
  jar.set(DEV_ROLE_COOKIE, role, { httpOnly: true, sameSite: 'lax', path: '/' });

  const next = safeNext(formData.get('next')?.toString());
  redirect(next ?? homeFor([role]) ?? '/');
}

export async function signOut(): Promise<void> {
  const jar = await cookies();
  jar.delete(DEV_ROLE_COOKIE);

  // Huỷ phiên ở API (idempotent, 204). Web phải gửi X-CSRF-Token bằng giá trị cookie fg_csrf.
  const cookie = ['fg_session', 'fg_refresh', 'fg_csrf', 'fg_session_exp']
    .flatMap((n) => (jar.get(n) ? [`${n}=${jar.get(n)!.value}`] : []))
    .join('; ');
  if (cookie) {
    try {
      await fetch(`${API_BASE_URL}/api/v1/auth/logout`, {
        method: 'POST',
        headers: { cookie, 'x-csrf-token': jar.get('fg_csrf')?.value ?? '' },
        cache: 'no-store',
      });
    } catch {
      // API không trả lời: vẫn xoá cookie phía web
    }
  }
  // Server Action không chuyển Set-Cookie của API về trình duyệt, nên xoá bốn cookie ở đây.
  jar.delete(SESSION_COOKIE);
  jar.delete('fg_csrf');
  jar.delete('fg_session_exp');
  jar.delete({ name: 'fg_refresh', path: '/api/v1/auth' });
  redirect('/login');
}

