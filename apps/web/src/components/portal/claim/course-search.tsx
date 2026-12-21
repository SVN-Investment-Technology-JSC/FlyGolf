'use client';

import { cn } from 'cn';
import { Check, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { apiFetch } from '@/lib/api/client';
import type { CourseSummary, Paged } from '@/lib/api/types';

/** The course chosen in the form. A claim sent again starts from the course of the rejected claim. */
export type CourseOption = { id: string; name: string; place: string };

const DEBOUNCE_MS = 300;

type SearchState =
  | { state: 'idle' }
  | { state: 'loading' }
  | { state: 'done'; items: CourseOption[] }
  | { state: 'error' };

const toOption = (c: CourseSummary): CourseOption => ({ id: c.id, name: c.name, place: c.address || `${c.area.name}, ${c.area.city}` });

/**
 * Course search for the claim form: typing waits 300 ms, then reads the public `GET /courses?q=`.
 * Results are a radio list so the choice is announced and works with arrow keys.
 */
export function CourseSearch({
  selected,
  onSelect,
  error,
  disabled,
}: {
  selected: CourseOption | null;
  onSelect: (course: CourseOption) => void;
  error?: string | null;
  disabled?: boolean;
}) {
  const t = useTranslations('portal.claim.form');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState<SearchState>({ state: 'idle' });
  const [attempt, setAttempt] = useState(0);
  const q = query.trim();

  useEffect(() => {
    if (q === '') return;
    let stale = false;
    const timer = setTimeout(async () => {
      setSearch({ state: 'loading' });
      const res = await apiFetch<Paged<CourseSummary>>(`/courses?q=${encodeURIComponent(q)}&pageSize=10`);
      // A newer query (or closing the form) wins over a slow answer.
      if (stale) return;
      setSearch(res.ok ? { state: 'done', items: res.data.items.map(toOption) } : { state: 'error' });
    }, DEBOUNCE_MS);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [q, attempt]);

  const shown: SearchState = q === '' ? { state: 'idle' } : search;

  return (
    <div className="space-y-3">
      <Field label={t('course')} hint={t('searchHint')} error={error}>
        {(control) => (
          <div className="relative">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground" />
            <Input
              {...control}
              type="search"
              inputMode="search"
              autoComplete="off"
              enterKeyHint="search"
              maxLength={100}
              className="pl-10"
              placeholder={t('searchPlaceholder')}
              value={query}
              disabled={disabled}
              onChange={(e) => setQuery(e.target.value)}
              // Enter in the search box must not send the whole form.
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.preventDefault();
              }}
            />
          </div>
        )}
      </Field>

      {selected ? (
        <p className="flex items-start gap-2 rounded-input bg-primary-soft px-3 py-2.5 text-sm font-semibold text-primary" aria-live="polite">
          <Check aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span className="min-w-0 break-words">{t('selected', { name: selected.name })}</span>
        </p>
      ) : null}

      <div aria-live="polite" aria-busy={shown.state === 'loading'}>
        {shown.state === 'loading' ? (
          <div className="space-y-2">
            <span className="sr-only">{t('searching')}</span>
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
          </div>
        ) : shown.state === 'error' ? (
          <div className="flex flex-wrap items-center gap-3 text-sm text-danger" role="alert">
            <span>{t('searchError')}</span>
            <Button type="button" variant="outline" onClick={() => setAttempt((n) => n + 1)}>
              {t('retrySearch')}
            </Button>
          </div>
        ) : shown.state === 'done' && shown.items.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('noResults')}</p>
        ) : shown.state === 'done' ? (
          <div role="radiogroup" aria-label={t('results')} className="space-y-2">
            {shown.items.map((c) => {
              const checked = selected?.id === c.id;
              return (
                <label
                  key={c.id}
                  className={cn(
                    'flex min-h-12 cursor-pointer items-start gap-3 rounded-input border px-3 py-2.5 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring/40',
                    checked ? 'border-primary bg-primary-soft' : 'border-line bg-card hover:bg-muted',
                  )}
                >
                  <input
                    type="radio"
                    name="courseId"
                    value={c.id}
                    checked={checked}
                    disabled={disabled}
                    onChange={() => onSelect(c)}
                    className="mt-1 size-4 shrink-0 accent-primary"
                  />
                  <span className="min-w-0">
                    <span className="block font-semibold break-words">{c.name}</span>
                    <span className="block text-sm break-words text-muted-foreground">{c.place}</span>
                  </span>
                </label>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}
