import { describe, expect, it } from 'vitest';

import { MAX_WINDOWS, buildBody, newRow, rowFieldOf, toRows, toggleWeekday, validateRows } from './time-windows';

const row = (weekdays: number[], opensAt: string, closesAt: string) => ({ key: 'k', weekdays, opensAt, closesAt });

describe('validateRows', () => {
  it('returns a sorted list without repeated days when every row is valid', () => {
    expect(validateRows([row([7, 6, 6], '05:30', '18:30')])).toEqual({
      errors: [{}],
      list: [{ weekdays: [6, 7], opensAt: '05:30', closesAt: '18:30' }],
    });
  });

  it('allows an empty list', () => {
    expect(validateRows([])).toEqual({ errors: [], list: [] });
  });

  it('needs a weekday and both times', () => {
    expect(validateRows([row([], '', '')]).errors).toEqual([{ weekdays: 'noWeekday', opensAt: 'required', closesAt: 'required' }]);
  });

  it('blocks a closing time at or before the opening time', () => {
    expect(validateRows([row([1], '18:00', '18:00')]).errors).toEqual([{ closesAt: 'closesBeforeOpens' }]);
    expect(validateRows([row([1], '18:00', '06:00')]).list).toBeNull();
  });

  it('blocks more than the API limit', () => {
    const rows = Array.from({ length: MAX_WINDOWS + 1 }, () => row([1], '06:00', '07:00'));
    expect(validateRows(rows).list).toBeNull();
  });
});

describe('row helpers', () => {
  it('toggles weekdays and keeps them sorted', () => {
    expect(toggleWeekday([1, 5], 3)).toEqual([1, 3, 5]);
    expect(toggleWeekday([1, 3, 5], 3)).toEqual([1, 5]);
  });

  it('gives rows unique keys', () => {
    const rows = toRows([{ weekdays: [1], opensAt: '06:00', closesAt: '18:00' }]);
    expect(rows[0].key).not.toBe(newRow().key);
    expect(rows[0]).toMatchObject({ weekdays: [1], opensAt: '06:00', closesAt: '18:00' });
  });
});

describe('buildBody', () => {
  const current = {
    openingHours: [{ weekdays: [1, 2, 3, 4, 5, 6, 7], opensAt: '06:00', closesAt: '21:30' }],
    intakeWindows: [{ weekdays: [1], opensAt: '08:00', closesAt: '17:00' }],
  };
  const edited = [{ weekdays: [6, 7], opensAt: '05:30', closesAt: '18:30' }];

  it('keeps the list that was not edited', () => {
    expect(buildBody('intakeWindows', edited, current)).toEqual({ openingHours: current.openingHours, intakeWindows: edited });
    expect(buildBody('openingHours', edited, current)).toEqual({ openingHours: edited, intakeWindows: current.intakeWindows });
  });
});

describe('rowFieldOf', () => {
  it('maps API fields of the edited list to rows', () => {
    expect(rowFieldOf('openingHours', 'openingHours[2].closesAt')).toEqual({ index: 2, column: 'closesAt' });
    expect(rowFieldOf('openingHours', 'intakeWindows[0].opensAt')).toBeNull();
    expect(rowFieldOf('openingHours', 'openingHours')).toBeNull();
  });
});
