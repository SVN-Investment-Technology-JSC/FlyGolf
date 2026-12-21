// Pure editing helpers for opening hours and intake windows (`PUT /partner/courses/{courseId}/time-windows`).
// The API replaces both lists at once, so a form that edits one list sends the other one unchanged.
// Rules mirror apps/api courses `validateTimeWindowList`: at least one weekday 1..7 without repeats,
// HH:mm times, closing time after opening time, at most 20 windows per list.

import type { OpeningHours, TimeWindowsInput } from '@/lib/api/types';

export const MAX_WINDOWS = 20;
export type WindowKind = 'openingHours' | 'intakeWindows';

/** One editable row. `key` keeps React rows stable while rows are added and removed. */
export type WindowRow = { key: string; weekdays: number[]; opensAt: string; closesAt: string };
export type RowErrorKind = 'noWeekday' | 'required' | 'closesBeforeOpens';
export type RowErrors = Partial<Record<'weekdays' | 'opensAt' | 'closesAt', RowErrorKind>>;

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

let seq = 0;
const nextKey = () => `w${++seq}`;

export function toRows(windows: readonly OpeningHours[]): WindowRow[] {
  return windows.map((w) => ({ key: nextKey(), weekdays: [...w.weekdays], opensAt: w.opensAt, closesAt: w.closesAt }));
}

/** A new row starts on weekdays with typical golf course hours, so the common case needs few taps. */
export function newRow(): WindowRow {
  return { key: nextKey(), weekdays: [1, 2, 3, 4, 5], opensAt: '06:00', closesAt: '18:00' };
}

export function toggleWeekday(weekdays: readonly number[], day: number): number[] {
  return weekdays.includes(day) ? weekdays.filter((d) => d !== day) : [...weekdays, day].sort((a, b) => a - b);
}

/** Validates every row; `list` is set only when all rows are valid. An empty list is allowed (not provided). */
export function validateRows(rows: readonly WindowRow[]): { errors: RowErrors[]; list: OpeningHours[] | null } {
  const errors = rows.map((r) => {
    const e: RowErrors = {};
    if (r.weekdays.length === 0) e.weekdays = 'noWeekday';
    if (!TIME_RE.test(r.opensAt)) e.opensAt = 'required';
    if (!TIME_RE.test(r.closesAt)) e.closesAt = 'required';
    else if (!e.opensAt && r.closesAt <= r.opensAt) e.closesAt = 'closesBeforeOpens';
    return e;
  });
  if (rows.length > MAX_WINDOWS || errors.some((e) => Object.keys(e).length > 0)) return { errors, list: null };
  const list = rows.map((r) => ({
    weekdays: [...new Set(r.weekdays)].sort((a, b) => a - b),
    opensAt: r.opensAt,
    closesAt: r.closesAt,
  }));
  return { errors, list };
}

/** Full request body: the edited list plus the other list as currently published. */
export function buildBody(kind: WindowKind, edited: OpeningHours[], current: { openingHours: readonly OpeningHours[]; intakeWindows: readonly OpeningHours[] }): TimeWindowsInput {
  return {
    openingHours: kind === 'openingHours' ? edited : [...current.openingHours],
    intakeWindows: kind === 'intakeWindows' ? edited : [...current.intakeWindows],
  };
}

/**
 * Maps an API field such as `openingHours[2].closesAt` to the row index and column of the list being edited.
 * Fields of the other list or of the whole body return null and are shown as a form message.
 */
export function rowFieldOf(kind: WindowKind, field: string): { index: number; column: keyof RowErrors } | null {
  const m = /^(openingHours|intakeWindows)\[(\d+)\]\.(weekdays|opensAt|closesAt)$/.exec(field);
  if (!m || m[1] !== kind) return null;
  return { index: Number(m[2]), column: m[3] as keyof RowErrors };
}
