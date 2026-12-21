import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { CourseInfo } from '@/components/portal/course/course-info';
import { CoursePending } from '@/components/portal/course/course-pending';
import { apiGet } from '@/lib/api/server';
import type { CourseDetail } from '@/lib/api/types';
import { requireCourse } from '@/lib/portal/courses';

// Reads the session and the course permission, so it cannot be prerendered for instant navigation (L1).
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('portal.course'))('metaTitle') };
}

// Course information with contact and hours editing (T15). The shell wraps the page in <Suspense>; API errors go to portal/error.tsx.
export default async function PortalCoursePage() {
  const { course } = await requireCourse();
  // 404 means the course is not published yet: the public detail endpoint hides unpublished courses.
  const detail = await apiGet<CourseDetail>(`/courses/${course.id}`, '/portal/course');
  const t = await getTranslations('portal.course');

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold break-words">{t('title')}</h1>
        <p className="text-base text-muted-foreground">{t('lead')}</p>
      </header>
      {detail ? <CourseInfo course={detail} /> : <CoursePending course={course} />}
    </div>
  );
}
