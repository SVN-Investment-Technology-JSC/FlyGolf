import { BadgeCheck, Building2, PhoneCall } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { redirect } from 'next/navigation';

import { ClaimForm } from '@/components/portal/claim/claim-form';
import { ClaimList } from '@/components/portal/claim/claim-list';
import { claimSummary, sortClaims } from '@/components/portal/claim/claim-logic';
import { Button } from '@/components/ui/button';
import { apiGet } from '@/lib/api/server';
import type { Paged, PartnerClaim } from '@/lib/api/types';
import { AREA_HOME } from '@/lib/auth/roles';
import { getViewer } from '@/lib/auth/session';

// Reads the session, like the other Portal pages: opt out of instant navigation (L1, see RoleGate).
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('portal.claim'))('metaTitle') };
}

/**
 * Claim a course and wait for verification (T15.S1, S2). Open to golfers and to partners without a course.
 * Roles are read from the database on every request, so a verified claim unlocks course management without
 * signing in again.
 */
export default async function ClaimPage() {
  const viewer = await getViewer();
  if (!viewer) redirect('/login');
  // 404 means nothing to list; other errors throw to portal/error.tsx.
  const data = await apiGet<Paged<PartnerClaim>>('/partner-claims/mine?pageSize=50', '/portal/claim');
  const claims = sortClaims(data?.items ?? []);
  const { hasPending, hasVerified } = claimSummary(claims);
  const t = await getTranslations('portal.claim');

  return (
    // Bottom padding keeps the last card above the fixed button on phones.
    <div className="mx-auto max-w-2xl space-y-5 pb-32 md:pb-0">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <p className="text-muted-foreground">{t('lead')}</p>
      </header>

      {hasVerified ? (
        <section className="space-y-3 rounded-card border border-line bg-primary-soft p-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-primary">
            <BadgeCheck aria-hidden className="size-5 shrink-0" />
            {t('verified.title')}
          </h2>
          <p>{t('verified.body')}</p>
          <Button asChild size="lg" className="w-full md:w-auto">
            <Link href={AREA_HOME.portal}>{t('verified.cta')}</Link>
          </Button>
        </section>
      ) : null}

      {hasPending ? (
        <section className="space-y-2 rounded-card border border-line bg-card p-4">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <PhoneCall aria-hidden className="size-5 shrink-0 text-primary" />
            {t('pending.title')}
          </h2>
          <p>{t('pending.body')}</p>
          <p className="text-sm text-muted-foreground">{t('pending.noDocuments')}</p>
        </section>
      ) : null}

      {claims.length === 0 ? (
        <section className="space-y-2 rounded-card border border-line bg-card p-6 text-center">
          <Building2 aria-hidden className="mx-auto size-10 text-primary" />
          <h2 className="text-lg font-bold">{t('empty.title')}</h2>
          <p className="text-muted-foreground">{t('empty.body')}</p>
        </section>
      ) : (
        <ClaimList claims={claims} />
      )}

      {/* Primary action in thumb reach: fixed at the bottom on phones, inline on larger screens. */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card p-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:static md:border-0 md:bg-transparent md:p-0">
        <ClaimForm />
      </div>
    </div>
  );
}
