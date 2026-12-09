/// <reference types="node" />
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

import en from './locales/en.json';
import vi from './locales/vi.json';
import i18n, { DEFAULT_LANGUAGE, isLanguage } from './i18n';

type Json = string | number | boolean | null | Json[] | { [k: string]: Json };

/** Danh sách đường dẫn khoá; mảng tính cả độ dài để hai bản dịch có cùng số đoạn. */
function keyPaths(node: Json, prefix = ''): string[] {
  if (Array.isArray(node)) return [`${prefix}[${node.length}]`, ...node.flatMap((v, i) => keyPaths(v, `${prefix}[${i}]`))];
  if (node && typeof node === 'object') return Object.entries(node).flatMap(([k, v]) => keyPaths(v, prefix ? `${prefix}.${k}` : k));
  return [prefix];
}

function emptyStrings(node: Json, prefix = ''): string[] {
  if (typeof node === 'string') return node.trim() === '' ? [prefix] : [];
  if (Array.isArray(node)) return node.flatMap((v, i) => emptyStrings(v, `${prefix}[${i}]`));
  if (node && typeof node === 'object') return Object.entries(node).flatMap(([k, v]) => emptyStrings(v, prefix ? `${prefix}.${k}` : k));
  return [];
}

describe('file ngôn ngữ (BE-01)', () => {
  it('vi.json và en.json có cùng bộ khoá', () => {
    expect(keyPaths(en as Json).sort()).toEqual(keyPaths(vi as Json).sort());
  });

  it('không có chuỗi rỗng', () => {
    expect([...emptyStrings(vi as Json), ...emptyStrings(en as Json)]).toEqual([]);
  });

  it('biến {{...}} trong câu giống nhau ở hai ngôn ngữ', () => {
    const vars = (s: string) => [...s.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();
    const flat = (node: Json, prefix = ''): [string, string][] =>
      typeof node === 'string'
        ? [[prefix, node]]
        : Array.isArray(node)
          ? node.flatMap((v, i) => flat(v, `${prefix}[${i}]`))
          : node && typeof node === 'object'
            ? Object.entries(node).flatMap(([k, v]) => flat(v, prefix ? `${prefix}.${k}` : k))
            : [];
    const enMap = new Map(flat(en as Json));
    const mismatched = flat(vi as Json).filter(([k, v]) => JSON.stringify(vars(v)) !== JSON.stringify(vars(enMap.get(k) ?? '')));
    expect(mismatched.map(([k]) => k)).toEqual([]);
  });
});

describe('ngôn ngữ mặc định (BE-03)', () => {
  it('mặc định tiếng Việt', () => {
    expect(DEFAULT_LANGUAGE).toBe('vi');
    expect(i18n.language).toBe('vi');
    expect(isLanguage('en')).toBe(true);
    expect(isLanguage('fr')).toBe(false);
    expect(isLanguage('')).toBe(false);
  });
});

// ---------------------------------------------------------------------------------------------
// BE-02: không viết cứng chữ tiếng Việt trong code giao diện. Chữ phải nằm trong locales/*.json.
// Bỏ qua chú thích, file test, màn dev ui-kit.tsx. Chuỗi thật sự cần giữ (hiếm) thì đưa vào ALLOW.

const SRC = join(__dirname, '..');
const SKIP_FILES = new Set(['app/ui-kit.tsx']);
const ALLOW: string[] = [];
const VIETNAMESE = /[\u00C0-\u1EF9]/;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name: string) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return name === 'locales' ? [] : sourceFiles(full);
    return /\.(ts|tsx)$/.test(name) && !/\.(test|d)\.tsx?$/.test(name) ? [full] : [];
  });
}

/** Bỏ chú thích `//`, `/* *\/` (kể cả `{/* *\/}` trong JSX), giữ nguyên chuỗi. */
function stripComments(code: string): string {
  let out = '';
  let i = 0;
  let quote: string | null = null;
  while (i < code.length) {
    const c = code[i];
    const next = code[i + 1];
    if (quote) {
      out += c;
      if (c === '\\') {
        out += next ?? '';
        i += 2;
        continue;
      }
      if (c === quote) quote = null;
      i++;
      continue;
    }
    if (c === '/' && next === '/') {
      while (i < code.length && code[i] !== '\n') i++;
      continue;
    }
    if (c === '/' && next === '*') {
      i += 2;
      while (i < code.length && !(code[i] === '*' && code[i + 1] === '/')) i++;
      i += 2;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') quote = c;
    out += c;
    i++;
  }
  return out;
}

describe('không viết cứng chữ giao diện (BE-02)', () => {
  it('không còn chữ tiếng Việt ngoài locales/*.json', () => {
    const hits: string[] = [];
    for (const file of sourceFiles(SRC)) {
      const rel = relative(SRC, file).split('\\').join('/');
      if (SKIP_FILES.has(rel)) continue;
      stripComments(readFileSync(file, 'utf8'))
        .split('\n')
        .forEach((line, n) => {
          if (VIETNAMESE.test(line) && !ALLOW.some((a) => line.includes(a))) hits.push(`${rel}:${n + 1}: ${line.trim()}`);
        });
    }
    expect(hits).toEqual([]);
  });

  it('bộ quét tìm được chuỗi viết cứng và bỏ qua chú thích', () => {
    expect(VIETNAMESE.test(stripComments(`const a = 'Đăng nhập'; // ghi chú`))).toBe(true);
    expect(VIETNAMESE.test(stripComments(`<Text>{t('x')}</Text> {/* chú thích */}`))).toBe(false);
    expect(VIETNAMESE.test(stripComments(`const u = 'http://a'; // ghi chú`))).toBe(false);
  });
});
