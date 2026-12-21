import { cookies } from 'next/headers';
import { getTranslations } from 'next-intl/server';

import { getPartnerCoursesSafe } from '@/lib/portal/courses';
import { COURSE_COOKIE, pickCourse } from '@/lib/portal/pick-course';

import { CourseSelect } from './course-select';

/**
 * The course a partner is working on, in the top bar (S6). Only permitted courses are listed;
 * with two or more the partner can switch. Reads the session, so it sits inside `<Suspense>`.
 */
export async function CoursePicker({ className }: { className?: string }) {
  const courses = await getPartnerCoursesSafe();
  const current = pickCourse(courses, (await cookies()).get(COURSE_COOKIE)?.value);
  if (!current) return null;
  const t = await getTranslations('portal.coursePicker');

  if (courses.length === 1) {
    return (
      <div className={className}>
        <p className="min-w-0 truncate text-base font-semibold" title={current.name}>
          <span className="sr-only">{t('label')}: </span>
          {current.name}
        </p>
      </div>
    );
  }
  return (
    <div className={className}>
      <CourseSelect
      label={t('label')}
      currentId={current.id}
        options={courses.map((c) => ({ id: c.id, name: c.name }))}
      />
    </div>
  );
}
