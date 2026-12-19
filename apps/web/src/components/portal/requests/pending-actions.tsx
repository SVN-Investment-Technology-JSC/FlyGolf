'use client';

import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { FormMessage } from '@/components/ui/form-message';

import { ProposeTime } from './propose-time';
import { RejectRequest } from './reject-request';
import { useRequestAction } from './use-request-action';

const NO_FIELDS: readonly string[] = [];

/**
 * Actions on a pending request (FR-40): confirm at once (no extra step, guarded against double taps), propose
 * another time, or decline. Once one of them succeeds, all three stay disabled until the card leaves the tab.
 */
export function PendingActions({
  requestId,
  requestedTeeTime,
  summary,
}: {
  requestId: string;
  requestedTeeTime: string;
  summary: string;
}) {
  const t = useTranslations('portal.requests.act');
  const [locked, setLocked] = useState(false);
  const settle = () => setLocked(true);
  const { busy, run, api } = useRequestAction(requestId, 'confirm', { shownFields: NO_FIELDS, onSettled: settle });

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-end">
        <Button
          type="button"
          size="lg"
          className="col-span-2 sm:order-last"
          onClick={() => run(undefined, t('success.confirmed', { summary }))}
          disabled={busy || locked}
          aria-busy={busy}
          aria-label={busy ? undefined : t('confirmLabel', { summary })}
        >
          <Check aria-hidden />
          {busy ? t('confirming') : t('confirm')}
        </Button>
        <ProposeTime
          requestId={requestId}
          requestedTeeTime={requestedTeeTime}
          summary={summary}
          locked={busy || locked}
          onSettled={settle}
        />
        <RejectRequest requestId={requestId} summary={summary} locked={busy || locked} onSettled={settle} />
      </div>
      {api.form ? <FormMessage kind="error">{api.form}</FormMessage> : null}
    </div>
  );
}
