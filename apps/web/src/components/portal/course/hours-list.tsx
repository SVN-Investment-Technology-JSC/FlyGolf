import { useTranslations } from 'next-intl';

import type { OpeningHours } from '@/lib/api/types';

import { formatWindow } from './format-weekdays';

/** One line per window ("T2–T6 · 06:00–18:00"); an empty list shows "not provided". */
export function HoursList({ windows }: { windows: readonly OpeningHours[] }) {
  const t = useTranslations('portal.course');
  if (windows.length === 0) return <p className="text-base text-muted-foreground">{t('notProvided')}</p>;
  return (
    <ul className="space-y-1.5">
      {windows.map((w, i) => (
        <li key={`${w.weekdays.join('-')}-${w.opensAt}-${w.closesAt}-${i}`} className="text-base text-ink tabular-nums">
          {formatWindow(w, (k) => t(`weekdays.${k}`))}
        </li>
      ))}
    </ul>
  );
}
