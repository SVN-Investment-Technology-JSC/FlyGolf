import { describe, expect, it } from 'vitest';

import { DEFAULT_TIME_ZONE, isTimeZone, resolveTimeZone } from './time-zone';

describe('múi giờ từ cookie', () => {
  it('nhận múi giờ IANA hợp lệ', () => {
    expect(resolveTimeZone('Asia/Seoul')).toBe('Asia/Seoul');
    expect(resolveTimeZone('America/New_York')).toBe('America/New_York');
    expect(isTimeZone('UTC')).toBe(true);
  });

  it('thiếu hoặc sai thì dùng giờ Việt Nam', () => {
    expect(resolveTimeZone(undefined)).toBe(DEFAULT_TIME_ZONE);
    expect(resolveTimeZone('')).toBe(DEFAULT_TIME_ZONE);
    expect(resolveTimeZone('Mars/Olympus')).toBe(DEFAULT_TIME_ZONE);
    expect(resolveTimeZone('x'.repeat(80))).toBe(DEFAULT_TIME_ZONE);
  });
});
