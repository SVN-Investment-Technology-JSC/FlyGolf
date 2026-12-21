import { statusTag } from '@flygolf/tokens';
import { cn } from 'cn';
import { CheckCircle2, CircleAlert } from 'lucide-react';

/**
 * Result line for a form: an error stays until the next try; a success is announced politely.
 * Rendered in place (not a floating toast) so it stays next to the button on a phone.
 */
export function FormMessage({ kind, children, className }: { kind: 'error' | 'success'; children: string; className?: string }) {
  const Icon = kind === 'error' ? CircleAlert : CheckCircle2;
  return (
    <p
      role={kind === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-2 rounded-input px-3 py-2.5 text-sm font-medium',
        kind === 'error' ? 'text-danger' : 'bg-primary-soft text-primary',
        className,
      )}
      style={kind === 'error' ? { background: statusTag.courseRequest.rejected.bg } : undefined}
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      {children}
    </p>
  );
}
