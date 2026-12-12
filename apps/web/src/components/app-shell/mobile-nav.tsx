'use client';

import { Menu } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { LanguageSwitch } from '@/i18n/language-switch';
import type { Area } from '@/lib/auth/roles';

import { NavLinks } from './nav-links';

/** On phones: the menu button opens a drawer from the left. Tapping an item closes the drawer. */
export function MobileNav({ area, labels }: { area: Area; labels: Record<string, string> }) {
  const [open, setOpen] = useState(false);
  const t = useTranslations('shell');

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden" aria-label={t('openMenu')}>
          <Menu aria-hidden className="size-6" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="left"
        className="w-72 border-sidebar-border bg-sidebar p-4 text-sidebar-foreground [&>[data-slot=sheet-close]]:text-sidebar-foreground [&>[data-slot=sheet-close]]:hover:bg-sidebar-accent [&>[data-slot=sheet-close]]:hover:text-sidebar-accent-foreground"
      >
        <SheetTitle className="flex min-h-11 items-center text-base font-semibold text-white">
          FlyGolf · {t(`area.${area}`)}
        </SheetTitle>
        <SheetDescription className="sr-only">{t('navDescription')}</SheetDescription>
        <nav aria-label={t('mainMenu')}>
          <NavLinks area={area} labels={labels} onNavigate={() => setOpen(false)} />
        </nav>
        {/* The phone top bar is narrow: the language picker lives in the drawer. */}
        <LanguageSwitch tone="dark" className="mt-auto self-start" />
      </SheetContent>
    </Sheet>
  );
}
