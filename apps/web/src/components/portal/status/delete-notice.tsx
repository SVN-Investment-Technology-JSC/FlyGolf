'use client';

import { Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { FormMessage } from '@/components/ui/form-message';
import { apiFetch } from '@/lib/api/client';

import { useApiError, type ApiFailure } from './use-api-error';

const NO_FIELDS: readonly string[] = [];

/** Delete with a two-step confirm inside the card (no browser dialogs). */
export function DeleteNotice({ courseId, noticeId, title }: { courseId: string; noticeId: string; title: string }) {
  const router = useRouter();
  const t = useTranslations('portal.status.notices');
  const { onFailure, translate } = useApiError(NO_FIELDS);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<ApiFailure | null>(null);
  const inFlight = useRef(false);

  async function remove() {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setFailure(null);
    const r = await apiFetch(`/partner/courses/${courseId}/notices/${noticeId}`, { method: 'DELETE' });
    inFlight.current = false;
    setBusy(false);
    // 404: someone else already deleted it; refreshing shows the current list.
    if (r.ok || r.status === 404) {
      setConfirming(false);
      router.refresh();
      return;
    }
    const f = { status: r.status, body: r.error };
    setFailure(f);
    onFailure(f);
  }

  const message = translate(failure).form;

  if (!confirming) {
    return (
      <Button
        type="button"
        variant="ghost"
        className="text-danger hover:text-danger"
        onClick={() => setConfirming(true)}
        aria-label={t('deleteLabel', { title })}
      >
        <Trash2 aria-hidden />
        {t('delete')}
      </Button>
    );
  }

  return (
    <div className="space-y-2" role="group" aria-label={t('deleteAsk')}>
      <p className="text-sm font-semibold">{t('deleteAsk')}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="destructive" onClick={remove} disabled={busy} aria-busy={busy} autoFocus>
          {busy ? t('deleting') : t('confirmDelete')}
        </Button>
        <Button type="button" variant="outline" onClick={() => setConfirming(false)} disabled={busy}>
          {t('keep')}
        </Button>
      </div>
      {message ? <FormMessage kind="error">{message}</FormMessage> : null}
    </div>
  );
}
