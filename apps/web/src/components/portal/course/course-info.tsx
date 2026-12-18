import { CalendarClock, Clock, MapPin, Phone } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { CourseDetail } from '@/lib/api/types';

import { toLocalPhone } from './contact-form';
import { CourseNote } from './course-note';
import { EditContact } from './edit-contact';
import { EditTimeWindows } from './edit-time-windows';
import { HoursList } from './hours-list';
import { InfoRow, SectionCard } from './section-card';

/**
 * Course information as published on FlyGolf (`GET /courses/{id}`). The partner edits the contact phone and
 * email, opening hours and intake windows; the rest is managed by FlyGolf.
 */
export function CourseInfo({ course }: { course: CourseDetail }) {
  const t = useTranslations('portal.course');
  const tel = course.contactPhone?.replace(/[^\d+]/g, '');
  // Stored as +84…; shown the way Vietnamese numbers are written locally.
  const phone = toLocalPhone(course.contactPhone);
  return (
    <div className="space-y-4">
      {course.coverPhotoUrl ? (
        // Plain <img>: next.config has no remote image hosts and the cover comes from FlyGolf storage.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={course.coverPhotoUrl}
          alt={t('coverAlt', { name: course.name })}
          className="aspect-[16/9] w-full rounded-card bg-surface-muted object-cover"
        />
      ) : null}

      <SectionCard icon={MapPin} title={t('general')}>
        <dl className="grid gap-3 sm:grid-cols-2">
          <InfoRow label={t('name')}>{course.name}</InfoRow>
          <InfoRow label={t('area')}>{t('areaValue', { area: course.area.name, city: course.area.city })}</InfoRow>
          <InfoRow label={t('address')}>{course.address}</InfoRow>
          <InfoRow label={t('holes')}>{t('holesValue', { count: course.holes })}</InfoRow>
        </dl>
      </SectionCard>

      <SectionCard icon={Phone} title={t('contact')} action={<EditContact courseId={course.id} phone={course.contactPhone} />}>
        <dl>
          <InfoRow label={t('contactPhone')}>
            {course.contactPhone && tel ? (
              <a
                href={`tel:${tel}`}
                aria-label={t('callPhone', { phone })}
                className="inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline"
              >
                {phone}
              </a>
            ) : (
              <span className="text-muted-foreground">{t('notProvided')}</span>
            )}
          </InfoRow>
        </dl>
      </SectionCard>

      <SectionCard
        icon={Clock}
        title={t('openingHours')}
        action={<EditTimeWindows courseId={course.id} kind="openingHours" openingHours={course.openingHours} intakeWindows={course.intakeWindows} />}
      >
        <HoursList windows={course.openingHours} />
      </SectionCard>

      <SectionCard
        icon={CalendarClock}
        title={t('intakeWindows')}
        action={<EditTimeWindows courseId={course.id} kind="intakeWindows" openingHours={course.openingHours} intakeWindows={course.intakeWindows} />}
      >
        <p className="text-sm text-muted-foreground">{t('intakeHint')}</p>
        <HoursList windows={course.intakeWindows} />
      </SectionCard>

      <CourseNote />
    </div>
  );
}
