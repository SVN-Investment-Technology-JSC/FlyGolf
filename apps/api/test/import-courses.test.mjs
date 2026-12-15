// T23 tests: course directory import script. Runs the import on a temp DB, then reads the courses
// through the real API (as the app does). Needs `pnpm build` first.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { execFile } from 'node:child_process';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import pg from 'pg';
import { runMigrations } from '../scripts/migrate.mjs';
import { importCourses, parseCsv, parseOpeningHours, validateRows } from '../scripts/import-courses.mjs';

const run = promisify(execFile);
const base = process.env.DATABASE_URL;
if (!base) throw new Error('Thiếu DATABASE_URL');

const dbName = `flygolf_i_${randomBytes(4).toString('hex')}`;
const url = new URL(base);
url.pathname = `/${dbName}`;
let admin, db, app, origin, token, dir;
const OTP = '123456';
const SCRIPT = new URL('../scripts/import-courses.mjs', import.meta.url).pathname;
const SAMPLE = new URL('../scripts/data/courses-sample.csv', import.meta.url).pathname;

const HEADER =
  'name,address,area,city,latitude,longitude,holes,contact_phone,contact_email,opening_hours,photo_urls,publish';

async function csvFile(name, lines) {
  const p = join(dir, name);
  await writeFile(p, [HEADER, ...lines].join('\n'));
  return p;
}

async function script(...args) {
  try {
    const r = await run('node', [SCRIPT, ...args], { env: { ...process.env, DATABASE_URL: url.toString() } });
    return { code: 0, out: r.stdout, err: r.stderr };
  } catch (e) {
    return { code: e.code, out: e.stdout, err: e.stderr };
  }
}

async function call(path) {
  const res = await fetch(`${origin}/api${path}`, { headers: { authorization: `Bearer ${token}` } });
  return { status: res.status, json: await res.json() };
}

const count = async (sql, params = []) => Number((await db.query(sql, params)).rows[0].n);

