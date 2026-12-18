import { useTranslations } from 'next-intl';

import type { DataSource } from '@/lib/api/types';
import { formatVnDateTime } from '@/lib/format';

/** "Updated at … · source …": required next to prices and course status (BR-09). */
export function UpdatedAt({ at, source }: { at: string; source: DataSource }) {
  const t = useTranslations('portal');
  return (
    <p className="text-sm text-muted-foreground">
      {t('updatedAt', { time: formatVnDateTime(at), source: t(`source.${source}`) })}
    </p>
  );
}
