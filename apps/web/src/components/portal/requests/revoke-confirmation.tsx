'use client';

import { Undo2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { FormMessage } from '@/components/ui/form-message';
import { Textarea } from '@/components/ui/textarea';

import { REASON_MAX, validateRevoke, type ErrorKind } from './request-logic';
import { RequestSheet } from './request-sheet';
import { useRequestAction } from './use-request-action';

const FIELDS: readonly string[] = ['reason'];

/** "Revoke confirmation" on a confirmed request: the Flight goes back to ready or recruiting (BR-06, FR-42). */
export function RevokeConfirmation({ requestId, summary }: { requestId: string; summary: string }) {
  const t = useTranslations('portal.requests.act');
  const tForm = useTranslations('portal.form');
  const [locked, setLocked] = useState(false);
  const { busy, run, clear, api } = useRequestAction(requestId, 'revoke', {
    shownFields: FIELDS,
    onSettled: () => setLocked(true),
  });

  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<ErrorKind | null>(null);

  function openSheet() {
    setReason('');
    setError(null);
    clear();
    setOpen(true);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const { errors, body } = validateRevoke(reason);
    setError(errors.reason ?? null);
    if (!body) return;
    if (await run(body, t('success.revoked', { summary }))) setOpen(false);
  }

  const reasonError =
    error === 'tooLong' ? tForm('tooLong', { max: REASON_MAX }) : error ? t('errors.reasonRequired') : (api.fields.reason ?? null);

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="w-full text-danger hover:text-danger sm:w-auto"
        onClick={openSheet}
        disabled={locked}
        aria-label={t('revokeLabel', { summary })}
      >
        <Undo2 aria-hidden />
        {t('revoke')}
      </Button>

      <RequestSheet
        open={open}
        onOpenChange={setOpen}
        busy={busy}
        title={t('revokeSheet.title')}
        description={t('revokeSheet.warning')}
        summary={summary}
        onSubmit={submit}
        submitLabel={t('revokeSheet.submit')}
        busyLabel={t('sending')}
        backLabel={t('back')}
        destructive
        warning
      >
        <Field
          label={t('revokeSheet.reason')}
          optional={tForm('required')}
          hint={tForm('charCount', { count: reason.trim().length, max: REASON_MAX })}
          error={reasonError}
        >
          {(control) => (
            <Textarea
              {...control}
              name="reason"
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error) setError(null);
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