before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'flygolf-import-'));
  admin = new pg.Client({ connectionString: base });
  await admin.connect();
  await admin.query(`CREATE DATABASE ${dbName}`);
  await runMigrations(url.toString(), () => {});
  db = new pg.Client({ connectionString: url.toString() });
  await db.connect();

  process.env.DATABASE_URL = url.toString();
  process.env.AUTH_DEV_FIXED_OTP = OTP;
  process.env.AUTH_COOKIE_SECURE = 'false';
  delete process.env.AUTH_ALLOWED_ORIGINS;
  process.env.NODE_ENV = 'test';
  const { NestFactory } = await import('@nestjs/core');
  const { AppModule } = await import('../dist/app.module.js');
  const { ApiErrorFilter } = await import('../dist/common/api-error.js');
  const { Logger } = await import('@nestjs/common');
  app = await NestFactory.create(AppModule, { logger: false });
  Logger.overrideLogger(false);
  app.setGlobalPrefix('api');
  app.useGlobalFilters(new ApiErrorFilter());
  await app.listen(0, '127.0.0.1');
  origin = await app.getUrl();

  const phone = '+84981234501';
  await db.query(`INSERT INTO users (phone, display_name, roles) VALUES ($1, 'Golfer', '{golfer}')`, [phone]);
  const post = (path, body) =>
    fetch(`${origin}/api${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }).then((r) => r.json());
  await post('/v1/auth/otp/request', { phone });
  token = (await post('/v1/auth/otp/verify', { phone, code: OTP, client: 'mobile' })).tokens.accessToken;
});

after(async () => {
  await app?.close();
  await db?.end();
  await admin?.query(`DROP DATABASE IF EXISTS ${dbName} WITH (FORCE)`);
  await admin?.end();
});

describe('parseCsv', () => {
  test('quotes, doubled quotes, commas and line breaks inside quotes, BOM, CRLF, blank lines', () => {
    const rows = parseCsv('﻿a,b,c\r\n"x, y","say ""hi""","two\nlines"\r\n\r\n1,,3\n');
    assert.deepEqual(
      rows.map((r) => r.cells),
      [
        ['a', 'b', 'c'],
        ['x, y', 'say "hi"', 'two\nlines'],
        ['1', '', '3'],
      ],
    );
    assert.deepEqual(
      rows.map((r) => r.line),
      [1, 2, 5],
    );
  });

  test('unclosed quote is an error', () => {
    assert.throws(() => parseCsv('a\n"oops'), /thiếu dấu "/);
  });
});

describe('parseOpeningHours', () => {
  test('ranges, lists, Sunday, several parts', () => {
    assert.deepEqual(parseOpeningHours('T2-T6 06:00-18:00; T7,CN 5:30–18:30'), [
      { weekdays: [1, 2, 3, 4, 5], opensAt: '06:00', closesAt: '18:00' },
      { weekdays: [6, 7], opensAt: '05:30', closesAt: '18:30' },
    ]);
    assert.deepEqual(parseOpeningHours('t2-cn 05:30-18:30')[0].weekdays, [1, 2, 3, 4, 5, 6, 7]);
  });

  test('bad days, reversed range, bad times', () => {
    assert.throws(() => parseOpeningHours('T8 06:00-18:00'), /không hợp lệ/);
    assert.throws(() => parseOpeningHours('T6-T2 06:00-18:00'), /bị ngược/);
    assert.throws(() => parseOpeningHours('T2 18:00-06:00'), /phải trước/);
    assert.throws(() => parseOpeningHours('T2 25:00-26:00'), /không hợp lệ/);
    assert.throws(() => parseOpeningHours('cả tuần'), /chưa đúng dạng/);
  });
});

describe('validateRows', () => {
  const v = (lines, header = HEADER) => validateRows(parseCsv([header, ...lines].join('\n')));

  test('missing required column', () => {
    const r = v([], 'name,address,area');
    assert.deepEqual(r.errors, ['Thiếu cột bắt buộc "city".']);
  });

  test('every bad field is reported with its line', () => {
    const r = v([
      ',"1 A",Q1,HCM,95,200,10,abc,bad@,T9 06:00-07:00,http://x.test/a.jpg,maybe',
      'Sân A,"1 A",Q1,HCM,10,106,18,,,,,',
      'sân a,"1 a",Q1,HCM,10,106,18,,,,,',
    ]);
    const e = r.errors.join('\n');
    for (const s of [
      'Dòng 2: thiếu "name"',
      'Dòng 2: "latitude" = "95"',
      'Dòng 2: "longitude" = "200"',
      'Dòng 2: "holes" = "10"',
      'Dòng 2: số liên hệ "abc"',
      'Dòng 2: email "bad@"',
      'Dòng 2: thứ "T9"',
      'Dòng 2: link ảnh "http://x.test/a.jpg" phải là https',
      'Dòng 2: "publish" = "maybe"',
      'Dòng 4: trùng sân với dòng 3',
    ]) {
      assert.ok(e.includes(s), `expected "${s}" in:\n${e}`);
    }
  });

  test('missing coordinates or holes becomes a draft with a warning; unknown columns warn', () => {
    const r = v(['Sân B,"2 B",Q1,HCM,,,18,,,,,yes'], `${HEADER},ghi_chu`);
    assert.equal(r.errors.length, 0);
    assert.equal(r.courses[0].status, 'draft');
    assert.ok(r.warnings.some((w) => w.includes('nháp')));
    assert.ok(r.warnings.some((w) => w.includes('ghi_chu')));
  });

  test('header only, empty file', () => {
    assert.deepEqual(v([]).errors, ['File chỉ có dòng tiêu đề.']);
    assert.deepEqual(validateRows(parseCsv('')).errors, ['File rỗng.']);
  });
});

describe('import script on a database', () => {
  test('invalid file: exit 1, nothing written', async () => {
    const p = await csvFile('bad.csv', ['Sân Lỗi,"1 Lỗi",Q1,HCM,10,106,19,,,,,']);
    const r = await script(p);
    assert.equal(r.code, 1);
    assert.match(r.err, /Dòng 2: "holes" = "19"/);
    assert.match(r.err, /Không nhập gì/);
    assert.equal(await count(`SELECT count(*) n FROM courses`), 0);
    assert.equal(await count(`SELECT count(*) n FROM areas`), 0);
  });

  test('dry run writes nothing but reports the plan', async () => {
    const r = await script(SAMPLE, '--dry-run');
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, /Chạy thử \(không ghi gì\): 3 sân mới/);
    assert.equal(await count(`SELECT count(*) n FROM courses`), 0);
    assert.equal(await count(`SELECT count(*) n FROM audit_logs`), 0);
  });

  test('sample file: creates areas, courses, hours, photos, audit log; app sees published courses', async () => {
    const r = await script(SAMPLE);
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, /Đã nhập: 3 sân mới, 0 sân cập nhật, 0 sân giữ nguyên, 3 khu vực mới/);
    assert.match(r.err, /Dòng 4: .* nháp/);

    const td = (await db.query(`SELECT * FROM courses WHERE name = 'Sân Mẫu Danh Bạ Thủ Đức'`)).rows[0];
    assert.equal(td.status, 'published');
    assert.equal(td.source, 'directory');
    assert.equal(td.status_source, 'directory');
    assert.equal(td.contact_phone, '02838990002');
    assert.equal(await count(`SELECT count(*) n FROM course_photos WHERE course_id = $1`, [td.id]), 2);
    assert.equal(await count(`SELECT count(*) n FROM audit_logs WHERE action = 'course.import.create'`), 3);

    // What the app reads: GET /courses lists published courses only, GET /courses/{id} has the details.
    const list = await call('/v1/courses?pageSize=50');
    assert.equal(list.status, 200);
    assert.deepEqual(
      list.json.items.map((c) => c.name),
      ['Sân Mẫu Danh Bạ Sóc Sơn', 'Sân Mẫu Danh Bạ Thủ Đức'],
    );
    const ss = list.json.items.find((c) => c.name.endsWith('Sóc Sơn'));
    assert.equal(ss.area.name, 'Sóc Sơn');
    assert.equal(ss.area.city, 'Hà Nội');
    assert.equal(ss.holes, 36);
    assert.equal(ss.partnerVerified, false);
    assert.equal(ss.operatingStatus, 'active');
    const detail = await call(`/v1/courses/${ss.id}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.json.statusSource, 'directory');
    assert.equal(detail.json.latitude, 21.25);
    assert.equal(detail.json.contactPhone, '02438990003');
    const byFirstDay = (a, b) => a.weekdays[0] - b.weekdays[0];
    assert.deepEqual([...detail.json.openingHours].sort(byFirstDay), [
      { weekdays: [1, 2, 3, 4, 5], opensAt: '06:00', closesAt: '18:00' },
      { weekdays: [6, 7], opensAt: '05:00', closesAt: '18:30' },
    ]);
    assert.deepEqual(detail.json.photos, ['https://picsum.photos/seed/mau-ss1/800/450']);
    const areas = await call('/v1/areas');
    assert.deepEqual(areas.json.items.map((a) => a.name).sort(), ['Sóc Sơn', 'Thủ Đức']);
  });

  test('re-running updates instead of duplicating and replaces hours and photos', async () => {
    const p = await csvFile('update.csv', [
      'sân mẫu danh bạ thủ đức,"12 Đường Mẫu, Thủ Đức, TP. Hồ Chí Minh",Thủ Đức,TP. Hồ Chí Minh,10.86,106.77,27,028 3899 0009,,T2-T6 06:00-17:00,https://picsum.photos/seed/mau-new/800/450,yes',
    ]);
    const r = await script(p);
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, /0 sân mới, 1 sân cập nhật/);
    assert.equal(await count(`SELECT count(*) n FROM courses`), 3);
    const td = (await db.query(`SELECT * FROM courses WHERE lower(name) = 'sân mẫu danh bạ thủ đức'`)).rows[0];
    assert.equal(td.holes, 27);
    assert.equal(td.contact_phone, '02838990009');
    assert.deepEqual(
      (await db.query(`SELECT url FROM course_photos WHERE course_id = $1`, [td.id])).rows.map((x) => x.url),
      ['https://picsum.photos/seed/mau-new/800/450'],
    );
    const hours = (await db.query(`SELECT weekdays FROM course_time_windows WHERE course_id = $1`, [td.id])).rows;
    assert.deepEqual(hours.map((h) => h.weekdays), [[1, 2, 3, 4, 5]]);
    const log = (await db.query(`SELECT before, after FROM audit_logs WHERE action = 'course.import.update'`)).rows[0];
    assert.equal(log.before.holes, 18);
    assert.equal(log.after.holes, 27);
  });

  test('courses managed by a partner or created by admin are left untouched', async () => {
    const area = (await db.query(`SELECT id FROM areas LIMIT 1`)).rows[0].id;
    const user = (await db.query(`SELECT id FROM users LIMIT 1`)).rows[0].id;
    const adminCourse = (
      await db.query(
        `INSERT INTO courses (name, address, area_id, latitude, longitude, holes, status, source)
         VALUES ('Sân Admin', '1 Admin', $1, 10, 106, 18, 'published', 'admin') RETURNING id`,
        [area],
      )
    ).rows[0].id;
    const ss = (await db.query(`SELECT id FROM courses WHERE name = 'Sân Mẫu Danh Bạ Sóc Sơn'`)).rows[0].id;
    await db.query(
      `INSERT INTO course_permissions (course_id, user_id, role, granted_by) VALUES ($1, $2, 'owner', $2)`,
      [ss, user],
    );
    const p = await csvFile('managed.csv', [
      'Sân Admin,"1 Admin",Thủ Đức,TP. Hồ Chí Minh,11,107,9,,,,,yes',
      'Sân Mẫu Danh Bạ Sóc Sơn,"5 Đường Mẫu, Sóc Sơn, Hà Nội",Sóc Sơn,Hà Nội,21.3,105.9,9,,,,,yes',
    ]);
    const r = await script(p);
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, /0 sân mới, 0 sân cập nhật, 2 sân giữ nguyên/);
    assert.match(r.out, /Sân Admin \(dòng 2\): nguồn "admin"/);
    assert.match(r.out, /Sóc Sơn \(dòng 3\): đã có đối tác quản lý/);
    assert.equal((await db.query(`SELECT holes FROM courses WHERE id = $1`, [adminCourse])).rows[0].holes, 18);
    assert.equal((await db.query(`SELECT holes FROM courses WHERE id = $1`, [ss])).rows[0].holes, 36);
  });

  test('a database error rolls back the whole file', async () => {
    const before = await count(`SELECT count(*) n FROM courses`);
    const { courses } = validateRows(
      parseCsv([HEADER, 'Sân Rollback 1,"1 R",Q1,HCM,10,106,18,,,,,', 'Sân Rollback 2,"2 R",Q1,HCM,10,106,18,,,,,'].join('\n')),
    );
    courses[1].latitude = 1000; // violates courses_lat_range
    await assert.rejects(importCourses(db, courses));
    assert.equal(await count(`SELECT count(*) n FROM courses`), before);
    assert.equal(await count(`SELECT count(*) n FROM areas WHERE name = 'Q1'`), 0);
  });
});
