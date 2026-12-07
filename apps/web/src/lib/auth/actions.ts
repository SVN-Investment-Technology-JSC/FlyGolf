'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { homeFor, isRole, safeNext } from './roles';
import { DEV_ROLE_COOKIE, devAuthEnabled } from './session';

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
  // Khi có D06: gọi API đăng xuất (đề xuất `POST /auth/logout`) để huỷ phiên và xoá cookie httpOnly.
  redirect('/login');
}

