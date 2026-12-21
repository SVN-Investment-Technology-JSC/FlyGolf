'use client';

import { Info } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useRef, useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { FormMessage } from '@/components/ui/form-message';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { apiFetch } from '@/lib/api/client';
import type { AudienceConfig, AudienceConfigInput } from '@/lib/api/types';
import type { ApiErrorBody, ErrorTranslator } from '@/lib/api-error';
import { groupDigits } from '@/lib/format';
import { splitApiError } from '@/lib/form-errors';

import {
  AUDIENCE_FIELDS,
  TEXT_MAX,
  toFormValues,
  validateAudienceForm,
  type AudienceField,
  type AudienceFormErrors,
  type AudienceFormValues,
  type MvpAudience,
} from './audience-form';

// Keep the raw result and translate at render, so messages follow a language change.
type Outcome =
  | { kind: 'saved' }
  | { kind: 'forbidden' }
  | { kind: 'api'; status: number; body: ApiErrorBody | null };

/**
 * Settings of one audience for the selected course (BRD FR-12, FR-32): player range, reference price,
 * eligibility and cancellation text. Saves with `PUT /partner/courses/{courseId}/audience-configs/{audience}`.
 */
export function AudienceConfigForm({
  courseId,
  audience,
  config,
}: {
  courseId: string;
  audience: MvpAudience;
  config: AudienceConfig | null;
}) {
  const router = useRouter();
  const t = useTranslations('portal.pricing');
  const tf = useTranslations('portal.form');
  const te = useTranslations('errors') as unknown as ErrorTranslator;
  const locale = useLocale();

  const [values, setValues] = useState<AudienceFormValues>(() => toFormValues(config));
  const [clientErrors, setClientErrors] = useState<AudienceFormErrors>({});
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [saving, setSaving] = useState(false);
  // State updates are async, so a ref blocks a second click in the same tick (double submit).
  const inFlight = useRef(false);

  const api =
    outcome?.kind === 'api'
      ? splitApiError(te, locale, outcome.status, outcome.body, AUDIENCE_FIELDS)
      : { fields: {} as Record<string, string>, form: null };

  const fieldError = (field: AudienceField): string | null => {
    const code = clientErrors[field];
    if (code === 'tooLong') return tf('tooLong', { max: TEXT_MAX });
    if (code) return t(`errors.${code}`);
    return api.fields[field] ?? null;
  };

  const set = (field: AudienceField, value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    setClientErrors((e) => ({ ...e, [field]: undefined }));
    if (outcome?.kind === 'saved') setOutcome(null);
  };

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const result = validateAudienceForm(values);
    if (!result.ok) {
      setClientErrors(result.errors);
      setOutcome(null);
      return;
    }
    setClientErrors({});
    setOutcome(null);
    inFlight.current = true;
    setSaving(true);
    const res = await apiFetch<AudienceConfig>(
      `/partner/courses/${encodeURIComponent(courseId)}/audience-configs/${audience}`,
      { method: 'PUT', body: result.input satisfies AudienceConfigInput },
    );
    inFlight.current = false;
    setSaving(false);
    if (res.ok) {
      setValues(toFormValues(res.data));
      setOutcome({ kind: 'saved' });
      router.refresh();
      return;
    }
    if (res.status === 403) {
      // The permission was revoked meanwhile: refresh so the shell and course list catch up.
      setOutcome({ kind: 'forbidden' });
      router.refresh();
      return;
    }
    setOutcome({ kind: 'api', status: res.status, body: res.error });
  }

  const id = `pricing-${audience}`;
  const formMessage =
    outcome?.kind === 'saved' ? (
      <FormMessage kind="success">{t('saved')}</FormMessage>
    ) : outcome?.kind === 'forbidden' ? (
      <FormMessage kind="error">{t('forbidden')}</FormMessage>
    ) : api.form ? (
      <FormMessage kind="error">{api.form}</FormMessage>
    ) : null;

  return (
    <form noValidate onSubmit={onSubmit} aria-labelledby={`${id}-title`} className="space-y-5">
      <fieldset disabled={saving} className="space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('minPlayers')} error={fieldError('minPlayers')}>
            {(control) => (
              <Input
                {...control}
                name="minPlayers"
                inputMode="numeric"
                autoComplete="off"
                value={values.minPlayers}
                onChange={(e) => set('minPlayers', e.target.value)}
              />
            )}
          </Field>
          <Field label={t('maxPlayers')} error={fieldError('maxPlayers')}>
            {(control) => (
              <Input
                {...control}
                name="maxPlayers"
                inputMode="numeric"
                autoComplete="off"
                value={values.maxPlayers}
                onChange={(e) => set('maxPlayers', e.target.value)}
              />
            )}
          </Field>
        </div>

        <div className="space-y-2">
          <Field
            label={t('price')}
            optional={tf('optional')}
            error={fieldError('referencePricePerPersonVnd')}
          >
            {(control) => (
              <div className="relative">
                <Input
                  {...control}
                  name="referencePricePerPersonVnd"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder={t('pricePlaceholder')}
                  className="pr-16"
                  value={values.referencePricePerPersonVnd}
                  onChange={(e) => set('referencePricePerPersonVnd', groupDigits(e.target.value))}
                />
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm font-medium text-muted-foreground"
                >
                  {t('currency')}
                </span>
              </div>
            )}
          </Field>
          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
            {t('priceNote')}
          </p>
        </div>

        <Field
          label={t('eligibility')}
          optional={tf('optional')}
          hint={`${t('eligibilityHint')} ${tf('charCount', { count: values.eligibilityText.length, max: TEXT_MAX })}`}
          error={fieldError('eligibilityText')}
        >
          {(control) => (
            <Textarea
              {...control}
              name="eligibilityText"
              maxLength={TEXT_MAX}
              value={values.eligibilityText}
              onChange={(e) => set('eligibilityText', e.target.value)}
            />
          )}
        </Field>

        <Field
          label={t('cancellation')}
          optional={tf('optional')}
          hint={`${t('cancellationHint')} ${tf('charCount', { count: values.cancellationPolicyText.length, max: TEXT_MAX })}`}
          error={fieldError('cancellationPolicyText')}
        >
          {(control) => (
            <Textarea
              {...control}
              name="cancellationPolicyText"
              maxLength={TEXT_MAX}
              value={values.cancellationPolicyText}
              onChange={(e) => set('cancellationPolicyText', e.target.value)}
            />
          )}
        </Field>
      </fieldset>

      {formMessage}

      <div className="flex sm:justify-end">
        <Button type="submit" size="lg" disabled={saving} aria-busy={saving} className="w-full sm:w-auto sm:min-w-48">
          {saving ? tf('saving') : t('save')}
        </Button>
      </div>
    </form>
  );
}
