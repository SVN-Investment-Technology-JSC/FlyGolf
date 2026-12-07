import { LogOut } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { signOut } from '@/lib/auth/actions';
import { roleLabelFor, type Area } from '@/lib/auth/roles';
import { getViewer } from '@/lib/auth/session';

/** Tên, vai trò và nút đăng xuất. Đọc phiên nên phải nằm trong `<Suspense>`. */
export async function UserMenu({ area }: { area: Area }) {
  const viewer = await getViewer();
  if (!viewer) return null;
  const role = roleLabelFor(viewer.roles, area);

  return (
    <div className="flex items-center gap-3">
      <div className="hidden min-w-0 text-right sm:block">
        <p className="truncate text-sm font-semibold">{viewer.displayName}</p>
        {role ? <p className="text-sm text-muted-foreground">{role}</p> : null}
      </div>
      <SignOutButton />
    </div>
  );
}

export function SignOutButton({ variant = 'outline' }: { variant?: 'outline' | 'ghost' }) {
  return (
    <form action={signOut}>
      <Button type="submit" variant={variant}>
        <LogOut aria-hidden data-icon="inline-start" />
        Đăng xuất
      </Button>
    </form>
  );
}
