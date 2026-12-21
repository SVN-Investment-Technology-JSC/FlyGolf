'use client';

import { Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useViewerTimeZone } from '@/i18n/use-time-zone';
import { useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { FormMessage } from '@/components/ui/form-message';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { apiFetch } from '@/lib/api/client';
import { formatTimeZone } from '@/lib/format';

import { useApiError, type ApiFailure } from './use-api-error';
import {
  NOTICE_FIELDS,
  NOTICE_MESSAGE_MAX,
  NOTICE_TITLE_MAX,
  validateNotice,
  type FieldErrorKind,
  type NoticeErrors,
  type NoticeField,
  type NoticeValues,
} from './validation';

const EMPTY: NoticeValues = { title: '', message: '', startsAt: '', endsAt: '' };

/** "Add maintenance notice" button and its bottom sheet form (FR-31). Times are entered in the viewer's time zone. */
export function AddNotice({ courseId }: { courseId: string }) {
  const router = useRouter();
  const t = useTranslations('portal.status.add');
  const tForm = useTranslations('portal.form');
  const timeZone = useViewerTimeZone();
  const { onFailure, translate } = useApiError(NOTICE_FIELDS);

  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<NoticeValues>(EMPTY);
  const [errors, setErrors] = useState<NoticeErrors>({});
  const [failure, setFailure] = useState<ApiFailure | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  const api = translate(failure);
  const maxOf: Partial<Record<NoticeField, number>> = { title: NOTICE_TITLE_MAX, message: NOTICE_MESSAGE_MAX };
  const kindText = (field: NoticeField, kind: FieldErrorKind) =>
    kind === 'tooLong' ? tForm('tooLong', { max: maxOf[field] ?? 0 }) : t(`errors.${kind}`);
  const errorOf = (field: NoticeField) => {
    const kind = errors[field];
    return kind ? kindText(field, kind) : (api.fields[field] ?? null);
  };

  const set = (field: NoticeField) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    if (errors[field])
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (inFlight.current) return;
    setFailure(null);
    const { errors: next, body } = validateNotice(values, timeZone);
    setErrors(next);
    if (!body) return;

    inFlight.current = true;
    setBusy(true);
    const r = await apiFetch(`/partner/courses/${courseId}/notices`, { method: 'POST', body });
    inFlight.current = false;
    setBusy(false);
    if (r.ok) {
      setValues(EMPTY);
      setOpen(false);
      setSaved(true);
      router.refresh();
      return;
    }
    const f = { status: r.status, body: r.error };
    setFailure(f);
    onFailure(f);
  }

  function openSheet() {
    setSaved(false);
    setErrors({});
    setFailure(null);
    setOpen(true);
  }

  const count = (field: 'title' | 'message') =>
    tForm('charCount', { count: values[field].trim().length, max: maxOf[field] ?? 0 });

  return (
    <div className="space-y-3">
      {saved ? <FormMessage kind="success">{t('saved')}</FormMessage> : null}
      <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={openSheet}>
        <Plus aria-hidden />
        {t('open')}
      </Button>

      <Sheet open={open} onOpenChange={(o) => !busy && setOpen(o)}>
        <SheetContent
          side="bottom"
          className="mx-auto max-h-[92dvh] w-full max-w-xl gap-0 overflow-y-auto rounded-t-card"
        >
          <SheetHeader className="pr-14">
            <SheetTitle className="text-lg font-bold">{t('heading')}</SheetTitle>
            <SheetDescription>{t('description')}</SheetDescription>
          </SheetHeader>

          <form onSubmit={submit} noValidate className="space-y-4 px-4 pb-6">
            <Field label={t('title')} hint={count('title')} error={errorOf('title')}>
              {(control) => (
                <Input
                  {...control}
                  name="title"
                  value={values.title}
                  onChange={set('title')}
                  disabled={busy}
                  placeholder={t('titlePlaceholder')}
                  autoComplete="off"
                />
              )}
            </Field>

            <Field label={t('message')} hint={count('message')} error={errorOf('message')}>
              {(control) => (
                <Textarea
                  {...control}
                  name="message"
                  rows={4}
                  value={values.message}
                  onChange={set('message')}
                  disabled={busy}
                  placeholder={t('messagePlaceholder')}
                />
              )}
            </Field>

            <Field label={t('startsAt')} hint={t('timeHint', { zone: formatTimeZone(timeZone) })} error={errorOf('startsAt')}>
              {(control) => (
                <Input
                  {...control}
                  type="datetime-local"
                  name="startsAt"
                  value={values.startsAt}
                  onChange={set('startsAt')}
                  disabled={busy}
                />
              )}
            </Field>

            <Field label={t('endsAt')} optional={tForm('optional')} hint={t('endsAtHint')} error={errorOf('endsAt')}>
              {(control) => (
                <Input
                  {...control}
                  type="datetime-local"
                  name="endsAt"
                  min={values.startsAt || undefined}
                  value={values.endsAt}
                  onChange={set('endsAt')}
                  disabled={busy}
                />
              )}
            </Field>

            {api.form ? <FormMessage kind="error">{api.form}</FormMessage> : null}

            <Button type="submit" size="lg" className="w-full" disabled={busy} aria-busy={busy}>
              {busy ? tForm('saving') : t('submit')}
            </Button>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
