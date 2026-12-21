// Pure course selection, kept apart from the server code so it can be unit tested.

export const COURSE_COOKIE = 'fg_portal_course';

/**
 * The course the partner works on: the one in the cookie if they still hold a permission for it,
 * otherwise the first one. A cookie pointing at another course is ignored (BR-07); the API also checks.
 */
export function pickCourse<T extends { id: string }>(courses: readonly T[], cookieValue: string | undefined): T | null {
  if (courses.length === 0) return null;
  return courses.find((c) => c.id === cookieValue) ?? courses[0];
}
