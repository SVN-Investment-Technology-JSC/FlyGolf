'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { FormMessage } from '@/components/ui/form-message';
import { Segmented } from '@/components/ui/segmented';
import { TAG_TONES } from '@/components/ui/status-tag';
import { Textarea } from '@/components/ui/textarea';
import { apiFetch } from '@/lib/api/client';
import type { CourseOperatingStatus } from '@/lib/api/types';

import { useApiError, type ApiFailure } from './use-api-error';
import { STATUS_NOTE_MAX, noteRequired, validateStatus, type StatusErrors } from './validation';

const STATUSES: CourseOperatingStatus[] = ['active', 'limited', 'closed'];
const SHOWN_FIELDS = ['operatingStatus', 'statusNote'] as const;

/** Change the course operating status and note (FR-13). The page shows the saved value with "Updated at" (BR-09). */
export function StatusForm({
  courseId,
  status: initialStatus,
  note: initialNote,
}: {
  courseId: string;
  status: CourseOperatingStatus;
  note: string | null;
}) {
  const router = useRouter();
  const t = useTranslations('portal.status.form');
  const tStatus = useTranslations('portal.courseStatus');
  const tForm = useTranslations('portal.form');
  const { onFailure, translate } = useApiError(SHOWN_FIELDS);

  const [status, setStatus] = useState(initialStatus);
  const [note, setNote] = useState(initialNote ?? '');
  const [errors, setErrors] = useState<StatusErrors>({});
  const [failure, setFailure] = useState<ApiFailure | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  // State updates are async: the ref stops a second submit fired before React re-renders the disabled button.
  const inFlight = useRef(false);

  const api = translate(failure);
  const noteError =
    errors.statusNote === 'tooLong'
      ? tForm('tooLong', { max: STATUS_NOTE_MAX })
      : errors.statusNote === 'required'
        ? t('noteRequired')
        : (api.fields.statusNote ?? null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (inFlight.current) return;
    setSaved(false);
    setFailure(null);
    const { errors: next, body } = validateStatus(status, note);
    setErrors(next);
    if (!body) return;

    inFlight.current = true;
    setBusy(true);
    const r = await apiFetch(`/partner/courses/${courseId}/status`, { method: 'PATCH', body });
    inFlight.current = false;
    setBusy(false);
    if (r.ok) {
      setSaved(true);
      router.refresh();
      return;
    }
    const f = { status: r.status, body: r.error };
    setFailure(f);
    onFailure(f);
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Segmented
        name="operatingStatus"
        legend={t('legend')}
        value={status}
        disabled={busy}
        onChange={(v) => {
          setStatus(v);
          setSaved(false);
          if (errors.statusNote === 'required') setErrors({});
        }}
        options={STATUSES.map((s) => ({ value: s, label: tStatus(s), tone: TAG_TONES.course[s] }))}
      />
      {api.fields.operatingStatus ? <p className="text-sm font-medium text-danger">{api.fields.operatingStatus}</p> : null}

      <Field
        label={t('note')}
        optional={noteRequired(status) ? tForm('required') : tForm('optional')}
        hint={
          <span className="flex justify-between gap-3">
            <span>{t('noteHint')}</span>
            <span className="shrink-0 tabular-nums" aria-live="polite">
              {tForm('charCount', { count: note.trim().length, max: STATUS_NOTE_MAX })}
            </span>
          </span>
        }
        error={noteError}
      >
        {(control) => (
          <Textarea
            {...control}
            name="statusNote"
            value={note}
            disabled={busy}
            placeholder={t('notePlaceholder')}
            onChange={(e) => {
              setNote(e.target.value);
              setSaved(false);
            }}
          />
        )}
      </Field>

      {api.form ? <FormMessage kind="error">{api.form}</FormMessage> : null}
      {saved ? <FormMessage kind="success">{t('saved')}</FormMessage> : null}

      <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={busy} aria-busy={busy}>
        {busy ? tForm('saving') : t('save')}
      </Button>
    </form>
  );
}
