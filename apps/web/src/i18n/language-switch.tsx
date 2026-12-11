'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useTransition } from 'react';

import { setLocale } from './actions';
import { LOCALES } from './config';

const TONE = {
  // On a light background (top bar, sign-in page).
  light:
    'text-muted-foreground focus-visible:ring-ring aria-pressed:bg-muted aria-pressed:text-foreground',
  // On the dark sidebar background (phone menu drawer).
  dark: 'text-sidebar-foreground focus-visible:ring-sidebar-ring aria-pressed:bg-sidebar-accent aria-pressed:text-sidebar-accent-foreground',
} as const;

/** Two buttons, Vietnamese / English. Each language name is written in its own language. */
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
