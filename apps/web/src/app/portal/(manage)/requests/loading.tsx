import { useTranslations } from 'next-intl';

import { Skeleton } from '@/components/ui/skeleton';

/** Request page skeleton: header, tabs and two cards (two columns on desktop, like the real list). */
export default function Loading() {
  const t = useTranslations('common');
  return (
    <div className="mx-auto w-full max-w-5xl space-y-5" aria-busy="true" aria-label={t('loading')}>
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-5 w-72 max-w-full" />
      </div>
      <Skeleton className="h-13 w-full rounded-input" />
      <div className="grid gap-3 lg:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="space-y-3 rounded-card border border-line bg-card p-4">
            <Skeleton className="h-6 w-52" />
            <div className="flex gap-2">
              <Skeleton className="h-7 w-32" />
              <Skeleton className="h-7 w-36" />
            </div>
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-13 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
