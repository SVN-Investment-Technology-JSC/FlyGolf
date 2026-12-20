import { getTimeZone, getTranslations } from 'next-intl/server';

import { StatusTag, TAG_TONES } from '@/components/ui/status-tag';
import type { PartnerClaim } from '@/lib/api/types';
import { formatDateTime } from '@/lib/format';

import { canClaimAgain } from './claim-logic';
import { ClaimForm } from './claim-form';

/** My claims, newest first, each with a status tag that always has text (AGENTS). */
export async function ClaimList({ claims }: { claims: PartnerClaim[] }) {
  const t = await getTranslations('portal.claim.list');
  const tStatus = await getTranslations('portal.claimStatus');
  const timeZone = await getTimeZone();

  return (
    <section aria-labelledby="claim-list-title" className="space-y-3">
      <h2 id="claim-list-title" className="text-lg font-bold">
        {t('title')}
      </h2>
      <ul className="space-y-3">
        {claims.map((c) => {
          const reason = c.rejectReason?.trim();
          return (
            <li key={c.id} className="space-y-3 rounded-card border border-line bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-base font-semibold break-words">{c.course.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {c.course.area.name}, {c.course.area.city}
                  </p>
                </div>
                <StatusTag tone={TAG_TONES.claim[c.status]}>{tStatus(c.status)}</StatusTag>
              </div>
              <dl className="space-y-1 text-sm">
                <div>
                  <dt className="inline text-muted-foreground">{t('position')} </dt>
                  <dd className="inline break-words">{c.positionAtCourse}</dd>
                </div>
                <div>
                  <dt className="inline text-muted-foreground">{t('sentAt')} </dt>
                  <dd className="inline tabular-nums">{formatDateTime(c.createdAt, timeZone)}</dd>
                </div>
                {c.decidedAt ? (
                  <div>
                    <dt className="inline text-muted-foreground">{t('decidedAt')} </dt>
                    <dd className="inline tabular-nums">{formatDateTime(c.decidedAt, timeZone)}</dd>
                  </div>
                ) : null}
              </dl>
              {c.status === 'rejected' ? (
                <div className="space-y-3">
                  <p className="rounded-input bg-surface-muted px-3 py-2.5 text-sm break-words">
                    {reason ? (
                      <>
                        <span className="font-semibold">{t('rejectReason')} </span>
                        {reason}
                      </>
                    ) : (
                      t('rejectNoReason')
                    )}
                  </p>
                  {canClaimAgain(claims, c) ? (
                    <ClaimForm
                      variant="again"
                      initialCourse={{ id: c.course.id, name: c.course.name, place: `${c.course.area.name}, ${c.course.area.city}` }}
                    />
                  ) : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
