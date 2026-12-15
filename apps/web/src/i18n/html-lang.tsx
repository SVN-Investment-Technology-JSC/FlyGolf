'use client';

import { useLocale } from 'next-intl';
import { useEffect } from 'react';

/**
 * `<html lang>` follows the selected language. The html tag is in the static part of the page (cacheComponents)
 * so it cannot read the cookie at render; set it again in the browser.
 */
export function HtmlLang() {
  const locale = useLocale();
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return null;
}
