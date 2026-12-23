// Pure helpers for the Portal course request page (T17, wireframe S7): tabs, paging, tee time parts and the
// checks of the reject, propose-time and revoke forms. Limits mirror apps/api/src/course-requests/course-requests.service.ts;
// the API checks again.
import type { PartnerCourseRequest } from '@/lib/api/types';
// Relative import: vitest has no '@/' alias.
import { fromDateTimeInput } from '../../../lib/format';

export const REQUEST_TABS = ['pending', 'proposed', 'done'] as const;
export type RequestTab = (typeof REQUEST_TABS)[number];

/** `status` query value of `GET /partner/course-requests` for each tab. */
export const TAB_STATUSES: Record<RequestTab, string> = {
  pending: 'pending',
  proposed: 'change_requested',
  done: 'confirmed,rejected,cancelled',
};

export const PAGE_SIZE = 20;
/** "Show more" loads at most this many pages (200 requests); older ones are rarely needed on a phone. */
export const MAX_PAGES = 10;

type QueryValue = string | string[] | undefined;
const first = (v: QueryValue) => (Array.isArray(v) ? v[0] : v);

/** `?tab=` → tab; anything unknown falls back to the pending tab. */
export function parseTab(value: QueryValue): RequestTab {
  const v = first(value);
  return (REQUEST_TABS as readonly string[]).includes(v ?? '') ? (v as RequestTab) : 'pending';
}

/** `?page=` → number of pages shown (1..MAX_PAGES). */
export function parsePage(value: QueryValue): number {
  const n = Number(first(value));
  return Number.isInteger(n) && n >= 1 ? Math.min(n, MAX_PAGES) : 1;
}

/** API path for one page of a tab of one course. */
export function listPath(courseId: string, tab: RequestTab, page: number, pageSize = PAGE_SIZE): string {
  const q = new URLSearchParams({ courseId, status: TAB_STATUSES[tab], page: String(page), pageSize: String(pageSize) });
  return `/partner/course-requests?${q.toString()}`;
}

/** Page URL of a tab; page 1 is left out so the default URL stays short. */
export function tabHref(tab: RequestTab, page = 1): string {
  const q = new URLSearchParams();
  if (tab !== 'pending') q.set('tab', tab);
  if (page > 1) q.set('page', String(page));
  const s = q.toString();
  return s ? `/portal/requests?${s}` : '/portal/requests';
}

/** Joins consecutive pages; a request that moved between two reads is kept once. */
export function mergePages(pages: PartnerCourseRequest[][]): PartnerCourseRequest[] {
  const seen = new Set<string>();
  return pages.flat().filter((r) => (seen.has(r.id) ? false : (seen.add(r.id), true)));
}

/** A confirmation can be revoked while the Flight has not been played or cancelled. */
export function canRevoke(r: Pick<PartnerCourseRequest, 'status' | 'flight'>): boolean {
  return r.status === 'confirmed' && r.flight.status !== 'completed' && r.flight.status !== 'cancelled';
}

const WEEKDAYS = { Mon: 'mon', Tue: 'tue', Wed: 'wed', Thu: 'thu', Fri: 'fri', Sat: 'sat', Sun: 'sun' } as const;
export type WeekdayKey = (typeof WEEKDAYS)[keyof typeof WEEKDAYS];

/** ISO time → weekday key, "06/12/2026" and "06:30" in [timeZone] (the viewer's), whatever the machine time zone. */
export function teeTimeParts(iso: string, timeZone: string): { weekday: WeekdayKey; date: string; time: string } {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    weekday: 'short',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return {
    weekday: WEEKDAYS[get('weekday') as keyof typeof WEEKDAYS],
    date: `${get('day')}/${get('month')}/${get('year')}`,
    time: `${get('hour')}:${get('minute')}`,
  };
}

// ---------------------------------------------------------------------------------------------------------
// Forms

export const REASON_MAX = 300;
export const PARTNER_NOTE_MAX = 300;

/** Error kinds; each form maps them to a text key. */
export type ErrorKind = 'required' | 'tooLong' | 'invalid' | 'sameTime' | 'past';

export const REJECT_PRESETS = ['full', 'maintenance', 'tournament', 'other'] as const;
export type RejectPreset = (typeof REJECT_PRESETS)[number];

/** Room left for the extra text: the reason is "<preset label>. <extra>", or only the extra text for "Other". */
export function rejectExtraMax(preset: RejectPreset | null, presetLabel: string): number {
  return preset && preset !== 'other' ? REASON_MAX - presetLabel.length - 2 : REASON_MAX;
}

/**
 * Reject reason sent to the Host. A preset gives its label, plus ". " and the extra text when given.
 * "Other" has no useful label for the Host, so its extra text is required and sent alone.
 */
export function validateReject(
  preset: RejectPreset | null,
  presetLabel: string,
  extra: string,
): { errors: Partial<Record<'preset' | 'extra', ErrorKind>>; body: { reason: string } | null } {
  const text = extra.trim();
  if (!preset) return { errors: { preset: 'required' }, body: null };
  if (preset === 'other' && !text) return { errors: { extra: 'required' }, body: null };
  if (text.length > rejectExtraMax(preset, presetLabel)) return { errors: { extra: 'tooLong' }, body: null };
  const reason = preset === 'other' ? text : text ? `${presetLabel}. ${text}` : presetLabel;
  return { errors: {}, body: { reason } };
}

export type ProposeField = 'proposedTeeTime' | 'partnerNote';
export const PROPOSE_FIELDS: readonly ProposeField[] = ['proposedTeeTime', 'partnerNote'];

/**
 * New tee time (a `datetime-local` value read in [timeZone], the viewer's) must be valid, in the future and different from
 * the requested time. The note is optional; an empty note is left out of the body.
 */
export function validatePropose(
  values: { proposedTeeTime: string; partnerNote: string },
  requestedTeeTime: string,
  now: number,
  timeZone: string,
): { errors: Partial<Record<ProposeField, ErrorKind>>; body: { proposedTeeTime: string; partnerNote?: string } | null } {
  const errors: Partial<Record<ProposeField, ErrorKind>> = {};
  const iso = values.proposedTeeTime ? fromDateTimeInput(values.proposedTeeTime, timeZone) : null;
  if (!values.proposedTeeTime) errors.proposedTeeTime = 'required';
  else if (!iso) errors.proposedTeeTime = 'invalid';
  else if (new Date(iso).getTime() === new Date(requestedTeeTime).getTime()) errors.proposedTeeTime = 'sameTime';
  else if (new Date(iso).getTime() <= now) errors.proposedTeeTime = 'past';

  const note = values.partnerNote.trim();
  if (note.length > PARTNER_NOTE_MAX) errors.partnerNote = 'tooLong';

  if (Object.keys(errors).length || !iso) return { errors, body: null };
  return { errors, body: note ? { proposedTeeTime: iso, partnerNote: note } : { proposedTeeTime: iso } };
}

export function validateRevoke(reason: string): { errors: Partial<Record<'reason', ErrorKind>>; body: { reason: string } | null } {
  const text = reason.trim();
  if (!text) return { errors: { reason: 'required' }, body: null };
  if (text.length > REASON_MAX) return { errors: { reason: 'tooLong' }, body: null };
  return { errors: {}, body: { reason: text } };
}
