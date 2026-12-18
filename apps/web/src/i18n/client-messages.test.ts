/// <reference types="node" />
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import en from '../../messages/en.json';
import vi from '../../messages/vi.json';
import { CLIENT_KEYS, PORTAL_CLIENT_KEYS, pickMessages } from './client-messages';

const has = (tree: unknown, path: string) =>
  path.split('.').reduce<unknown>((n, k) => (n && typeof n === 'object' ? (n as Record<string, unknown>)[k] : undefined), tree) !== undefined;

describe('chữ gửi xuống trình duyệt (0004-N2)', () => {
  it('mọi khoá trong CLIENT_KEYS có ở cả hai ngôn ngữ', () => {
    expect([...CLIENT_KEYS, ...PORTAL_CLIENT_KEYS].filter((k) => !has(vi, k) || !has(en, k))).toEqual([]);
  });

  it('không gửi chữ các màn Portal/Admin, menu, câu gợi ý dev', () => {
    const json = JSON.stringify(pickMessages(vi));
    for (const leak of ['Tab Đang chờ', 'Danh sách chờ xác minh', 'Xác minh đối tác', 'Danh mục sân', '0900000002', 'là golfer']) {
      expect(json).not.toContain(leak);
    }
    expect(Object.keys(pickMessages(vi)).sort()).toEqual(['common', 'errors', 'language', 'login', 'pageError', 'shell']);
  });

  it('chữ Portal chỉ gửi ở trang Portal', () => {
    expect(Object.keys(pickMessages(vi, PORTAL_CLIENT_KEYS))).toEqual(['portal']);
    expect(PORTAL_CLIENT_KEYS.every((k) => k.startsWith('portal.'))).toBe(true);
  });

  it('khoá mà component client gọi đều có trong bộ gửi xuống', () => {
    const picked = pickMessages(vi, [...CLIENT_KEYS, ...PORTAL_CLIENT_KEYS]);
    const missing: string[] = [];
    const walk = (dir: string): string[] =>
      readdirSync(dir).flatMap((n: string) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]));
    for (const file of walk(join(__dirname, '..')).filter((f) => /\.tsx$/.test(f))) {
      const code = readFileSync(file, 'utf8');
      if (!/^['"]use client['"]/.test(code)) continue;
      const ns = /useTranslations\(['"]([\w.]+)['"]\)/.exec(code)?.[1];
      for (const m of code.matchAll(/\bt\(['"]([\w.]+)['"]/g)) {
        const key = ns && !/useTranslations\(\)/.test(code) ? `${ns}.${m[1]}` : m[1];
        if (!has(picked, key)) missing.push(`${file.split('/src/')[1]}: ${key}`);
      }
    }
    expect(missing).toEqual([]);
  });
});
