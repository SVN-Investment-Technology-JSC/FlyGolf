'use client';

import { ChevronDown } from 'lucide-react';
import { useId, useRef, useTransition } from 'react';

import { selectCourse } from '@/lib/portal/actions';

/** Native select: works with the phone's own picker and screen readers. Changing it saves the choice and reloads the page data. */
export function CourseSelect({
  label,
  currentId,
  options,
}: {
  label: string;
  currentId: string;
  options: { id: string; name: string }[];
}) {
  const form = useRef<HTMLFormElement>(null);
  const [pending, start] = useTransition();
  // The picker is rendered twice (phone row and top bar), so each copy needs its own id.
  const id = useId();

  return (
    <form ref={form} action={(fd) => start(() => selectCourse(fd))} className="relative w-full min-w-0 sm:w-64">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        name="courseId"
        defaultValue={currentId}
        disabled={pending}
        aria-busy={pending}
        onChange={() => form.current?.requestSubmit()}
        className="h-11 w-full appearance-none truncate rounded-input border border-line bg-card py-2 pr-9 pl-3 text-base font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
      >
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2" />
    </form>
  );
}
