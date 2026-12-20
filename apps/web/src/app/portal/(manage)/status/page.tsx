import { Info } from 'lucide-react';
import type { Metadata } from 'next';
import { getTimeZone, getTranslations } from 'next-intl/server';

import { AddNotice } from '@/components/portal/status/add-notice';
import { NoticeList, type NoticeItem } from '@/components/portal/status/notice-list';
import { StatusForm } from '@/components/portal/status/status-form';
import { StatusTag, TAG_TONES } from '@/components/ui/status-tag';
import { UpdatedAt } from '@/components/ui/updated-at';
import { apiGet } from '@/lib/api/server';
import type { CourseDetail } from '@/lib/api/types';
import { formatTimeZone } from '@/lib/format';
import { requireCourse } from '@/lib/portal/courses';

// Reads the session and the course permission, so it cannot be prerendered for instant navigation (L1).
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('portal.status'))('title') };
}

/**
 * Current and upcoming notices from the public course detail, each marked as in progress or not.
 * `null` while the course is not published (the public endpoint returns 404).
 */
async function loadNotices(courseId: string): Promise<NoticeItem[] | null> {
  const detail = await apiGet<CourseDetail>(`/courses/${courseId}`, '/portal/status');
  if (!detail) return null;
  const now = Date.now();
  return detail.maintenanceNotices.map((n) => ({ ...n, ongoing: new Date(n.startsAt).getTime() <= now }));
}

/** Course operating status and maintenance notices (T15.S4, FR-13, FR-31, BR-09). */
export default async function PortalStatusPage() {
  const { course } = await requireCourse();
  const notices = await loadNotices(course.id);
  const t = await getTranslations('portal');
  const ts = await getTranslations('portal.status');

  return (
    <div className="mx-auto w-full max-w-2xl space-y-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">{ts('title')}</h1>
        <p className="text-muted-foreground">{ts('lead', { course: course.name })}</p>
      </header>

      <section aria-labelledby="status-heading" className="space-y-5 rounded-card border border-line bg-card p-4 sm:p-6">
        <div className="space-y-2">
          <h2 id="status-heading" className="text-lg font-bold">
            {ts('current.heading')}
          </h2>
          <StatusTag tone={TAG_TONES.course[course.operatingStatus]}>
            {t(`courseStatus.${course.operatingStatus}`)}
          </StatusTag>
          {course.statusNote ? <p className="break-words whitespace-pre-line">{course.statusNote}</p> : null}
          <UpdatedAt at={course.statusUpdatedAt} source={course.statusSource} />
        </div>
        <hr className="border-line" />
        <div className="space-y-3">
          <h2 className="text-lg font-bold">{ts('form.heading')}</h2>
          <StatusForm
            // Reset the form to the saved value after a refresh or a course switch.
            key={`${course.id}:${course.statusUpdatedAt}`}
            courseId={course.id}
            status={course.operatingStatus}
            note={course.statusNote}
          />
        </div>
      </section>

      <section aria-labelledby="notices-heading" className="space-y-4">
        <div className="space-y-1">
          <h2 id="notices-heading" className="text-lg font-bold">
            {ts('notices.heading')}
          </h2>
          <p className="text-sm text-muted-foreground">{ts('notices.lead', { zone: formatTimeZone(await getTimeZone()) })}</p>
        </div>
        <AddNotice key={course.id} courseId={course.id} />
        {notices ? (
          <NoticeList courseId={course.id} notices={notices} />
        ) : (
          <p className="flex items-start gap-3 rounded-card border border-line bg-surface-muted p-4 text-sm">
            <Info aria-hidden className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
            {ts('notices.unpublished')}
          </p>
        )}
      </section>
    </div>
  );
}
