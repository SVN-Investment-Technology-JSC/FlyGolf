import { cookies } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';

import { LOCALE_COOKIE, resolveLocale } from './config';
import { TIME_ZONE_COOKIE, resolveTimeZone } from './time-zone';

// Reads a cookie, so every server-side translation must sit inside <Suspense> (cacheComponents).
export default getRequestConfig(async () => {
  const jar = await cookies();
  const locale = resolveLocale(jar.get(LOCALE_COOKIE)?.value);
  // Server and client format times in the viewer's zone: getTimeZone() / useTimeZone() (see time-zone.ts).
  const timeZone = resolveTimeZone(jar.get(TIME_ZONE_COOKIE)?.value);
  return { locale, timeZone, messages: (await import(`../../messages/${locale}.json`)).default };
});
