import { cn } from 'cn';
import { useId, type ReactNode } from 'react';

type Control = { id: string; 'aria-describedby'?: string; 'aria-invalid'?: true };

/**
 * Label, hint and error around one control. The control gets the id, `aria-describedby` and `aria-invalid`
 * through `children(control)`, so screen readers read the hint and the error with the field.
 */
export function Field({
  label,
  hint,
  error,
  optional,
  className,
  children,
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  /** Text such as "Optional", shown next to the label. */
  optional?: string;
  className?: string;
  children: (control: Control) => ReactNode;
}) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={id} className="flex flex-wrap items-baseline gap-x-2 text-sm font-semibold">
        {label}
        {optional ? <span className="font-normal text-muted-foreground">{optional}</span> : null}
      </label>
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {hint ? (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="text-sm font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
