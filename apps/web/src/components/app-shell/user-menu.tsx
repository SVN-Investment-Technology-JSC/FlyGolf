import { LogOut } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';

import { Button } from '@/components/ui/button';
import { signOut } from '@/lib/auth/actions';
import { LanguageSwitch } from '@/i18n/language-switch';
import { roleFor, type Area } from '@/lib/auth/roles';
import { getViewer } from '@/lib/auth/session';

/** Name, role, language picker and sign-out button. Reads the session, so it must sit inside `<Suspense>`. */
export async function UserMenu({ area }: { area: Area }) {
  const viewer = await getViewer();
  if (!viewer) return null;
  const t = await getTranslations('roles');
  const roleKey = roleFor(viewer.roles, area);
  const role = roleKey ? t(roleKey) : null;

  return (
    <div className="flex items-center gap-3">
      <div className="hidden min-w-0 text-right sm:block">
        <p className="truncate text-sm font-semibold">{viewer.displayName}</p>
        {role ? <p className="text-sm text-muted-foreground">{role}</p> : null}
      </div>
      {/* Wrapped: LanguageSwitch sets inline-flex itself, which overrides a `hidden` passed in. Phones use the menu drawer's copy. */}
      <div className="hidden sm:block">
        <LanguageSwitch />
      </div>
      <SignOutButton />
    </div>
  );
}

export function SignOutButton({ variant = 'outline' }: { variant?: 'outline' | 'ghost' }) {
  const t = useTranslations('common');
  return (
    <form action={signOut}>
      <Button type="submit" variant={variant}>
        <LogOut aria-hidden data-icon="inline-start" />
        {t('signOut')}
      </Button>
    </form>
  );
}
