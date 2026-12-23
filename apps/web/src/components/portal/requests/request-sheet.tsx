'use client';

import { TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';

/**
 * Bottom sheet for one request action: title, the request it acts on, a form, and the main button (52 tall) at the
 * bottom with "Back" under it. Cannot be closed while sending.
 */
export function RequestSheet({
  open,
  onOpenChange,
  busy,
  title,
  description,
  summary,
  onSubmit,
  submitLabel,
  busyLabel,
  backLabel,
  destructive = false,
  warning = false,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  busy: boolean;
  title: string;
  description: string;
  summary: string;
  onSubmit: (e: React.FormEvent) => void;
  submitLabel: string;
  busyLabel: string;
  backLabel: string;
  destructive?: boolean;
  /** Show the description as a warning (an action with side effects for the players). */
  warning?: boolean;
  children: ReactNode;
}) {
  return (
    <Sheet open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <SheetContent side="bottom" className="mx-auto max-h-[92dvh] w-full max-w-xl gap-0 overflow-y-auto rounded-t-card">
        <SheetHeader className="pr-14">
          <SheetTitle className="text-lg font-bold">{title}</SheetTitle>
          {warning ? (
            <SheetDescription className="flex items-start gap-2 rounded-input bg-warning-soft px-3 py-2.5 font-medium text-warning">
              <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
              {description}
            </SheetDescription>
          ) : (
            <SheetDescription>{description}</SheetDescription>
          )}
          <p className="rounded-input bg-surface-muted px-3 py-2 text-sm font-semibold text-foreground">{summary}</p>
        </SheetHeader>

        <form onSubmit={onSubmit} noValidate className="space-y-4 px-4 pb-6">
          {children}
          <div className="space-y-2 pt-1">
            <Button
              type="submit"
              size="lg"
              variant={destructive ? 'destructive' : 'default'}
              className="w-full"
              disabled={busy}
              aria-busy={busy}
            >
              {busy ? busyLabel : submitLabel}
            </Button>
            <Button type="button" size="lg" variant="outline" className="w-full" disabled={busy} onClick={() => onOpenChange(false)}>
              {backLabel}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
