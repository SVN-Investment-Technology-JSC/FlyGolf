import { describe, expect, it } from 'vitest';

import type { PartnerClaim } from '@/lib/api/types';

import {
  MESSAGE_MAX,
  POSITION_MAX,
  canClaimAgain,
  claimSubmitError,
  claimSummary,
  sortClaims,
  toClaimBody,
  validateClaim,
} from './claim-logic';

function claim(id: string, courseId: string, status: PartnerClaim['status'], createdAt: string): PartnerClaim {
  return {
    id,
    status,
    applicant: { id: 'u1', displayName: 'A', phone: '0912345678', email: null },
    course: { id: courseId, name: `Course ${courseId}`, area: { id: 'a1', name: 'Area', city: 'City' }, contactPhone: null, partnerCount: 0 },
    positionAtCourse: 'Manager',
    message: null,
    rejectReason: null,
    createdAt,
    decidedAt: null,
    decidedBy: null,
  };
}

describe('validateClaim', () => {
  const ok = { courseId: 'c1', positionAtCourse: 'Manager', message: '' };

  it('hợp lệ khi đã chọn sân và có vị trí', () => {
    expect(validateClaim(ok)).toEqual({});
  });

  it('bắt chọn sân', () => {
    expect(validateClaim({ ...ok, courseId: null })).toEqual({ courseId: 'courseRequired' });
  });

  it('vị trí chỉ có khoảng trắng là rỗng', () => {
    expect(validateClaim({ ...ok, positionAtCourse: '   ' })).toEqual({ positionAtCourse: 'positionRequired' });
  });

  it('vị trí tối đa 120 ký tự sau khi cắt khoảng trắng', () => {
    expect(validateClaim({ ...ok, positionAtCourse: ` ${'a'.repeat(POSITION_MAX)} ` })).toEqual({});
    expect(validateClaim({ ...ok, positionAtCourse: 'a'.repeat(POSITION_MAX + 1) })).toEqual({ positionAtCourse: 'tooLong' });
  });

  it('lời nhắn tối đa 500 ký tự', () => {
    expect(validateClaim({ ...ok, message: 'a'.repeat(MESSAGE_MAX) })).toEqual({});
    expect(validateClaim({ ...ok, message: 'a'.repeat(MESSAGE_MAX + 1) })).toEqual({ message: 'tooLong' });
  });
});

describe('toClaimBody', () => {
  it('cắt khoảng trắng, lời nhắn rỗng gửi null', () => {
    expect(toClaimBody({ courseId: 'c1', positionAtCourse: ' Manager ', message: '  ' })).toEqual({
      courseId: 'c1',
      positionAtCourse: 'Manager',
      message: null,
    });
    expect(toClaimBody({ courseId: 'c1', positionAtCourse: 'M', message: ' Hi ' }).message).toBe('Hi');
  });
});

describe('claimSubmitError', () => {
  it('đổi lỗi API sang câu riêng cho yêu cầu nhận sân', () => {
    expect(claimSubmitError(409, 'ALREADY_REQUESTED')).toBe('alreadyPending');
    expect(claimSubmitError(409, 'INVALID_STATE')).toBe('alreadyManaging');
    expect(claimSubmitError(404, 'NOT_FOUND')).toBe('courseGone');
    expect(claimSubmitError(404, undefined)).toBe('courseGone');
  });

  it('lỗi khác dùng câu lỗi chung', () => {
    expect(claimSubmitError(0, undefined)).toBeNull();
    expect(claimSubmitError(422, 'VALIDATION_FAILED')).toBeNull();
    expect(claimSubmitError(409, 'OTHER')).toBeNull();
    expect(claimSubmitError(500, 'INTERNAL_ERROR')).toBeNull();
  });
});

describe('danh sách yêu cầu', () => {
  const rejected = claim('1', 'c1', 'rejected', '2026-12-10T01:00:00Z');
  const pending = claim('2', 'c2', 'pending', '2026-12-12T01:00:00Z');
  const verified = claim('3', 'c3', 'verified', '2026-12-11T01:00:00Z');

  it('mới nhất ở trên', () => {
    expect(sortClaims([rejected, pending, verified]).map((c) => c.id)).toEqual(['2', '3', '1']);
  });

  it('tóm tắt có yêu cầu đang chờ và đã xác minh', () => {
    expect(claimSummary([rejected])).toEqual({ hasPending: false, hasVerified: false });
    expect(claimSummary([rejected, pending, verified])).toEqual({ hasPending: true, hasVerified: true });
  });

  it('bị từ chối thì gửi lại được, trừ khi sân đó đang có yêu cầu chờ hoặc đã xác minh', () => {
    expect(canClaimAgain([rejected], rejected)).toBe(true);
    expect(canClaimAgain([rejected, claim('4', 'c1', 'pending', '2026-12-13T01:00:00Z')], rejected)).toBe(false);
    expect(canClaimAgain([rejected, claim('5', 'c1', 'verified', '2026-12-13T01:00:00Z')], rejected)).toBe(false);
    expect(canClaimAgain([pending], pending)).toBe(false);
  });
});
