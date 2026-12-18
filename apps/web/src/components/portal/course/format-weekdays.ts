// Pure formatting for opening hours and intake windows. Weekdays follow the contract: 1 = Monday … 7 = Sunday.

export const WEEKDAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export type WeekdayKey = (typeof WEEKDAY_KEYS)[number];

/** Translates a weekday key into its short name (vi: T2…CN, en: Mon…Sun). */
export type WeekdayLabel = (key: WeekdayKey) => string;

/**
 * Groups consecutive days: [1,2,3,4,5] → "Mon–Fri", [6,7] → "Sat, Sun", [1,3,5] → "Mon, Wed, Fri".
 * Runs of three or more days become a range; shorter runs are listed. Input may be unsorted or repeated;
 * values outside 1..7 are ignored. Returns an empty string when no valid day is left.
 */
export function formatWeekdays(weekdays: readonly number[], t: WeekdayLabel): string {
  const days = [...new Set(weekdays)].filter((d) => Number.isInteger(d) && d >= 1 && d <= 7).sort((a, b) => a - b);
  const label = (d: number) => t(WEEKDAY_KEYS[d - 1]);

  const runs: number[][] = [];
  for (const d of days) {
    const last = runs.at(-1);
    if (last && d === last[last.length - 1] + 1) last.push(d);
    else runs.push([d]);
  }

  return runs
    .map((run) => (run.length >= 3 ? `${label(run[0])}–${label(run[run.length - 1])}` : run.map(label).join(', ')))
    .join(', ');
}

/** One line per window: "Mon–Fri · 06:00–18:00". */
export function formatWindow(window: { weekdays: readonly number[]; opensAt: string; closesAt: string }, t: WeekdayLabel): string {
  const days = formatWeekdays(window.weekdays, t);
  const hours = `${window.opensAt}–${window.closesAt}`;
  return days ? `${days} · ${hours}` : hours;
}
