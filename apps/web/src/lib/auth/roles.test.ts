import { describe, expect, it } from 'vitest';

import { canAccess, canManageCourses, homeFor, isRole, roleFor, safeNext } from './roles';

describe('canAccess', () => {
  it('cho đúng vai trò vào đúng khu vực', () => {
    expect(canAccess(['partner'], 'portal')).toBe(true);
    expect(canAccess(['admin_manager'], 'admin')).toBe(true);
    expect(canAccess(['admin_operator'], 'admin')).toBe(true);
    expect(canAccess(['golfer', 'partner'], 'portal')).toBe(true);
    // A golfer enters the Portal only to claim a course (T15).
    expect(canAccess(['golfer'], 'portal')).toBe(true);
  });

  it('chặn sai vai trò', () => {
    expect(canAccess(['golfer'], 'admin')).toBe(false);
    expect(canAccess(['admin_manager'], 'portal')).toBe(false);
    expect(canAccess(['admin_operator'], 'portal')).toBe(false);
    expect(canAccess(['partner'], 'admin')).toBe(false);
    expect(canAccess([], 'portal')).toBe(false);
    expect(canAccess([], 'admin')).toBe(false);
  });
});

describe('homeFor', () => {
  it('trả trang mặc định theo vai trò', () => {
    expect(homeFor(['partner'])).toBe('/portal/requests');
    expect(homeFor(['admin_operator'])).toBe('/admin/partners');
    expect(homeFor(['partner', 'admin_manager'])).toBe('/admin/partners');
    expect(homeFor(['golfer'])).toBe('/portal/claim');
    expect(homeFor(['golfer', 'partner'])).toBe('/portal/requests');
    expect(homeFor([])).toBeNull();
  });
});

describe('roleFor', () => {
  it('lấy nhãn vai trò theo khu vực', () => {
    expect(roleFor(['admin_manager'], 'admin')).toBe('admin_manager');
    expect(roleFor(['admin_operator'], 'admin')).toBe('admin_operator');
    expect(roleFor(['golfer', 'partner'], 'portal')).toBe('partner');
    expect(roleFor(['partner', 'golfer'], 'portal')).toBe('partner');
    expect(roleFor(['golfer'], 'portal')).toBe('golfer');
    expect(roleFor(['admin_manager'], 'portal')).toBeNull();
  });
});

describe('canManageCourses', () => {
  it('chỉ đối tác mới vào trang quản lý sân', () => {
    expect(canManageCourses(['partner'])).toBe(true);
    expect(canManageCourses(['golfer', 'partner'])).toBe(true);
    expect(canManageCourses(['golfer'])).toBe(false);
    expect(canManageCourses(['admin_manager'])).toBe(false);
  });
});

describe('isRole', () => {
  it('chỉ nhận vai trò trong hợp đồng', () => {
    expect(isRole('partner')).toBe(true);
    expect(isRole('admin')).toBe(false);
    expect(isRole('')).toBe(false);
    expect(isRole(undefined)).toBe(false);
  });
});

describe('safeNext', () => {
  it('nhận đường dẫn trong site', () => {
    expect(safeNext('/portal/requests')).toBe('/portal/requests');
    expect(safeNext('/admin?x=1')).toBe('/admin?x=1');
  });

  it('chặn open redirect và giá trị rỗng', () => {
    for (const bad of [
      '//evil.com',
      'https://evil.com',
      '/\\evil.com',
      '/\tevil.com',
      '/%0a/evil.com'.replace('%0a', '\n'),
      'javascript:alert(1)',
      'portal',
      '',
      null,
      undefined,
    ]) {
      expect(safeNext(bad)).toBeNull();
    }
  });
});
