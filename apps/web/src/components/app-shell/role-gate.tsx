import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { canAccess, homeFor, type Area } from '@/lib/auth/roles';
import { getViewer } from '@/lib/auth/session';

import { SignOutButton } from './user-menu';

/**
 * Lớp chặn thứ hai sau `proxy.ts`: có cookie nhưng phiên không hợp lệ thì về /login,
 * sai vai trò thì hiện trang không có quyền. Đọc phiên nên phải nằm trong `<Suspense>`.
 */
export async function RoleGate({ area, children }: { area: Area; children: ReactNode }) {
  const viewer = await getViewer();
  if (!viewer) redirect('/login');
  if (!canAccess(viewer.roles, area)) return <Forbidden home={homeFor(viewer.roles)} />;
  return children;
}

function Forbidden({ home }: { home: string | null }) {
  return (
    <section className="max-w-xl space-y-4 rounded-card border border-line bg-card p-6">
      <h1 className="text-2xl font-bold">Bạn không có quyền vào trang này</h1>
      <p className="text-muted-foreground">
        Tài khoản đang đăng nhập không thuộc khu vực này. Nếu cần quyền, liên hệ quản trị FlyGolf.
      </p>
      <div className="flex flex-wrap gap-2">
        {home ? (
          <Button asChild>
            <Link href={home}>Về trang của bạn</Link>
          </Button>
        ) : null}
        <SignOutButton />
      </div>
    </section>
  );
}
