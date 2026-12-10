'use server';

import { cookies } from 'next/headers';

import { LOCALE_COOKIE, isLocale } from './config';

/** Lưu ngôn ngữ vào cookie một năm. Server Action đổi cookie thì Next render lại trang hiện tại. */
export async function setLocale(locale: string): Promise<void> {
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, { path: '/', sameSite: 'lax', maxAge: 60 * 60 * 24 * 365 });
}
