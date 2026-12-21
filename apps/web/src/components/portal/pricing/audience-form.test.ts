import { describe, expect, it } from 'vitest';

import type { AudienceConfig } from '@/lib/api/types';

import { TEXT_MAX, toFormValues, validateAudienceForm, type AudienceFormValues } from './audience-form';

const base: AudienceFormValues = {
  minPlayers: '2',
  maxPlayers: '4',
  referencePricePerPersonVnd: '1.500.000',
  eligibilityText: '  Handicap dưới 36  ',
  cancellationPolicyText: '',
};

const config: AudienceConfig = {
  audience: 'single_join',
  minPlayers: 1,
  maxPlayers: 4,
  eligibilityText: null,
  referencePricePerPersonVnd: 2300000,
  cancellationPolicyText: 'Huỷ trước 24 giờ',
  updatedAt: '2026-12-17T03:00:00Z',
  source: 'platform_default',
};

describe('toFormValues', () => {
  it('đổi cấu hình hiện tại thành chuỗi, giá có dấu chấm', () => {
    expect(toFormValues(config)).toEqual({
      minPlayers: '1',
      maxPlayers: '4',
      referencePricePerPersonVnd: '2.300.000',
      eligibilityText: '',
      cancellationPolicyText: 'Huỷ trước 24 giờ',
    });
  });

  it('không có cấu hình (sân chưa đăng) thì để trống', () => {
    expect(toFormValues(null)).toEqual({
      minPlayers: '',
      maxPlayers: '',
      referencePricePerPersonVnd: '',
      eligibilityText: '',
      cancellationPolicyText: '',
    });
  });

  it('giá 0 vẫn hiện là 0, giá null để trống', () => {
    expect(toFormValues({ ...config, referencePricePerPersonVnd: 0 }).referencePricePerPersonVnd).toBe('0');
    expect(toFormValues({ ...config, referencePricePerPersonVnd: null }).referencePricePerPersonVnd).toBe('');
  });
});

describe('validateAudienceForm', () => {
  it('hợp lệ: gửi đủ mọi trường, chữ được cắt khoảng trắng, chữ rỗng thành null', () => {
    expect(validateAudienceForm(base)).toEqual({
      ok: true,
      input: {
        minPlayers: 2,
        maxPlayers: 4,
        referencePricePerPersonVnd: 1500000,
        eligibilityText: 'Handicap dưới 36',
        cancellationPolicyText: null,
      },
    });
  });

  it('giá trống là không có giá; giá 0 hợp lệ', () => {
    const empty = validateAudienceForm({ ...base, referencePricePerPersonVnd: '' });
    expect(empty.ok && empty.input.referencePricePerPersonVnd).toBeNull();
    const zero = validateAudienceForm({ ...base, referencePricePerPersonVnd: '0' });
    expect(zero.ok && zero.input.referencePricePerPersonVnd).toBe(0);
  });

  it('min = max hợp lệ; không giới hạn trên ở client', () => {
    expect(validateAudienceForm({ ...base, minPlayers: '4', maxPlayers: '4' }).ok).toBe(true);
    expect(validateAudienceForm({ ...base, minPlayers: '1', maxPlayers: '12' }).ok).toBe(true);
  });

  it('số người bỏ trống', () => {
    expect(validateAudienceForm({ ...base, minPlayers: ' ', maxPlayers: '' })).toEqual({
      ok: false,
      errors: { minPlayers: 'required', maxPlayers: 'required' },
    });
  });

  it('số người không phải số nguyên', () => {
    expect(validateAudienceForm({ ...base, minPlayers: '2.5', maxPlayers: 'abc' })).toEqual({
      ok: false,
      errors: { minPlayers: 'integer', maxPlayers: 'integer' },
    });
  });

  it('số người nhỏ hơn 1', () => {
    expect(validateAudienceForm({ ...base, minPlayers: '0', maxPlayers: '-2' })).toEqual({
      ok: false,
      errors: { minPlayers: 'minAtLeastOne', maxPlayers: 'minAtLeastOne' },
    });
  });

  it('tối đa nhỏ hơn tối thiểu: lỗi ở ô tối đa', () => {
    expect(validateAudienceForm({ ...base, minPlayers: '4', maxPlayers: '3' })).toEqual({
      ok: false,
      errors: { maxPlayers: 'maxBelowMin' },
    });
  });

  it('giá không phải số nguyên không âm', () => {
    for (const p of ['-5', '1,5a', 'abc']) {
      expect(validateAudienceForm({ ...base, referencePricePerPersonVnd: p })).toEqual({
        ok: false,
        errors: { referencePricePerPersonVnd: 'price' },
      });
    }
  });

  it('chữ quá dài (tính sau khi cắt khoảng trắng)', () => {
    const long = 'a'.repeat(TEXT_MAX + 1);
    expect(validateAudienceForm({ ...base, eligibilityText: long, cancellationPolicyText: long })).toEqual({
      ok: false,
      errors: { eligibilityText: 'tooLong', cancellationPolicyText: 'tooLong' },
    });
    expect(validateAudienceForm({ ...base, eligibilityText: ` ${'a'.repeat(TEXT_MAX)} ` }).ok).toBe(true);
  });
});
