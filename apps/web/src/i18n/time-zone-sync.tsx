'use client';

import { useRouter } from 'next/navigation';
import { useTimeZone } from 'next-intl';
import { useEffect } from 'react';

import { TIME_ZONE_COOKIE, isTimeZone } from './time-zone';

/**
 * Stores the browser's time zone in a cookie for server rendering. When it differs from the zone the page
 * was rendered with (first visit, or the device moved), the page is rendered again with the right zone.
 */
export function TimeZoneSync() {
  const rendered = useTimeZone();
  const router = useRouter();
  useEffect(() => {
    const browser = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!isTimeZone(browser) || browser === rendered) return;
    document.cookie = `${TIME_ZONE_COOKIE}=${encodeURIComponent(browser)}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }, [rendered, router]);
  return null;
}
