import { describe, expect, it } from 'vitest';

import { assetUrl } from './url';

describe('assetUrl (BE-11)', () => {
  const api = 'http://192.168.1.5:8080/api/v1';

  it('ghép host của API vào đường dẫn tương đối', () => {
    expect(assetUrl('/api/v1/uploads/avatars/a.png', api)).toBe('http://192.168.1.5:8080/api/v1/uploads/avatars/a.png');
    expect(assetUrl('/api/v1/uploads/avatars/a.png', 'https://staging.example.vn/api/v1')).toBe(
      'https://staging.example.vn/api/v1/uploads/avatars/a.png',
    );
  });

  it('giữ nguyên URL tuyệt đối', () => {
    expect(assetUrl('https://cdn.example.vn/a.png', api)).toBe('https://cdn.example.vn/a.png');
  });

  it('không có ảnh thì trả null', () => {
    expect(assetUrl(null, api)).toBeNull();
    expect(assetUrl('', api)).toBeNull();
    expect(assetUrl(undefined, api)).toBeNull();
  });
});
