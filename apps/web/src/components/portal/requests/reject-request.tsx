'use client';

import { cn } from 'cn';
import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { FormMessage } from '@/components/ui/form-message';
import { Textarea } from '@/components/ui/textarea';

import { REJECT_PRESETS, rejectExtraMax, validateReject, type ErrorKind, type RejectPreset } from './request-logic';
import { RequestSheet } from './request-sheet';
import { useRequestAction } from './use-request-action';

const FIELDS: readonly string[] = ['reason'];

/** "Decline" button and its sheet: a required reason from quick choices, plus optional extra text (FR-40). */
export function RejectRequest({
  requestId,
  summary,
  locked,
  onSettled,
}: {
  requestId: string;
  summary: string;
  locked: boolean;
  onSettled: () => void;
}) {
  const t = useTranslations('portal.requests.act');
  const tForm = useTranslations('portal.form');
  const { busy, run, clear, api } = useRequestAction(requestId, 'reject', { shownFields: FIELDS, onSettled });
  const legendId = useId();
  const presetErrorId = useId();

  const [open, setOpen] = useState(false);
  const [preset, setPreset] = useState<RejectPreset | null>(null);
  const [extra, setExtra] = useState('');
  const [errors, setErrors] = useState<Partial<Record<'preset' | 'extra', ErrorKind>>>({});

  const presetLabel = (p: RejectPreset | null) => (p ? t(`rejectSheet.presets.${p}`) : '');
  const extraMax = rejectExtraMax(preset, presetLabel(preset));

  function openSheet() {
    setPreset(null);
    setExtra('');
    setErrors({});
    clear();
    setOpen(true);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const { errors: next, body } = validateReject(preset, presetLabel(preset), extra);
    setErrors(next);
    if (!body) return;
    if (await run(body, t('success.rejected', { summary }))) setOpen(false);
  }

  const extraError =
    errors.extra === 'tooLong'
      ? tForm('tooLong', { max: extraMax })
      : errors.extra === 'required'
        ? t('errors.extraRequired')
        : (api.fields.reason ?? null);

  return (
    <>
      <Button
        type="button"
        size="lg"
        variant="outline"
        className="text-danger hover:text-danger"
        onClick={openSheet}
        disabled={locked}
        aria-label={t('rejectLabel', { summary })}
      >
        <X aria-hidden />
        {t('reject')}
      </Button>

      <RequestSheet
        open={open}
        onOpenChange={setOpen}
        busy={busy}
        title={t('rejectSheet.title')}
        description={t('rejectSheet.description')}
        summary={summary}
        onSubmit={submit}
        submitLabel={t('rejectSheet.submit')}
        busyLabel={t('sending')}
        backLabel={t('back')}
        destructive
      >
        <fieldset
          className="space-y-2"
          disabled={busy}
          aria-labelledby={legendId}
          aria-describedby={errors.preset ? presetErrorId : undefined}
        >
          <legend id={legendId} className="text-sm font-semibold">
            {t('rejectSheet.legend')}
          </legend>
          <div className="flex flex-wrap gap-2">
            {REJECT_PRESETS.map((p) => {
              const selected = preset === p;
              return (
                <label
                  key={p}
                  className={cn(
                    'inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-base transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring',
                    selected
                      ? 'border-primary bg-primary-soft font-semibold text-primary'
                      : 'border-line bg-card text-foreground hover:bg-muted',
                  )}
                >
                  <input
                    type="radio"
                    name={`reject-${requestId}`}
                    value={p}
                    checked={selected}
                    onChange={() => {
                      setPreset(p);
                      setErrors({});
                    }}
                    className="sr-only"
                  />
                  {presetLabel(p)}
                </label>
              );
            })}
          </div>
          {errors.preset ? (
            <p id={presetErrorId} className="text-sm font-medium text-danger">
              {t('errors.presetRequired')}
            </p>
          ) : null}
        </fieldset>

        <Field
          label={t('rejectSheet.extra')}
          optional={preset === 'other' ? t('rejectSheet.extraRequired') : tForm('optional')}
          hint={tForm('charCount', { count: extra.trim().length, max: extraMax })}
          error={extraError}
        >
          {(control) => (
            <Textarea
              {...control}
              name="extra"
              rows={3}
              value={extra}
              onChange={(e) => {
                setExtra(e.target.value);
                if (errors.extra) setErrors({});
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
