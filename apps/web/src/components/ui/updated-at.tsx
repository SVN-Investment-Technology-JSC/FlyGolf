import { useTranslations } from 'next-intl';
import { useViewerTimeZone } from '@/i18n/use-time-zone';

import type { DataSource } from '@/lib/api/types';
import { formatDateTime } from '@/lib/format';

/** "Updated at … · source …": required next to prices and course status (BR-09). */
export function UpdatedAt({ at, source }: { at: string; source: DataSource }) {
  const t = useTranslations('portal');
  const timeZone = useViewerTimeZone();
  return (
    <p className="text-sm text-muted-foreground">
      {t('updatedAt', { time: formatDateTime(at, timeZone), source: t(`source.${source}`) })}
    </p>
  );
}
