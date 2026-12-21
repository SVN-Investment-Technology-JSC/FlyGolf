'use client';

import { cn } from 'cn';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { FormMessage } from '@/components/ui/form-message';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { apiFetch } from '@/lib/api/client';
import type { PartnerClaimDetail } from '@/lib/api/types';
import type { ErrorTranslator } from '@/lib/api-error';
import { splitApiError } from '@/lib/form-errors';

import {
  MESSAGE_MAX,
  POSITION_MAX,
  claimSubmitError,
  toClaimBody,
  validateClaim,
  type ClaimFieldError,
} from './claim-logic';
import { CourseSearch, type CourseOption } from './course-search';

const FIELDS = ['courseId', 'positionAtCourse', 'message'] as const;
type FieldName = (typeof FIELDS)[number];

/**
 * Claim form in a sheet from the bottom of the screen (T15.S1). `variant="primary"` is the main button, fixed at
 * the bottom on phones; `variant="again"` sends a rejected claim again with its course already chosen.
 */
export function ClaimForm({ variant = 'primary', initialCourse }: { variant?: 'primary' | 'again'; initialCourse?: CourseOption }) {
  const t = useTranslations('portal.claim.form');
  const tf = useTranslations('portal.form');
  const te = useTranslations('errors') as unknown as ErrorTranslator;
  const locale = useLocale();
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [course, setCourse] = useState<CourseOption | null>(initialCourse ?? null);
  const [position, setPosition] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const [success, setSuccess] = useState(false);
  // Local errors are keys, translated at render so they follow a language change; API errors are already text.
  const [local, setLocal] = useState<Partial<Record<FieldName, ClaimFieldError>>>({});
  const [apiFields, setApiFields] = useState<Partial<Record<FieldName, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const max: Record<FieldName, number> = { courseId: 0, positionAtCourse: POSITION_MAX, message: MESSAGE_MAX };
  const fieldError = (name: FieldName): string | null => {
    const key = local[name];
    if (key === 'tooLong') return tf('tooLong', { max: max[name] });
    if (key) return t(`errors.${key}`);
    return apiFields[name] ?? null;
  };

  function reset() {
    setCourse(initialCourse ?? null);
    setPosition('');
    setMessage('');
    setLocal({});
    setApiFields({});
    setFormError(null);
  }

  function onOpenChange(next: boolean) {
    // Closing while sending would hide the result; the request finishes first.
    if (busy) return;
    if (next) {
      reset();
      setSuccess(false);
    }
    setOpen(next);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    // State updates are async: a ref blocks a second submit in the same tick (double tap).
    if (inFlight.current) return;
    const input = { courseId: course?.id ?? null, positionAtCourse: position, message };
    const errors = validateClaim(input);
    setLocal(errors);
    setApiFields({});
    setFormError(null);
    if (Object.keys(errors).length > 0) return;

    inFlight.current = true;
    setBusy(true);
    const res = await apiFetch<PartnerClaimDetail>('/partner-claims', { method: 'POST', body: toClaimBody(input) });
    inFlight.current = false;
    setBusy(false);
    if (res.ok) {
      setOpen(false);
      setSuccess(true);
      router.refresh();
      return;
    }
    const specific = claimSubmitError(res.status, res.error?.code);
    if (specific) {
      setFormError(t(`errors.${specific}`));
      return;
    }
    const split = splitApiError(te, locale, res.status, res.error, FIELDS);
    setApiFields(split.fields);
    setFormError(split.form);
  }

  const isPrimary = variant === 'primary';

  return (
    <div className="space-y-3">
      {success ? <FormMessage kind="success">{t('success')}</FormMessage> : null}
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetTrigger asChild>
          <Button size={isPrimary ? 'lg' : 'default'} variant={isPrimary ? 'default' : 'outline'} className={cn(isPrimary && 'w-full md:w-auto')}>
            {isPrimary ? t('open') : t('again')}
          </Button>
        </SheetTrigger>
        <SheetContent
          side="bottom"
          className="max-h-[92dvh] gap-0 rounded-t-card md:mx-auto md:max-w-xl"
          onInteractOutside={(e) => {
            if (busy) e.preventDefault();
          }}
        >
          <SheetHeader className="pr-14">
            <SheetTitle className="text-lg font-bold">{t('title')}</SheetTitle>
            <SheetDescription>{t('description')}</SheetDescription>
          </SheetHeader>
          <form noValidate onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pb-4">
              <CourseSearch
                selected={course}
                onSelect={(c) => {
                  setCourse(c);
                  setLocal((l) => ({ ...l, courseId: undefined }));
                  setApiFields((f) => ({ ...f, courseId: undefined }));
                }}
                error={fieldError('courseId')}
                disabled={busy}
              />

              <Field
                label={t('position')}
                hint={
                  <span className="flex justify-between gap-3">
                    <span>{t('positionHint')}</span>
                    <span className="shrink-0 tabular-nums">{tf('charCount', { count: position.length, max: POSITION_MAX })}</span>
                  </span>
                }
                error={fieldError('positionAtCourse')}
              >
                {(control) => (
                  <Input
                    {...control}
                    required
                    autoComplete="organization-title"
                    maxLength={POSITION_MAX + 20}
                    value={position}
                    disabled={busy}
                    onChange={(e) => setPosition(e.target.value)}
                  />
                )}
              </Field>

              <Field
                label={t('message')}
                optional={tf('optional')}
                hint={<span className="block text-right tabular-nums">{tf('charCount', { count: message.length, max: MESSAGE_MAX })}</span>}
                error={fieldError('message')}
              >
                {(control) => (
                  <Textarea
                    {...control}
                    rows={3}
                    maxLength={MESSAGE_MAX + 50}
                    placeholder={t('messagePlaceholder')}
                    value={message}
                    disabled={busy}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                )}
              </Field>

              {formError ? <FormMessage kind="error">{formError}</FormMessage> : null}
            </div>

            <div className="flex flex-col-reverse gap-2 border-t border-line p-4 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" size="lg" disabled={busy} onClick={() => onOpenChange(false)}>
                {tf('cancel')}
              </Button>
              <Button type="submit" size="lg" disabled={busy} aria-busy={busy}>
                {busy ? t('sending') : t('submit')}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}
