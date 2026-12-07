'use client';

import { Menu } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import type { Area } from '@/lib/auth/roles';

import { AREA_TITLE } from './nav';
import { NavLinks } from './nav-links';

/** Trên điện thoại: nút menu mở drawer từ trái. Bấm một mục thì drawer đóng. */
export function MobileNav({ area }: { area: Area }) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden" aria-label="Mở menu">
          <Menu aria-hidden className="size-6" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="left"
        className="w-72 border-sidebar-border bg-sidebar p-4 text-sidebar-foreground [&>[data-slot=sheet-close]]:text-sidebar-foreground [&>[data-slot=sheet-close]]:hover:bg-sidebar-accent [&>[data-slot=sheet-close]]:hover:text-sidebar-accent-foreground"
      >
        <SheetTitle className="flex min-h-11 items-center text-base font-semibold text-white">
          FlyGolf · {AREA_TITLE[area]}
        </SheetTitle>
        <SheetDescription className="sr-only">Menu điều hướng</SheetDescription>
        <nav aria-label="Menu chính">
          <NavLinks area={area} onNavigate={() => setOpen(false)} />
        </nav>
      </SheetContent>
    </Sheet>
  );
}
