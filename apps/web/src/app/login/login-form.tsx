'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';

type Step = 'phone' | 'code';
type ApiError = { message?: string; details?: { fields?: { field: string; code: string }[] } };

const TERMS_VERSION = '1';
const inputClass =
  'h-12 w-full rounded-xl border border-line bg-background px-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring';

const cookie = (name: string) =>
  document.cookie
    .split('; ')
    .find((c) => c.startsWith(`${name}=`))
    ?.split('=')[1];

async function api<T>(path: string, body?: unknown, headers: Record<string, string> = {}) {
  const res = await fetch(`/api/v1${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'same-origin',
  });
  const json = (await res.json().catch(() => null)) as (T & ApiError) | null;
  return { ok: res.ok, status: res.status, json };
}

/** Đăng nhập bằng số điện thoại và OTP (docs/api: /auth/otp/request, /auth/otp/verify, client = web). */
export function LoginForm({ next }: { next: string | null }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [newUser, setNewUser] = useState(false);
  const [name, setName] = useState('');
  const [agree, setAgree] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Access token hết hạn (30 phút) nhưng còn refresh: làm mới im lặng thay vì bắt nhập lại OTP.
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
    else setError(r.json?.message ?? 'Không gửi được mã. Thử lại sau.');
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
      setError(newUser ? (r.json?.message ?? 'Thiếu thông tin.') : 'Số này chưa có tài khoản. Nhập tên và đồng ý điều khoản để tạo.');
    } else {
      setError(r.json?.message ?? 'Đăng nhập không thành công.');
    }
  }

  return (
    <form onSubmit={step === 'phone' ? requestOtp : verify} className="space-y-4">
      <label className="block space-y-1 text-sm font-medium">
        Số điện thoại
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
            Mã OTP (6 số)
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
                Tên hiển thị
                <input className={inputClass} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} required />
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                Đồng ý điều khoản và chính sách riêng tư
              </label>
            </>
          ) : null}
        </>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <Button type="submit" className="w-full" disabled={busy}>
        {step === 'phone' ? 'Gửi mã OTP' : newUser ? 'Tạo tài khoản và đăng nhập' : 'Đăng nhập'}
      </Button>
      {step === 'code' ? (
        <Button type="button" variant="ghost" className="w-full" onClick={() => { setStep('phone'); setCode(''); setNewUser(false); setError(null); }}>
          Đổi số điện thoại
        </Button>
      ) : null}
    </form>
  );
}
