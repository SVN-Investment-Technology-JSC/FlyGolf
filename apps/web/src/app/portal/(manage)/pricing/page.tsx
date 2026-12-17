import { Info } from 'lucide-react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { AudienceCard } from '@/components/portal/pricing/audience-card';
import { MVP_AUDIENCES } from '@/components/portal/pricing/audience-form';
import { apiGet } from '@/lib/api/server';
import type { CourseDetail } from '@/lib/api/types';
import { requireCourse } from '@/lib/portal/courses';

// Reads the session and the course (requireCourse, apiGet), so this blocking page opts out of instant navigation (L1).
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('portal.pricing');
  return { title: t('metaTitle') };
}

/** Per-audience player range, reference price and texts (BRD FR-12, FR-32, BR-09, BR-13). No payment (BR-11). */
export default async function PortalPricingPage() {
  const { course } = await requireCourse();
  const t = await getTranslations('portal.pricing');
  // 404 while the course is not published yet: show empty forms so the partner can fill them in advance.
  const detail = await apiGet<CourseDetail>(`/courses/${course.id}`, '/portal/pricing');
  const configOf = (audience: string) => detail?.audienceConfigs.find((c) => c.audience === audience) ?? null;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <p className="text-base text-muted-foreground">{t('description', { course: course.name })}</p>
      </header>

      {detail ? null : (
        <p className="flex items-start gap-2 rounded-input bg-surface px-3 py-2.5 text-sm text-muted-foreground">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
          {t('notPublished')}
        </p>
      )}

      {MVP_AUDIENCES.map((audience) => (
        <AudienceCard key={`${course.id}-${audience}`} courseId={course.id} audience={audience} config={configOf(audience)} />
      ))}
    </div>
  );
}
