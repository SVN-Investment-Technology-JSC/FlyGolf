import { cn } from 'cn';
import type { ComponentProps } from 'react';

import { fieldClass } from './input';

export function Textarea({ className, rows = 3, ...props }: ComponentProps<'textarea'>) {
  return <textarea data-slot="textarea" rows={rows} className={cn(fieldClass, 'min-h-24 py-3 leading-relaxed', className)} {...props} />;
}
