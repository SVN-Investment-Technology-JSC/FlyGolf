import { CircleAlert, Users } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';

import { UpdatedAt } from '@/components/ui/updated-at';
import type { AudienceConfig } from '@/lib/api/types';
import { formatMoney } from '@/lib/format';

import { AudienceConfigForm } from './audience-config-form';
import type { MvpAudience } from './audience-form';

/** One audience: current values with "Updated at" (BR-09) and the edit form. */
export async function AudienceCard({
  courseId,
  audience,
  config,
}: {
  courseId: string;
  audience: MvpAudience;
  config: AudienceConfig | null;
}) {
  const t = await getTranslations('portal.pricing');
  const locale = await getLocale();
  const id = `pricing-${audience}`;
  const isDefault = config?.source === 'platform_default';

  return (
    <section aria-labelledby={`${id}-title`} className="space-y-5 rounded-card border border-line bg-card p-4 sm:p-6">
      <header className="space-y-2">
        <div className="flex items-center gap-2">
          <Users aria-hidden className="size-5 shrink-0 text-primary" />
          <h2 id={`${id}-title`} className="text-lg font-bold">
            {t(`audience.${audience}.name`)}
          </h2>
        </div>
        <p className="text-sm text-muted-foreground">{t(`audience.${audience}.description`)}</p>

        {config ? (
          <div className="space-y-1 rounded-input bg-surface-muted px-3 py-2.5">
            <p className="text-base font-semibold">
              {t('current', {
                min: config.minPlayers,
                max: config.maxPlayers,
                price:
                  config.referencePricePerPersonVnd != null
                    ? formatMoney(config.referencePricePerPersonVnd, locale, 'VND')
                    : t('noPrice'),
              })}
            </p>
            <UpdatedAt at={config.updatedAt} source={config.source} />
          </div>
        ) : null}

        {isDefault ? (
          <p className="flex items-start gap-2 rounded-input bg-warning-soft px-3 py-2.5 text-sm font-medium text-warning">
            <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            {t('usingDefaults')}
          </p>
        ) : null}
      </header>

      <AudienceConfigForm courseId={courseId} audience={audience} config={config} />
    </section>
  );
}
