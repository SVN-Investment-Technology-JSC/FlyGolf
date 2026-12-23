'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

import { apiFetch } from '@/lib/api/client';

import { useApiError, type ApiFailure } from '../status/use-api-error';
import { useRequestFeedback } from './request-feedback';

export type RequestAction = 'confirm' | 'reject' | 'propose-time' | 'revoke';

/**
 * Sends one action on a course request with a double-submit guard.
 * - Success: shows `successText` above the list and refreshes the page; the card stays locked (`onSettled`).
 * - 409 or 404: the request was handled elsewhere or the Host cancelled the Flight, so says so and refreshes.
 * - 403 and field errors: kept in `api` for the caller to show (403 also refreshes, see useApiError).
 * `run` resolves `true` when the caller should close its sheet.
 */
export function useRequestAction(
  requestId: string,
  action: RequestAction,
  { shownFields, onSettled }: { shownFields: readonly string[]; onSettled: () => void },
) {
  const router = useRouter();
  const t = useTranslations('portal.requests.act');
  const feedback = useRequestFeedback();
  const { onFailure, translate } = useApiError(shownFields);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<ApiFailure | null>(null);
  const inFlight = useRef(false);

  async function run(body: unknown, successText: string): Promise<boolean> {
    if (inFlight.current) return false;
    inFlight.current = true;
    setBusy(true);
    setFailure(null);
    const r = await apiFetch(`/partner/course-requests/${requestId}/${action}`, { method: 'POST', body });
    if (r.ok || r.status === 409 || r.status === 404) {
      // Keep the guard on: the card leaves this state once the refresh lands.
      onSettled();
      feedback(r.ok ? 'success' : 'error', r.ok ? successText : t('conflict'));
      router.refresh();
      setBusy(false);
      return true;
    }
    inFlight.current = false;
    setBusy(false);
    const f = { status: r.status, body: r.error };
    setFailure(f);
    onFailure(f);
    return false;
  }

  function clear() {
    setFailure(null);
  }

  return { busy, run, clear, api: translate(failure) };
}
