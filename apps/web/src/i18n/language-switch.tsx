'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useTransition } from 'react';

import { setLocale } from './actions';
import { LOCALES } from './config';

const TONE = {
  // Trên nền sáng (thanh trên, trang đăng nhập).
  light:
    'text-muted-foreground focus-visible:ring-ring aria-pressed:bg-muted aria-pressed:text-foreground',
  // Trên nền thanh bên tối (drawer menu trên điện thoại).
  dark: 'text-sidebar-foreground focus-visible:ring-sidebar-ring aria-pressed:bg-sidebar-accent aria-pressed:text-sidebar-accent-foreground',
} as const;

/** Hai nút Tiếng Việt / English. Tên ngôn ngữ viết bằng chính ngôn ngữ đó. */
export function LanguageSwitch({ className, tone = 'light' }: { className?: string; tone?: keyof typeof TONE }) {
  const t = useTranslations('language');
  const locale = useLocale();
  const [pending, startTransition] = useTransition();

  return (
    <div role="group" aria-label={t('label')} className={`inline-flex rounded-input border p-0.5 ${tone === 'dark' ? 'border-sidebar-border' : 'border-line'} ${className ?? ''}`}>
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={l === locale}
          disabled={pending}
          onClick={() => l !== locale && startTransition(() => setLocale(l))}
          className={`min-h-11 rounded-input px-3 text-sm outline-none focus-visible:ring-2 aria-pressed:font-semibold disabled:opacity-60 ${TONE[tone]}`}
        >
          {t(l)}
        </button>
      ))}
    </div>
  );
}
