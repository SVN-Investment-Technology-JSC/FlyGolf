'use client';

import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback } from 'react';

import type { ApiErrorBody, ErrorTranslator } from '@/lib/api-error';
import { splitApiError, type FieldErrors } from '@/lib/form-errors';

/** Raw API failure kept in state, translated at render so it follows a language change. */
export type ApiFailure = { status: number; body: ApiErrorBody | null };

/**
 * Turns an API failure into field and form messages. 403 means the course permission was revoked
 * meanwhile: show a clear message and refresh, so the layout re-checks the permission.
 */
export function useApiError(shownFields: readonly string[]) {
  const router = useRouter();
  const locale = useLocale();
  const te = useTranslations('errors') as unknown as ErrorTranslator;
  const t = useTranslations('portal.status');

  const onFailure = useCallback(
    (failure: ApiFailure) => {
      if (failure.status === 403) router.refresh();
    },
    [router],
  );

  const translate = useCallback(
    (failure: ApiFailure | null): { fields: FieldErrors; form: string | null } => {
      if (!failure) return { fields: {}, form: null };
      if (failure.status === 403) return { fields: {}, form: t('forbidden') };
      return splitApiError(te, locale, failure.status, failure.body, shownFields);
    },
    [te, t, locale, shownFields],
  );

  return { onFailure, translate };
}
