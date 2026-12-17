// Formatting for the Portal. Times are always shown and entered in Vietnam time (UTC+7, no DST),
// whatever the device time zone, like the mobile app.

const VN_TZ = 'Asia/Ho_Chi_Minh';
const VN_OFFSET = '+07:00';

/** 2200000 → "2.200.000 ₫" (vi) or "₫2,200,000" (en). */
export function formatVnd(value: number, locale: string): string {
  return new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value);
}

/** Digits typed with or without separators → integer VND; `null` for empty; `NaN` for anything else. */
export function parseVnd(input: string): number | null {
  const trimmed = input.trim();
  if (trimmed === '') return null;
  const digits = trimmed.replace(/[.,\s\u20ab\u0111]/gi, '');
  return /^\d+$/.test(digits) ? Number(digits) : Number.NaN;
}

/** Group digits while typing: "2300000" → "2.300.000". */
export function groupDigits(input: string): string {
  const digits = input.replace(/\D/g, '');
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function vnParts(date: Date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: VN_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return { y: get('year'), m: get('month'), d: get('day'), h: get('hour'), min: get('minute') };
}

/** ISO time → "07:30 20/12/2026" in Vietnam time. */
export function formatVnDateTime(iso: string): string {
  const p = vnParts(new Date(iso));
  return `${p.h}:${p.min} ${p.d}/${p.m}/${p.y}`;
}

/** ISO time → value for `<input type="datetime-local">` in Vietnam time ("2026-12-20T07:30"). */
export function toVnInput(iso: string): string {
  const p = vnParts(new Date(iso));
  return `${p.y}-${p.m}-${p.d}T${p.h}:${p.min}`;
}

/** `<input type="datetime-local">` value read as Vietnam time → ISO with offset; `null` if empty or invalid. */
export function fromVnInput(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const iso = `${value}:00${VN_OFFSET}`;
  return Number.isNaN(new Date(iso).getTime()) ? null : iso;
}
