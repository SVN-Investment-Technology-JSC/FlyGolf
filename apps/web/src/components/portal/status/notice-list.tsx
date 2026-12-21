import { CalendarClock } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useViewerTimeZone } from '@/i18n/use-time-zone';

import type { MaintenanceNotice } from '@/lib/api/types';
import { formatDateTime } from '@/lib/format';

import { DeleteNotice } from './delete-notice';

/** A notice plus whether it has already started (computed by the page loader, not during render). */
export type NoticeItem = MaintenanceNotice & { ongoing: boolean };

/** Current and upcoming maintenance notices of the course, as golfers see them (FR-31). */
export function NoticeList({ courseId, notices }: { courseId: string; notices: NoticeItem[] }) {
  const t = useTranslations('portal.status.notices');
  const timeZone = useViewerTimeZone();

  if (notices.length === 0) {
    return (
      <div className="flex items-center gap-3 rounded-card border border-dashed border-line bg-surface-muted p-4 text-muted-foreground">
        <CalendarClock aria-hidden className="size-5 shrink-0" />
        <p>{t('empty')}</p>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {notices.map((n) => {
        const { ongoing } = n;
        return (
          <li key={n.id} className="space-y-2 rounded-card border border-line bg-card p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="min-w-0 text-base font-semibold break-words">{n.title}</h3>
              <span
                className={
                  ongoing
                    ? 'inline-flex min-h-7 items-center rounded-tag bg-warning-soft px-2.5 text-sm font-semibold text-warning'
                    : 'inline-flex min-h-7 items-center rounded-tag bg-surface-muted px-2.5 text-sm font-semibold text-muted-foreground'
                }
              >
                {ongoing ? t('ongoing') : t('upcoming')}
              </span>
            </div>
            <p className="text-sm break-words whitespace-pre-line">{n.message}</p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
              <dt className="text-muted-foreground">{t('from')}</dt>
              <dd className="font-medium tabular-nums">{formatDateTime(n.startsAt, timeZone)}</dd>
              <dt className="text-muted-foreground">{t('to')}</dt>
              <dd className="font-medium tabular-nums">{n.endsAt ? formatDateTime(n.endsAt, timeZone) : t('noEnd')}</dd>
            </dl>
            <DeleteNotice courseId={courseId} noticeId={n.id} title={n.title} />
          </li>
        );
      })}
    </ul>
  );
}
