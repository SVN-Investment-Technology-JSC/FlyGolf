import { Inbox } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

import { RequestCard } from '@/components/portal/requests/request-card';
import { RequestFeedbackProvider } from '@/components/portal/requests/request-feedback';
import {
  MAX_PAGES,
  listPath,
  mergePages,
  parsePage,
  parseTab,
  tabHref,
} from '@/components/portal/requests/request-logic';
import { RequestTabs } from '@/components/portal/requests/request-tabs';
import { buttonVariants } from '@/components/ui/button';
import { apiGet } from '@/lib/api/server';
import type { Paged, PartnerCourseRequest } from '@/lib/api/types';
import { requireCourse } from '@/lib/portal/courses';

// Reads the session and the course permission, so it cannot be prerendered for instant navigation (L1).
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations('portal.requests'))('metaTitle') };
}

type Page = Paged<PartnerCourseRequest>;

/** Course requests of the selected course (T17, wireframe S7, FR-33, FR-40, BR-07). Same cards on phone and desktop. */
export default async function PortalRequestsPage({ searchParams }: PageProps<'/portal/requests'>) {
  const { course } = await requireCourse();
  const query = await searchParams;
  const tab = parseTab(query.tab);
  const pages = parsePage(query.page);
  const next = tabHref(tab, pages);

  // "Show more" keeps the first N pages in the URL, so a reload or an action refresh shows the same list.
  const [results, pendingOnly] = await Promise.all([
    Promise.all(Array.from({ length: pages }, (_, i) => apiGet<Page>(listPath(course.id, tab, i + 1), next))),
    tab === 'pending' ? Promise.resolve(null) : apiGet<Page>(listPath(course.id, 'pending', 1, 1), next),
  ]);
  const items = mergePages(results.map((r) => r?.items ?? []));
  const total = results.at(-1)?.total ?? results[0]?.total ?? 0;
  const pendingCount = (tab === 'pending' ? results[0]?.total : pendingOnly?.total) ?? 0;
  const hasMore = items.length < total && pages < MAX_PAGES;

  const t = await getTranslations('portal.requests');

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <p className="text-muted-foreground">{t('lead', { course: course.name })}</p>
      </header>

      <RequestTabs current={tab} pendingCount={pendingCount} />

      <RequestFeedbackProvider key={`${course.id}:${tab}`}>
        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-card border border-dashed border-line bg-surface-muted px-6 py-10 text-center">
            <Inbox aria-hidden className="size-10 text-muted-foreground" />
            <p className="text-lg font-semibold">{t(`empty.${tab}.title`)}</p>
            <p className="max-w-md text-muted-foreground">{t(`empty.${tab}.body`)}</p>
          </div>
        ) : (
          <section aria-label={t('list.label')} className="space-y-4">
            <ul className="grid gap-3 lg:grid-cols-2">
              {items.map((r) => (
                <li key={r.id} className="flex">
                  <RequestCard request={r} />
                </li>
              ))}
            </ul>
            <div className="flex flex-col items-center gap-2">
              <p className="text-sm text-muted-foreground">{t('list.shown', { shown: items.length, total })}</p>
              {hasMore ? (
                <Link href={tabHref(tab, pages + 1)} scroll={false} className={buttonVariants({ variant: 'outline', size: 'lg' })}>
                  {t('list.more')}
                </Link>
              ) : null}
            </div>
          </section>
        )}
      </RequestFeedbackProvider>
    </div>
  );
}
