'use client';

import { cn } from 'cn';

/**
 * Pick one of a few options (radio group). Each option is at least 48 tall and wraps on narrow phones.
 * `tone` colors the selected option, always together with its text.
 */
export function Segmented<T extends string>({
  name,
  legend,
  value,
  options,
  onChange,
  disabled,
}: {
  name: string;
  legend: string;
  value: T;
  options: { value: T; label: string; tone?: { bg: string; fg: string } }[];
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset className="space-y-1.5" disabled={disabled}>
      <legend className="text-sm font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <label
              key={o.value}
              className={cn(
                'flex min-h-12 min-w-24 flex-1 cursor-pointer items-center justify-center rounded-input border px-3 text-center text-base font-semibold transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring',
                selected ? 'border-transparent' : 'border-line bg-card text-foreground hover:bg-muted',
              )}
              style={selected ? { background: o.tone?.bg ?? 'var(--primary)', color: o.tone?.fg ?? 'var(--primary-foreground)' } : undefined}
            >
              <input
                type="radio"
                name={name}
                value={o.value}
                checked={selected}
                onChange={() => onChange(o.value)}
                className="sr-only"
              />
              {o.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
