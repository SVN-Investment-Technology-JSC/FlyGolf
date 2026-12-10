'use client';

import { useLocale } from 'next-intl';
import { useEffect } from 'react';

/**
 * `<html lang>` theo ngôn ngữ đang chọn. Thẻ html nằm trong phần tĩnh của trang (cacheComponents)
 * nên không đọc được cookie lúc render; đặt lại trên trình duyệt.
 */
export function HtmlLang() {
  const locale = useLocale();
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return null;
}
