'use client';

import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { apiErrorMessage, type ApiErrorBody, type ErrorContext, type ErrorTranslator } from '@/lib/api-error';

type Step = 'phone' | 'code';

const TERMS_VERSION = '1';
const inputClass =
  'h-12 w-full rounded-xl border border-line bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring';

const cookie = (name: string) =>
  document.cookie
    .split('; ')
    .find((c) => c.startsWith(`${name}=`))
    ?.split('=')[1];

async function api<T>(path: string, body?: unknown, headers: Record<string, string> = {}) {
  let res: Response;
  try {
    res = await fetch(`/api/v1${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: body ? JSON.stringify(body) : undefined,
      credentials: 'same-origin',
    });
  } catch {
    // Network lost: status 0, show the "cannot connect" message instead of leaving the button stuck.
    return { ok: false, status: 0, json: null };
  }
  const json = (await res.json().catch(() => null)) as (T & ApiErrorBody) | null;
  return { ok: res.ok, status: res.status, json };
}

/** Sign in with phone number and OTP (docs/api: /auth/otp/request, /auth/otp/verify, client = web). */
export function LoginForm({ next }: { next: string | null }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [newUser, setNewUser] = useState(false);
  const [name, setName] = useState('');
  const [agree, setAgree] = useState(true);
  const t = useTranslations('login');
  const te = useTranslations('errors') as unknown as ErrorTranslator;
  const locale = useLocale();
  // Store the raw error and translate at render, so the message follows a language change.
  type FormError =
    | { kind: 'api'; status: number; body: ApiErrorBody | null; context?: ErrorContext }
    | { kind: 'newUser' };
  const [error, setError] = useState<FormError | null>(null);
  const errorText =
    error?.kind === 'newUser'
      ? t('newUser')
      : error
        ? apiErrorMessage(te, locale, error.status, error.body, error.context)
        : null;
  const [busy, setBusy] = useState(false);

  // Access token expired (30 minutes) but refresh is still valid: refresh silently instead of asking for the OTP again.
  useEffect(() => {
    if (!cookie('fg_session_exp') || !cookie('fg_csrf')) return;
    api('/auth/refresh', undefined, { 'x-csrf-token': cookie('fg_csrf') ?? '' }).then((r) => {
      if (r.ok) router.replace(next ?? '/');
    });
  }, [next, router]);

  async function requestOtp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const r = await api('/auth/otp/request', { phone });
    setBusy(false);
    if (r.ok) setStep('code');
    else setError({ kind: 'api', status: r.status, body: r.json, context: 'otpRequest' });
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const r = await api('/auth/otp/verify', {
      phone,
      code,
      client: 'web',
      ...(newUser ? { displayName: name, termsVersion: agree ? TERMS_VERSION : undefined } : {}),
    });
    setBusy(false);
    if (r.ok) {
      router.replace(next ?? '/');
      router.refresh();
      return;
    }
    const fields = r.json?.details?.fields ?? [];
    if (fields.some((f) => f.field === 'displayName' || f.field === 'termsVersion')) {
      setNewUser(true);
      setError(newUser ? { kind: 'api', status: r.status, body: r.json } : { kind: 'newUser' });
    } else {
      setError({ kind: 'api', status: r.status, body: r.json, context: 'otpVerify' });
    }
  }

  return (
    <form onSubmit={step === 'phone' ? requestOtp : verify} className="space-y-4">
      <label className="block space-y-1 text-sm font-medium">
        {t('phone')}
        <input
          className={inputClass}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="0912345678"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          disabled={step === 'code'}
          required
        />
      </label>

      {step === 'code' ? (
        <>
          <label className="block space-y-1 text-sm font-medium">
            {t('otp')}
            <input
              className={inputClass}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              pattern="[0-9]{6}"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              autoFocus
              required
            />
          </label>
          {newUser ? (
            <>
              <label className="block space-y-1 text-sm font-medium">
                {t('name')}
                <input className={inputClass} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} required />
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                {t('agree')}
              </label>
            </>
          ) : null}
        </>
      ) : null}

      {errorText ? (
        <p role="alert" className="text-sm text-destructive">
          {errorText}
        </p>
      ) : null}

      <Button type="submit" className="w-full" disabled={busy}>
        {step === 'phone' ? t('sendCode') : newUser ? t('createAndSignIn') : t('signIn')}
      </Button>
      {step === 'code' ? (
        <Button type="button" variant="ghost" className="w-full" onClick={() => { setStep('phone'); setCode(''); setNewUser(false); setError(null); }}>
          {t('changePhone')}
        </Button>
      ) : null}
    </form>
  );
}
