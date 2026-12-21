import { cn } from 'cn';
import type { ComponentProps } from 'react';

// Height 48 and 16px text: tall enough for a thumb, and iOS does not zoom into the field (AGENTS, Portal on phones).
export const fieldClass =
  'w-full rounded-input border border-line bg-surface-input px-3 text-base outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-60 aria-invalid:border-danger aria-invalid:ring-danger/20';

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input data-slot="input" className={cn(fieldClass, 'h-12', className)} {...props} />;
}
