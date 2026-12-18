'use client';

import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

import { useApiError, type ApiFailure } from '@/components/portal/status/use-api-error';
import { Button } from '@/components/ui/button';
import { FormMessage } from '@/components/ui/form-message';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { apiFetch } from '@/lib/api/client';
import type { OpeningHours } from '@/lib/api/types';

import { WEEKDAY_KEYS } from './format-weekdays';
import {
  MAX_WINDOWS,
  buildBody,
  newRow,
  rowFieldOf,
  toRows,
  toggleWeekday,
  validateRows,
  type RowErrorKind,
  type RowErrors,
  type WindowKind,
  type WindowRow,
} from './time-windows';

const COLUMNS = ['weekdays', 'opensAt', 'closesAt'] as const;

const TEXT = {
  openingHours: { open: 'openOpening', title: 'openingTitle', description: 'openingDescription', saved: 'savedOpening' },
  intakeWindows: { open: 'openIntake', title: 'intakeTitle', description: 'intakeDescription', saved: 'savedIntake' },
} as const;

/**
 * "Edit" button of the opening hours or intake windows card, with a bottom sheet listing one row per window
 * (`PUT /partner/courses/{courseId}/time-windows`, FR-31). The API replaces both lists, so the list that is
 * not edited here is sent back as currently published.
 */
