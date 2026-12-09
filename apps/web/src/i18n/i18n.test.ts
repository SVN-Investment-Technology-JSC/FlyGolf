import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

import en from '../../messages/en.json';
import vi from '../../messages/vi.json';
import { DEFAULT_LOCALE, resolveLocale } from './config';

type Json = string | number | boolean | null | Json[] | { [k: string]: Json };

function flat(node: Json, prefix = ''): [string, string][] {
  if (typeof node === 'string') return [[prefix, node]];
  if (Array.isArray(node)) return [[`${prefix}[]`, String(node.length)], ...node.flatMap((v, i) => flat(v, `${prefix}[${i}]`))];
  if (node && typeof node === 'object') return Object.entries(node).flatMap(([k, v]) => flat(v, prefix ? `${prefix}.${k}` : k));
  return [[prefix, String(node)]];
}

describe('file ngôn ngữ web (UI-17)', () => {
  const viMap = new Map(flat(vi as Json));
  const enMap = new Map(flat(en as Json));

  it('vi.json và en.json có cùng bộ khoá và cùng số phần tử mảng', () => {
    expect([...enMap.keys()].sort()).toEqual([...viMap.keys()].sort());
    const arrays = [...viMap].filter(([k]) => k.endsWith('[]'));
    expect(arrays.filter(([k, n]) => enMap.get(k) !== n).map(([k]) => k)).toEqual([]);
  });

  it('không có chuỗi rỗng', () => {
    expect([...viMap, ...enMap].filter(([, v]) => v.trim() === '').map(([k]) => k)).toEqual([]);
  });

  it('biến {x} và thẻ <x> giống nhau ở hai ngôn ngữ', () => {
    const marks = (s: string) => [...s.matchAll(/\{(\w+)\}|<(\w+)>/g)].map((m) => m[1] ?? `<${m[2]}>`).sort().join(',');
    expect([...viMap].filter(([k, v]) => marks(v) !== marks(enMap.get(k) ?? '')).map(([k]) => k)).toEqual([]);
  });

  it('mặc định tiếng Việt; cookie lạ cũng về tiếng Việt', () => {
    expect(DEFAULT_LOCALE).toBe('vi');
    expect(resolveLocale(undefined)).toBe('vi');
    expect(resolveLocale('fr')).toBe('vi');
    expect(resolveLocale('en')).toBe('en');
  });
});

// Không viết cứng chữ tiếng Việt trong code giao diện (0005). Bỏ qua chú thích và file test.
// Tên người của tài khoản dev giả là dữ liệu, không phải chữ giao diện.
const SRC = join(__dirname, '..');
const ALLOW = [/displayName: '/];
const VIETNAMESE = /[\u00C0-\u1EF9]/;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name: string) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.(ts|tsx)$/.test(name) && !/\.(test|d)\.tsx?$/.test(name) ? [full] : [];
  });
}

/** Bỏ chú thích `//`, `/* *\/` (kể cả `{/* *\/}` trong JSX), giữ nguyên chuỗi. */
function stripComments(code: string): string {
  let out = '';
  let quote: string | null = null;
  for (let i = 0; i < code.length; i++) {
    const c = code[i];
    const next = code[i + 1];
    if (quote) {
      out += c;
      if (c === '\\') out += code[++i] ?? '';
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '/' && next === '/') {
      while (i < code.length && code[i] !== '\n') i++;
      out += '\n';
      continue;
    }
    if (c === '/' && next === '*') {
      i += 2;
      while (i < code.length && !(code[i] === '*' && code[i + 1] === '/')) {
        if (code[i] === '\n') out += '\n';
        i++;
      }
      i++;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') quote = c;
    out += c;
  }
  return out;
}

describe('không viết cứng chữ giao diện web (UI-17)', () => {
  it('không còn chữ tiếng Việt ngoài messages/*.json', () => {
    const hits: string[] = [];
    for (const file of sourceFiles(SRC)) {
      const rel = relative(SRC, file).split('\\').join('/');
      stripComments(readFileSync(file, 'utf8'))
        .split('\n')
        .forEach((line, n) => {
          if (VIETNAMESE.test(line) && !ALLOW.some((a) => a.test(line))) hits.push(`${rel}:${n + 1}: ${line.trim()}`);
        });
    }
    expect(hits).toEqual([]);
  });

  it('bộ quét bắt được chuỗi viết cứng và bỏ qua chú thích', () => {
    expect(VIETNAMESE.test(stripComments(`const a = 'Đăng nhập'; // ghi chú`))).toBe(true);
    expect(VIETNAMESE.test(stripComments(`<p>{t('x')}</p> {/* chú thích */}`))).toBe(false);
  });
});
