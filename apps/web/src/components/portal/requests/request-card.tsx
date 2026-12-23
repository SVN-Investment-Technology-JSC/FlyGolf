import { Phone } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

import { formatPhone } from '@/components/portal/course/contact-form';
import { StatusTag, TAG_TONES } from '@/components/ui/status-tag';
import type { PartnerCourseRequest } from '@/lib/api/types';
import { useViewerTimeZone } from '@/i18n/use-time-zone';
import { formatDateTime } from '@/lib/format';

import { PendingActions } from './pending-actions';
import { canRevoke, teeTimeParts } from './request-logic';
import { RevokeConfirmation } from './revoke-confirmation';

/** Digits and a leading + only, for the `tel:` link. */
const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;

/**
 * One course request (wireframe S7): requested tee time, request status and Flight status side by side (BR-06: a
 * full Flight is not a confirmed course), players, Host contact, history (BR-07) and the actions for its state.
 */
export function RequestCard({ request: r }: { request: PartnerCourseRequest }) {
  const t = useTranslations('portal.requests');
  const tDay = useTranslations('portal.course.weekdays');
  const timeZone = useViewerTimeZone();

  const teeTime = (iso: string) => {
    const p = teeTimeParts(iso, timeZone);
    return t('card.teeTime', { weekday: tDay(p.weekday), date: p.date, time: p.time });
  };
  const requested = teeTime(r.requestedTeeTime);
  const summary = t('card.summary', { teeTime: requested, count: r.flight.capacity, name: r.host.displayName });
  const headingId = `request-${r.id}`;

  return (
    <article aria-labelledby={headingId} className="flex w-full flex-col gap-3 rounded-card border border-line bg-card p-4">
      <div className="space-y-2">
        <h2 id={headingId} className="text-lg font-semibold tabular-nums">
          {requested}
        </h2>
        <div className="flex flex-wrap gap-2">
          <StatusTag tone={TAG_TONES.courseRequest[r.status]}>{t(`status.${r.status}`)}</StatusTag>
          <StatusTag tone={TAG_TONES.flight[r.flight.status]}>
            {t('flightTag', { status: t(`flightStatus.${r.flight.status}`) })}
          </StatusTag>
        </div>
      </div>

      <div className="space-y-1">
        <p>
          {t('card.players', {
            // `playerCount` is a snapshot taken when the Host sent the request; the plan is the Flight size.
            capacity: r.flight.capacity,
            acceptedCount: r.flight.acceptedCount,
            minPlayers: r.flight.minPlayers,
          })}
        </p>
        <p className="text-sm text-muted-foreground">{t(`audience.${r.flight.audience}`)}</p>
      </div>

      <div className="space-y-1">
        <p className="font-semibold break-words">{t('card.host', { name: r.host.displayName })}</p>
        {r.host.phone ? (
          <a
            href={telHref(r.host.phone)}
            className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary tabular-nums underline-offset-4 hover:underline"
            aria-label={t('card.callHost', { name: r.host.displayName, phone: formatPhone(r.host.phone) })}
          >
            <Phone aria-hidden className="size-4" />
            {formatPhone(r.host.phone)}
          </a>
        ) : (
          <p className="text-sm text-muted-foreground">{t('card.noPhone')}</p>
        )}
        {r.note ? <p className="break-words whitespace-pre-line">{t('card.hostNote', { note: r.note })}</p> : null}
        <p className="text-sm text-muted-foreground">{t('card.sentAt', { time: formatDateTime(r.createdAt, timeZone) })}</p>
      </div>

      <History request={r} teeTime={teeTime} />

      {r.status === 'pending' ? (
        <PendingActions requestId={r.id} requestedTeeTime={r.requestedTeeTime} summary={summary} />
      ) : null}
      {canRevoke(r) ? <RevokeConfirmation requestId={r.id} summary={summary} /> : null}
    </article>
  );
}

/** What happened to the request after it was sent: who handled it and when (BR-07). */
function History({ request: r, teeTime }: { request: PartnerCourseRequest; teeTime: (iso: string) => string }) {
  const t = useTranslations('portal.requests.card');
  const timeZone = useViewerTimeZone();
  const at = r.respondedAt ? formatDateTime(r.respondedAt, timeZone) : null;
  const by = r.respondedBy?.displayName ?? '';
  const lines: ReactNode[] = [];

  switch (r.status) {
    case 'change_requested':
      if (r.proposedTeeTime) lines.push(<p className="font-semibold">{t('proposedTime', { time: teeTime(r.proposedTeeTime) })}</p>);
      if (r.partnerNote) lines.push(<p className="break-words whitespace-pre-line">{t('partnerNote', { note: r.partnerNote })}</p>);
      if (at && by) lines.push(<p className="text-sm text-muted-foreground">{t('proposedBy', { name: by, time: at })}</p>);
      lines.push(<p className="text-sm">{t('waitingHost')}</p>);
      break;
    case 'confirmed':
      if (r.confirmedVia === 'admin_external' && at) lines.push(<p>{t('confirmedByAdmin', { time: at })}</p>);
      else if (at) lines.push(<p>{t('confirmedBy', { name: by, time: at })}</p>);
      break;
    case 'rejected':
      if (at) lines.push(<p>{t('rejectedBy', { name: by, time: at })}</p>);
      if (r.rejectReason) lines.push(<p className="break-words whitespace-pre-line">{t('rejectReason', { reason: r.rejectReason })}</p>);
      break;
    case 'cancelled':
      lines.push(<p>{t('cancelled')}</p>);
      break;
    default:
      return null;
  }
  if (lines.length === 0) return null;

  return (
    <div className="space-y-1 rounded-input bg-surface-muted px-3 py-2.5">
      {lines.map((line, i) => (
        <div key={i}>{line}</div>
      ))}
    </div>
  );
}
