import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';

import { apiGet } from '@/lib/api/server';
import type { PartnerCourse } from '@/lib/api/types';
import { CLAIM_HOME, canManageCourses } from '@/lib/auth/roles';
import { getViewer } from '@/lib/auth/session';

import { COURSE_COOKIE, pickCourse } from './pick-course';

/** Courses the signed-in partner holds a permission for (`GET /partner/courses`). Read once per request. */
export const getPartnerCourses = cache(async (): Promise<PartnerCourse[]> => {
  const viewer = await getViewer();
  if (!viewer || !canManageCourses(viewer.roles)) return [];
  const res = await apiGet<{ items: PartnerCourse[] }>('/partner/courses', '/portal');
  return res?.items ?? [];
});

/** Same as `getPartnerCourses` but never throws: the menu and top bar must render even if the API is down. */
export async function getPartnerCoursesSafe(): Promise<PartnerCourse[]> {
  try {
    return await getPartnerCourses();
  } catch {
    return [];
  }
}

/**
 * For course management pages: the selected course, or a redirect to the claim page when the user is not a
 * partner or has no course yet (decision 0003: a partner without a course sees the claim and waiting screen).
 */
export async function requireCourse(): Promise<{ course: PartnerCourse; courses: PartnerCourse[] }> {
  const viewer = await getViewer();
  if (!viewer) redirect('/login');
  if (!canManageCourses(viewer.roles)) redirect(CLAIM_HOME);
  const courses = await getPartnerCourses();
  const course = pickCourse(courses, (await cookies()).get(COURSE_COOKIE)?.value);
  if (!course) redirect(CLAIM_HOME);
  return { course, courses };
}
