// Times follow the viewer's time zone (PR #40 review): the browser reports it and a cookie carries it to
// server rendering. Before the first visit sets the cookie, or for an unknown value, Vietnam time is used,
// since every course is in Vietnam for now.
export const TIME_ZONE_COOKIE = 'fg_tz';
export const DEFAULT_TIME_ZONE = 'Asia/Ho_Chi_Minh';

export function isTimeZone(value: unknown): value is string {
  if (typeof value !== 'string' || value === '' || value.length > 64) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** Missing cookie or unknown zone falls back to Vietnam time. */
export function resolveTimeZone(value: string | null | undefined): string {
  return isTimeZone(value) ? value : DEFAULT_TIME_ZONE;
}
