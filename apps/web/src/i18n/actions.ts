'use server';

import { cookies } from 'next/headers';

import { LOCALE_COOKIE, isLocale } from './config';

/** Store the language in a cookie for one year. When a Server Action changes the cookie, Next re-renders the current page. */
export async function setLocale(locale: string): Promise<void> {
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, { path: '/', sameSite: 'lax', maxAge: 60 * 60 * 24 * 365 });
}
