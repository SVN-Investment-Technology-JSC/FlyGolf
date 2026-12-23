'use client';

import { CalendarClock } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { FormMessage } from '@/components/ui/form-message';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useViewerTimeZone } from '@/i18n/use-time-zone';
import { formatTimeZone, toDateTimeInput } from '@/lib/format';

import { PARTNER_NOTE_MAX, PROPOSE_FIELDS, validatePropose, type ErrorKind, type ProposeField } from './request-logic';
import { RequestSheet } from './request-sheet';
import { useRequestAction } from './use-request-action';

const TIME_ERRORS: Record<ErrorKind, string> = {
  required: 'timeRequired',
  invalid: 'timeInvalid',
  sameTime: 'sameTime',
  past: 'past',
  tooLong: 'timeInvalid',
};

/** "Propose time" button and its sheet: a new tee time in the viewer's time zone, plus an optional note for the Host. */
export function ProposeTime({
  requestId,
  requestedTeeTime,
  summary,
  locked,
  onSettled,
}: {
  requestId: string;
  requestedTeeTime: string;
  summary: string;
  locked: boolean;
  onSettled: () => void;
}) {
  const t = useTranslations('portal.requests.act');
  const tForm = useTranslations('portal.form');
  const timeZone = useViewerTimeZone();
  const { busy, run, clear, api } = useRequestAction(requestId, 'propose-time', { shownFields: PROPOSE_FIELDS, onSettled });

  const [open, setOpen] = useState(false);
  const [time, setTime] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Partial<Record<ProposeField, ErrorKind>>>({});

  function openSheet() {
    // Start from the requested time: the partner usually moves it by a few minutes.
    setTime(toDateTimeInput(requestedTeeTime, timeZone));
    setNote('');
    setErrors({});
    clear();
    setOpen(true);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const { errors: next, body } = validatePropose({ proposedTeeTime: time, partnerNote: note }, requestedTeeTime, Date.now(), timeZone);
    setErrors(next);
    if (!body) return;
    if (await run(body, t('success.proposed'))) setOpen(false);
  }

  const timeError = errors.proposedTeeTime
    ? t(`errors.${TIME_ERRORS[errors.proposedTeeTime]}` as 'errors.timeRequired')
    : (api.fields.proposedTeeTime ?? null);
  const noteError = errors.partnerNote ? tForm('tooLong', { max: PARTNER_NOTE_MAX }) : (api.fields.partnerNote ?? null);

  return (
    <>
      <Button type="button" size="lg" variant="outline" onClick={openSheet} disabled={locked} aria-label={t('proposeLabel', { summary })}>
        <CalendarClock aria-hidden />
        {t('propose')}
      </Button>

      <RequestSheet
        open={open}
        onOpenChange={setOpen}
        busy={busy}
        title={t('proposeSheet.title')}
        description={t('proposeSheet.description')}
        summary={t('proposeSheet.request', { summary })}
        onSubmit={submit}
        submitLabel={t('proposeSheet.submit')}
        busyLabel={t('sending')}
        backLabel={t('back')}
      >
        <Field label={t('proposeSheet.time')} hint={t('proposeSheet.timeHint', { zone: formatTimeZone(timeZone) })} error={timeError}>
          {(control) => (
            <Input
              {...control}
              type="datetime-local"
              name="proposedTeeTime"
              value={time}
              onChange={(e) => {
                setTime(e.target.value);
                if (errors.proposedTeeTime) setErrors((prev) => ({ ...prev, proposedTeeTime: undefined }));
              }}
              disabled={busy}
            />
          )}
        </Field>

        <Field
          label={t('proposeSheet.note')}
          optional={tForm('optional')}
          hint={tForm('charCount', { count: note.trim().length, max: PARTNER_NOTE_MAX })}
          error={noteError}
        >
          {(control) => (
            <Textarea
              {...control}
              name="partnerNote"
              rows={3}
              value={note}
              placeholder={t('proposeSheet.notePlaceholder')}
              onChange={(e) => {
                setNote(e.target.value);
                if (errors.partnerNote) setErrors((prev) => ({ ...prev, partnerNote: undefined }));
              }}
              disabled={busy}
            />
          )}
        </Field>

        {api.form ? <FormMessage kind="error">{api.form}</FormMessage> : null}
      </RequestSheet>
    </>
  );
}
