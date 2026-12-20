// Client-side checks for the course status and maintenance notice forms.
// Limits mirror apps/api/src/courses/courses.service.ts (updateOperatingStatus, createNotice); the API checks again.
import type { CourseOperatingStatus, CreateNoticeInput, UpdateCourseStatusInput } from '@/lib/api/types';
// Relative import: vitest has no '@/' alias.
import { fromDateTimeInput } from '../../../lib/format';

export const STATUS_NOTE_MAX = 500;
export const NOTICE_TITLE_MAX = 150;
export const NOTICE_MESSAGE_MAX = 1000;

/** Error kinds; the form maps each one to a text key. */
export type FieldErrorKind = 'required' | 'tooLong' | 'invalid' | 'endBeforeStart';

export type StatusErrors = Partial<Record<'statusNote', FieldErrorKind>>;

/** A note is expected when the course is limited or closed, so golfers know why (FR-13). */
export function noteRequired(status: CourseOperatingStatus): boolean {
  return status === 'limited' || status === 'closed';
}

export function validateStatus(
  status: CourseOperatingStatus,
  note: string,
): { errors: StatusErrors; body: UpdateCourseStatusInput | null } {
  const trimmed = note.trim();
  const errors: StatusErrors = {};
  if (trimmed.length > STATUS_NOTE_MAX) errors.statusNote = 'tooLong';
  else if (!trimmed && noteRequired(status)) errors.statusNote = 'required';
  if (Object.keys(errors).length) return { errors, body: null };
  return { errors, body: { operatingStatus: status, statusNote: trimmed || null } };
}

/** Raw form values; times are `<input type="datetime-local">` values read in the viewer's time zone. */
export type NoticeValues = { title: string; message: string; startsAt: string; endsAt: string };
export type NoticeField = keyof NoticeValues;
export type NoticeErrors = Partial<Record<NoticeField, FieldErrorKind>>;

export const NOTICE_FIELDS: readonly NoticeField[] = ['title', 'message', 'startsAt', 'endsAt'];

export function validateNotice(
  v: NoticeValues,
  timeZone: string,
): { errors: NoticeErrors; body: CreateNoticeInput | null } {
  const errors: NoticeErrors = {};
  const title = v.title.trim();
  const message = v.message.trim();

  if (!title) errors.title = 'required';
  else if (title.length > NOTICE_TITLE_MAX) errors.title = 'tooLong';

  if (!message) errors.message = 'required';
  else if (message.length > NOTICE_MESSAGE_MAX) errors.message = 'tooLong';

  const startsAt = v.startsAt ? fromDateTimeInput(v.startsAt, timeZone) : null;
  if (!v.startsAt) errors.startsAt = 'required';
  else if (!startsAt) errors.startsAt = 'invalid';

  let endsAt: string | null = null;
  if (v.endsAt) {
    endsAt = fromDateTimeInput(v.endsAt, timeZone);
    if (!endsAt) errors.endsAt = 'invalid';
    else if (startsAt && new Date(endsAt).getTime() < new Date(startsAt).getTime()) errors.endsAt = 'endBeforeStart';
  }

  if (Object.keys(errors).length || !startsAt) return { errors, body: null };
  return { errors, body: { title, message, startsAt, endsAt } };
}
