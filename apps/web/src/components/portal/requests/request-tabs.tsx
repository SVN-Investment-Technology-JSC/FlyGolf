import { cn } from 'cn';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { REQUEST_TABS, tabHref, type RequestTab } from './request-logic';

/**
 * Tabs as links (`?tab=`), so a reload or a shared link keeps the tab. The pending tab shows how many requests
 * wait for the course.
 */
export function RequestTabs({ current, pendingCount }: { current: RequestTab; pendingCount: number }) {
  const t = useTranslations('portal.requests.tabs');
  return (
    <nav aria-label={t('label')}>
      <ul className="grid grid-cols-3 gap-1 rounded-input bg-surface-muted p-1">
        {REQUEST_TABS.map((tab) => {
          const active = tab === current;
          return (
            <li key={tab} className="flex">
              <Link
                href={tabHref(tab)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-11 flex-1 items-center justify-center rounded-[10px] px-2 text-center text-base transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                  active ? 'bg-card font-semibold text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {tab === 'pending' ? t('pending', { count: pendingCount }) : t(tab)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
