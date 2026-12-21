import { Clock3, MapPin } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { PartnerCourse } from '@/lib/api/types';

import { CourseNote } from './course-note';
import { InfoRow, SectionCard } from './section-card';

/** The course is not published yet (the public detail returns 404): show what the partner list knows. */
export function CoursePending({ course }: { course: PartnerCourse }) {
  const t = useTranslations('portal.course');
  return (
    <div className="space-y-4">
      <SectionCard icon={MapPin} title={t('general')}>
        <dl className="space-y-3">
          <InfoRow label={t('name')}>{course.name}</InfoRow>
          <InfoRow label={t('address')}>{course.address}</InfoRow>
        </dl>
      </SectionCard>
      <section role="status" className="flex gap-3 rounded-card bg-warning-soft p-4 sm:p-6">
        <Clock3 aria-hidden className="mt-0.5 size-5 shrink-0 text-warning" />
        <div className="min-w-0 space-y-1">
          <h2 className="text-base font-semibold text-warning">{t('pendingTitle')}</h2>
          <p className="text-base text-ink">{t('pendingLead')}</p>
        </div>
      </section>
      <CourseNote />
    </div>
  );
}
