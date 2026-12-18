'use client';

import { Pencil } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

import { useApiError, type ApiFailure } from '@/components/portal/status/use-api-error';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { FormMessage } from '@/components/ui/form-message';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { apiFetch } from '@/lib/api/client';

import { CONTACT_EMAIL_MAX, toLocalPhone, validateContact, type ContactErrors, type ContactField } from './contact-form';

const SHOWN_FIELDS: readonly ContactField[] = ['contactPhone', 'contactEmail'];

/** "Edit" button of the contact card and its bottom sheet (`PATCH /partner/courses/{courseId}`, FR-31). */
export function EditContact({ courseId, phone }: { courseId: string; phone: string | null }) {
  const router = useRouter();
  const t = useTranslations('portal.course.edit');
  const tForm = useTranslations('portal.form');
  const { onFailure, translate } = useApiError(SHOWN_FIELDS);

  const [open, setOpen] = useState(false);
  const [values, setValues] = useState({ contactPhone: '', contactEmail: '' });
  const [errors, setErrors] = useState<ContactErrors>({});
  const [failure, setFailure] = useState<ApiFailure | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  // State updates are async: the ref stops a second submit fired before React re-renders the disabled button.
  const inFlight = useRef(false);

  const api = translate(failure);
  const errorOf = (field: ContactField) => {
    const kind = errors[field];
    if (kind === 'tooLong') return tForm('tooLong', { max: CONTACT_EMAIL_MAX });
    return kind ? t(`errors.${kind}`) : (api.fields[field] ?? null);
  };

  const set = (field: ContactField) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    if (errors[field])
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
  };

  function openSheet() {
    setValues({ contactPhone: toLocalPhone(phone), contactEmail: '' });
    setErrors({});
    setFailure(null);
    setSaved(false);
    setOpen(true);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (inFlight.current) return;
    setFailure(null);
    const { errors: next, body } = validateContact(values);
    setErrors(next);
    if (!body) return;

    inFlight.current = true;
    setBusy(true);
    const r = await apiFetch(`/partner/courses/${courseId}`, { method: 'PATCH', body });
    inFlight.current = false;
    setBusy(false);
    if (r.ok) {
      setOpen(false);
      setSaved(true);
      router.refresh();
      return;
    }
    const f = { status: r.status, body: r.error };
    setFailure(f);
    onFailure(f);
  }

  return (
    <>
      <Button type="button" variant="outline" onClick={openSheet} aria-label={t('openContact')}>
        <Pencil aria-hidden />
        {t('open')}
      </Button>
      {saved ? <FormMessage kind="success">{t('savedContact')}</FormMessage> : null}

      <Sheet open={open} onOpenChange={(o) => !busy && setOpen(o)}>
        <SheetContent side="bottom" className="mx-auto max-h-[92dvh] w-full max-w-xl gap-0 overflow-y-auto rounded-t-card">
          <SheetHeader className="pr-14">
            <SheetTitle className="text-lg font-bold">{t('contactTitle')}</SheetTitle>
            <SheetDescription>{t('contactDescription')}</SheetDescription>
          </SheetHeader>

          <form onSubmit={submit} noValidate className="space-y-4 px-4 pb-6">
            <Field label={t('phone')} hint={t('phoneHint')} error={errorOf('contactPhone')}>
              {(control) => (
                <Input
                  {...control}
                  type="tel"
                  inputMode="tel"
                  name="contactPhone"
                  autoComplete="tel"
                  value={values.contactPhone}
                  onChange={set('contactPhone')}
                  disabled={busy}
                />
              )}
            </Field>

            <Field label={t('email')} optional={tForm('optional')} hint={t('emailHint')} error={errorOf('contactEmail')}>
              {(control) => (
                <Input
                  {...control}
                  type="email"
                  inputMode="email"
                  name="contactEmail"
                  autoComplete="email"
                  value={values.contactEmail}
                  onChange={set('contactEmail')}
                  disabled={busy}
                />
              )}
            </Field>

            {api.form ? <FormMessage kind="error">{api.form}</FormMessage> : null}

            <Button type="submit" size="lg" className="w-full" disabled={busy} aria-busy={busy}>
              {busy ? tForm('saving') : t('save')}
            </Button>
          </form>
        </SheetContent>
      </Sheet>
    </>
  );
}
