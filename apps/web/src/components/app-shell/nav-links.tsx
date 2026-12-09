'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';

import type { Area } from '@/lib/auth/roles';

import { NAV, isActive } from './nav';

export function NavLinks({ area, onNavigate }: { area: Area; onNavigate?: () => void }) {
  const pathname = usePathname();
  const t = useTranslations('nav');
  const items: readonly { href: string; label: string; icon: (typeof NAV)[Area][number]['icon'] }[] =
    area === 'portal'
      ? NAV.portal.map((i) => ({ ...i, label: t(`portal.${i.key}`) }))
      : NAV.admin.map((i) => ({ ...i, label: t(`admin.${i.key}`) }));

  return (
    <ul className="flex flex-col gap-1">
      {items.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className="flex min-h-11 items-center gap-3 rounded-input border-l-4 border-transparent px-3 text-base text-sidebar-foreground outline-none hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring aria-[current=page]:border-sidebar-primary aria-[current=page]:bg-sidebar-accent aria-[current=page]:font-semibold aria-[current=page]:text-sidebar-accent-foreground"
            >
              <Icon aria-hidden className="size-5 shrink-0" />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
