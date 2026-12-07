import { Suspense, type ReactNode } from 'react';

import { Skeleton } from '@/components/ui/skeleton';
import type { Area } from '@/lib/auth/roles';

import { MobileNav } from './mobile-nav';
import { AREA_TITLE } from './nav';
import { NavLinks } from './nav-links';
import { RoleGate } from './role-gate';
import { UserMenu } from './user-menu';

/**
 * Khung Portal và Admin. Menu và thanh trên không đọc phiên nên hiện ngay;
 * tên người dùng và nội dung trang đọc phiên nên nằm sau `<Suspense>` (cacheComponents).
 */
export function AppShell({ area, children }: { area: Area; children: ReactNode }) {
  const brand = `FlyGolf · ${AREA_TITLE[area]}`;

  return (
    <div className="flex min-h-dvh flex-1">
      <aside className="hidden w-60 shrink-0 flex-col gap-4 bg-sidebar p-4 text-sidebar-foreground md:flex">
        <p className="flex min-h-11 items-center px-3 text-base font-semibold text-white">{brand}</p>
        <nav aria-label="Menu chính">
          <NavLinks area={area} />
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line bg-card px-2 sm:px-4 md:px-8">
          <MobileNav area={area} />
          <p className="text-base font-semibold md:hidden">{brand}</p>
          {/* Chỗ cho bộ chọn sân khi đối tác quản lý nhiều sân (T17). */}
          <div className="ml-auto">
            <Suspense fallback={<Skeleton className="h-11 w-40" />}>
              <UserMenu area={area} />
            </Suspense>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8">
          <Suspense fallback={<PageSkeleton />}>
            <RoleGate area={area}>{children}</RoleGate>
          </Suspense>
        </main>
      </div>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="max-w-2xl space-y-4" aria-busy="true" aria-label="Đang tải">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}
