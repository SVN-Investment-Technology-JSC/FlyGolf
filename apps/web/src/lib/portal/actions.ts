'use server';

import { cookies } from 'next/headers';

import { COURSE_COOKIE } from './pick-course';

/** Remembers the course a partner manages. Only the id is stored; the server re-checks it against the permission list. */
export async function selectCourse(formData: FormData): Promise<void> {
  const id = formData.get('courseId');
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return;
  (await cookies()).set(COURSE_COOKIE, id, { httpOnly: true, sameSite: 'lax', path: '/portal', maxAge: 60 * 60 * 24 * 365 });
}
