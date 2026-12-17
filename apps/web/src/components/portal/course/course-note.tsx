import { Info } from 'lucide-react';
import { useTranslations } from 'next-intl';

/** Explains which fields FlyGolf manages and that editing contact and hours comes later (no date promised). */
export function CourseNote() {
  const t = useTranslations('portal.course');
  return (
    <aside className="flex gap-3 rounded-card bg-primary-soft p-4 sm:p-6">
      <Info aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
      <div className="min-w-0 space-y-1.5">
        <h2 className="text-base font-semibold text-ink">{t('noteTitle')}</h2>
        <p className="text-base text-ink">{t('noteManaged')}</p>
        <p className="text-base text-ink">{t('noteUpcoming')}</p>
      </div>
    </aside>
  );
}
