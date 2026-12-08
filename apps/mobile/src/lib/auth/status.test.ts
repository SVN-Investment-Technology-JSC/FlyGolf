import type { Me } from '@flygolf/api-client';
import { describe, expect, it } from 'vitest';

import { statusOf } from './status';

const me = (roles: Me['roles'], profile: Me['profile']): Me => ({ id: 'u1', displayName: 'An', avatarUrl: null, roles, profile });

describe('statusOf', () => {
  it('chưa có người dùng là chưa đăng nhập', () => {
    expect(statusOf(null)).toBe('signedOut');
  });

  it('golfer chưa có hồ sơ phải qua màn hồ sơ lần đầu', () => {
    expect(statusOf(me(['golfer'], null))).toBe('onboarding');
    expect(statusOf(me(['golfer', 'partner'], null))).toBe('onboarding');
  });

  it('golfer có hồ sơ vào thẳng tab', () => {
    expect(statusOf(me(['golfer'], { areaId: null, region: null, handicap: null }))).toBe('signedIn');
  });

  it('tài khoản không có vai trò golfer không bị bắt điền hồ sơ (UI-25)', () => {
    expect(statusOf(me(['partner'], null))).toBe('signedIn');
    expect(statusOf(me(['admin_manager'], null))).toBe('signedIn');
  });
});
