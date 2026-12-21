'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import type { Area } from '@/lib/auth/roles';

import { NAV, isActive } from './nav';

/** `labels`: item names by `href`, translated on the server for the items this user may see (another area's menu text is not sent to the browser). */
export function NavLinks({
  area,
  labels,
  onNavigate,
}: {
  area: Area;
  labels: Record<string, string>;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  // Only items with a label are shown: the server leaves out items this user cannot use.
  const items = (NAV[area] as readonly { href: string; icon: (typeof NAV)[Area][number]['icon'] }[])
    .filter((i) => i.href in labels)
    .map((i) => ({ ...i, label: labels[i.href] }));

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
