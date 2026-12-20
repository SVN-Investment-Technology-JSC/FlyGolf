// Formatting for the Portal. Times are shown and entered in the viewer's time zone (the browser's zone,
// kept in a cookie so server rendering matches; see src/i18n/time-zone.ts). Money supports a few currencies;
// the API sends VND only for now (fields ending in `Vnd`).

export const CURRENCIES = ['VND', 'USD', 'CNY', 'KRW'] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Minor units shown per currency: VND and KRW have none in practice. */
const FRACTION_DIGITS: Record<Currency, number> = { VND: 0, USD: 2, CNY: 2, KRW: 0 };

/** 2200000 VND → "2.200.000 ₫" (vi) or "₫2,200,000" (en); 25 USD → "25,00 US$" (vi) or "$25.00" (en). */
export function formatMoney(value: number, locale: string, currency: Currency = 'VND'): string {
  const digits = FRACTION_DIGITS[currency];
  return new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'vi-VN', {
    style: 'currency',
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

/** Digits typed with or without separators → integer amount; `null` for empty; `NaN` for anything else. */
export function parseAmount(input: string): number | null {
  const trimmed = input.trim();
  if (trimmed === '') return null;
  const digits = trimmed.replace(/[.,\s\u20ab\u0111$\u00a5\u20a9]/gi, '');
  return /^\d+$/.test(digits) ? Number(digits) : Number.NaN;
}

/** Group digits while typing: "2300000" → "2.300.000". */
export function groupDigits(input: string): string {
  const digits = input.replace(/\D/g, '');
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function zonedParts(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return { y: get('year'), m: get('month'), d: get('day'), h: get('hour'), min: get('minute'), s: get('second') };
}

/** Offset of [timeZone] at [date], in minutes east of UTC (Asia/Ho_Chi_Minh → 420). */
function offsetMinutes(date: Date, timeZone: string): number {
  const p = zonedParts(date, timeZone);
  const asUtc = Date.UTC(+p.y, +p.m - 1, +p.d, +p.h, +p.min, +p.s);
  return Math.round((asUtc - Math.floor(date.getTime() / 1000) * 1000) / 60000);
}

function offsetText(minutes: number): string {
  const sign = minutes < 0 ? '-' : '+';
  const abs = Math.abs(minutes);
  return `${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`;
}

/** ISO time → "07:30 20/12/2026" in [timeZone]. */
export function formatDateTime(iso: string, timeZone: string): string {
  const p = zonedParts(new Date(iso), timeZone);
  return `${p.h}:${p.min} ${p.d}/${p.m}/${p.y}`;
}

/** ISO time → value for `<input type="datetime-local">` in [timeZone] ("2026-12-20T07:30"). */
export function toDateTimeInput(iso: string, timeZone: string): string {
  const p = zonedParts(new Date(iso), timeZone);
  return `${p.y}-${p.m}-${p.d}T${p.h}:${p.min}`;
}

/** `<input type="datetime-local">` value read in [timeZone] → ISO with that zone's offset; `null` if empty or invalid. */
export function fromDateTimeInput(value: string, timeZone: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!m) return null;
  const [, y, mo, d, h, min] = m.map(Number);
  const wall = Date.UTC(y, mo - 1, d, h, min);
  if (Number.isNaN(wall)) return null;
  // Two passes so a daylight-saving change between the guess and the answer is taken into account.
  let offset = offsetMinutes(new Date(wall), timeZone);
  offset = offsetMinutes(new Date(wall - offset * 60000), timeZone);
  const iso = `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:00${offsetText(offset)}`;
  // Reject values that do not exist (31/02, or a time skipped by daylight saving).
  return toDateTimeInput(iso, timeZone) === value ? iso : null;
}

/** "Asia/Seoul" → "GMT+9 (Asia/Seoul)", for hints next to times; the offset is the one in effect at [at]. */
export function formatTimeZone(timeZone: string, at: Date = new Date()): string {
  const name = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'shortOffset' })
    .formatToParts(at)
    .find((p) => p.type === 'timeZoneName')?.value;
  return name ? `${name} (${timeZone})` : timeZone;
}
