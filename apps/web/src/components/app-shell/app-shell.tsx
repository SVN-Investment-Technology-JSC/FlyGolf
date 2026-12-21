import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { Suspense, type ReactNode } from 'react';

import { Skeleton } from '@/components/ui/skeleton';
import { canAccess, canManageCourses, type Area } from '@/lib/auth/roles';
import { getViewer } from '@/lib/auth/session';
import { getPartnerCoursesSafe } from '@/lib/portal/courses';

import { CoursePicker } from './course-picker';
import { MobileNav } from './mobile-nav';
import { NAV, PORTAL_CLAIM_ONLY } from './nav';
import { NavLinks } from './nav-links';
import { RoleGate } from './role-gate';
import { UserMenu } from './user-menu';

/**
 * Portal and Admin shell. The frame, area name and top bar render immediately. The menu, user name and
 * page content read the session, so they sit behind `<Suspense>` (cacheComponents). The menu shows only for the right
 * role, so users with the wrong role do not see another area's items.
 */
export function AppShell({ area, children }: { area: Area; children: ReactNode }) {
  const t = useTranslations('shell');
  const brand = `FlyGolf · ${t(`area.${area}`)}`;

  return (
    <div className="flex min-h-dvh flex-1">
      <aside className="hidden w-60 shrink-0 flex-col gap-4 bg-sidebar p-4 text-sidebar-foreground md:flex">
        <p className="flex min-h-11 items-center px-3 text-base font-semibold text-white">{brand}</p>
        <Suspense fallback={<NavSkeleton />}>
          <GatedNav area={area} />
        </Suspense>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line bg-card px-2 sm:px-4 md:px-8">
          <Suspense fallback={<div className="size-11 md:hidden" />}>
            <GatedNav area={area} mobile />
          </Suspense>
          <p className="hidden text-base font-semibold sm:block md:hidden">{brand}</p>
          {area === 'portal' ? (
            <div className="hidden min-w-0 sm:block">
              <Suspense fallback={null}>
                <CoursePicker />
              </Suspense>
            </div>
          ) : null}
          <div className="ml-auto">
            <Suspense fallback={<Skeleton className="h-11 w-40" />}>
              <UserMenu area={area} />
            </Suspense>
          </div>
        </header>
        {area === 'portal' ? (
          // Phones: the top bar has no room left, so the course picker gets its own full-width row.
          <Suspense fallback={null}>
            <CoursePicker className="border-b border-line bg-card px-4 py-2 sm:hidden" />
          </Suspense>
        ) : null}

        <main className="flex-1 p-4 md:p-8">
          <Suspense fallback={<PageSkeleton />}>
            <RoleGate area={area}>{children}</RoleGate>
          </Suspense>
        </main>
      </div>
    </div>
  );
}

async function GatedNav({ area, mobile = false }: { area: Area; mobile?: boolean }) {
  const viewer = await getViewer();
  if (!viewer || !canAccess(viewer.roles, area)) return null;
  // Translate item names on the server, only for the right role: the browser never receives another area's menu text.
  const tNav = await getTranslations('nav');
  let labels: Record<string, string>;
  if (area === 'portal') {
    // Without a permitted course the Portal is only the claim page (T15, decision 0003).
    const manages = canManageCourses(viewer.roles) && (await getPartnerCoursesSafe()).length > 0;
    const items = manages ? NAV.portal : NAV.portal.filter((i) => (PORTAL_CLAIM_ONLY as readonly string[]).includes(i.href));
    labels = Object.fromEntries(items.map((i) => [i.href, tNav(`portal.${i.key}`)]));
  } else {
    labels = Object.fromEntries(NAV.admin.map((i) => [i.href, tNav(`admin.${i.key}`)]));
  }
  if (mobile) return <MobileNav area={area} labels={labels} />;
  const t = await getTranslations('shell');
  return (
    <nav aria-label={t('mainMenu')}>
      <NavLinks area={area} labels={labels} />
    </nav>
  );
}

function NavSkeleton() {
  return (
    <div className="flex flex-col gap-2 px-3" aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-8 bg-sidebar-accent" />
      ))}
    </div>
  );
}

export function PageSkeleton() {
  const t = useTranslations('common');
  return (
    <div className="max-w-2xl space-y-4" aria-busy="true" aria-label={t('loading')}>
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}