export function EditTimeWindows({
  courseId,
  kind,
  openingHours,
  intakeWindows,
}: {
  courseId: string;
  kind: WindowKind;
  openingHours: readonly OpeningHours[];
  intakeWindows: readonly OpeningHours[];
}) {
  const router = useRouter();
  const t = useTranslations('portal.course.edit');
  const tDay = useTranslations('portal.course.weekdays');
  const tForm = useTranslations('portal.form');
  const text = TEXT[kind];

  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<WindowRow[]>([]);
  const [errors, setErrors] = useState<RowErrors[]>([]);
  const [failure, setFailure] = useState<ApiFailure | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  // API errors under a row, e.g. `intakeWindows[1].closesAt`; anything else becomes the form message.
  const shownFields = rows.flatMap((_, i) => COLUMNS.map((c) => `${kind}[${i}].${c}`));
  const { onFailure, translate } = useApiError(shownFields);
  const api = translate(failure);
  const apiRowErrors: Record<string, string>[] = rows.map(() => ({}));
  for (const [field, message] of Object.entries(api.fields)) {
    const at = rowFieldOf(kind, field);
    if (at && apiRowErrors[at.index]) apiRowErrors[at.index][at.column] = message;
  }

  const kindText = (k: RowErrorKind) => t(`errors.${k === 'required' ? 'timeRequired' : k}`);
  const errorOf = (i: number, column: (typeof COLUMNS)[number]) => {
    const k = errors[i]?.[column];
    return k ? kindText(k) : (apiRowErrors[i]?.[column] ?? null);
  };

  function openSheet() {
    setRows(toRows(kind === 'openingHours' ? openingHours : intakeWindows));
    setErrors([]);
    setFailure(null);
    setSaved(false);
    setOpen(true);
  }

  function update(i: number, patch: Partial<WindowRow>, column: (typeof COLUMNS)[number]) {
    setRows((prev) => prev.map((r, j) => (j === i ? { ...r, ...patch } : r)));
    setFailure(null);
    if (errors[i]?.[column] || (column === 'opensAt' && errors[i]?.closesAt)) {
      setErrors((prev) => prev.map((e, j) => (j === i ? {} : e)));
    }
  }

  function remove(i: number) {
    setRows((prev) => prev.filter((_, j) => j !== i));
    setErrors((prev) => prev.filter((_, j) => j !== i));
    setFailure(null);
  }

  function add() {
    setRows((prev) => (prev.length >= MAX_WINDOWS ? prev : [...prev, newRow()]));
    setFailure(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (inFlight.current) return;
    setFailure(null);
    const { errors: next, list } = validateRows(rows);
    setErrors(next);
    if (!list) return;

    inFlight.current = true;
    setBusy(true);
    const body = buildBody(kind, list, { openingHours, intakeWindows });
    const r = await apiFetch(`/partner/courses/${courseId}/time-windows`, { method: 'PUT', body });
    inFlight.current = false;
    setBusy(false);
    if (r.ok) {
      setOpen(false);
      setSaved(true);
      router.refresh();
      return;
    }
    const f = { status: r.status, body: r.error };
    setFailure(f);
    onFailure(f);
  }

  return (
    <>
      <Button type="button" variant="outline" onClick={openSheet} aria-label={t(text.open)}>
        <Pencil aria-hidden />
        {t('open')}
      </Button>
      {saved ? <FormMessage kind="success">{t(text.saved)}</FormMessage> : null}

      <Sheet open={open} onOpenChange={(o) => !busy && setOpen(o)}>
        <SheetContent side="bottom" className="mx-auto max-h-[92dvh] w-full max-w-xl gap-0 overflow-y-auto rounded-t-card">
          <SheetHeader className="pr-14">
            <SheetTitle className="text-lg font-bold">{t(text.title)}</SheetTitle>
            <SheetDescription>{t(text.description)}</SheetDescription>
          </SheetHeader>

          <form onSubmit={submit} noValidate className="space-y-4 px-4 pb-6">
            {rows.length === 0 ? <p className="text-base text-muted-foreground">{t('emptyList')}</p> : null}

            <ol className="space-y-3">
              {rows.map((row, i) => {
                const n = i + 1;
                const dayError = errorOf(i, 'weekdays');
                const legendId = `${row.key}-days`;
                const dayErrorId = `${row.key}-days-error`;
                return (
                  <li key={row.key} className="space-y-3 rounded-card border border-line p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-base font-semibold">{t('window', { n })}</p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-lg"
                        onClick={() => remove(i)}
                        disabled={busy}
                        aria-label={t('removeWindow', { n })}
                      >
                        <Trash2 aria-hidden />
                      </Button>
                    </div>

                    <fieldset className="space-y-1.5" aria-describedby={dayError ? dayErrorId : undefined} disabled={busy}>
                      <legend id={legendId} className="text-sm font-semibold">
                        {t('weekdaysLegend')}
                      </legend>
                      <div className="grid grid-cols-7 gap-1">
                        {WEEKDAY_KEYS.map((key, d) => {
                          const day = d + 1;
                          const on = row.weekdays.includes(day);
                          return (
                            <button
                              key={key}
                              type="button"
                              aria-pressed={on}
                              aria-label={t(`weekdayNames.${key}`)}
                              onClick={() => update(i, { weekdays: toggleWeekday(row.weekdays, day) }, 'weekdays')}
                              className={
                                on
                                  ? 'min-h-11 rounded-input bg-primary text-sm font-semibold text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring'
                                  : 'min-h-11 rounded-input border border-line bg-card text-sm text-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring'
                              }
                            >
                              {tDay(key)}
                            </button>
                          );
                        })}
                      </div>
                      {dayError ? (
                        <p id={dayErrorId} className="text-sm font-medium text-danger">
                          {dayError}
                        </p>
                      ) : null}
                    </fieldset>

                    <div className="grid grid-cols-2 gap-3">
                      {(['opensAt', 'closesAt'] as const).map((column) => {
                        const id = `${row.key}-${column}`;
                        const error = errorOf(i, column);
                        return (
                          <div key={column} className="min-w-0 space-y-1.5">
                            <label htmlFor={id} className="text-sm font-semibold">
                              {t(column)}
                            </label>
                            <Input
                              id={id}
                              type="time"
                              name={`${kind}[${i}].${column}`}
                              value={row[column]}
                              onChange={(e) => update(i, { [column]: e.target.value }, column)}
                              disabled={busy}
                              aria-invalid={error ? true : undefined}
                              aria-describedby={error ? `${id}-error` : undefined}
                            />
                            {error ? (
                              <p id={`${id}-error`} className="text-sm font-medium text-danger">
                                {error}
                              </p>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  </li>
                );
              })}
            </ol>

            {rows.length < MAX_WINDOWS ? (
              <Button type="button" variant="outline" className="w-full" onClick={add} disabled={busy}>
                <Plus aria-hidden />
                {t('addWindow')}
              </Button>
            ) : (
              <p className="text-sm text-muted-foreground">{t('limit', { max: MAX_WINDOWS })}</p>
            )}

            {api.form ? <FormMessage kind="error">{api.form}</FormMessage> : null}

            <Button type="submit" size="lg" className="w-full" disabled={busy} aria-busy={busy}>
              {busy ? tForm('saving') : t('save')}
            </Button>
          </form>
        </SheetContent>
      </Sheet>
    </>
  );
}
