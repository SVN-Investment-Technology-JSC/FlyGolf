// T23: import the course directory from a CSV file (PO spreadsheet, PO-6) into `courses` and related tables.
// Usage:
//   DATABASE_URL=... node apps/api/scripts/import-courses.mjs <file.csv> [--dry-run]
// Columns (header row, UTF-8, comma separated; see scripts/data/courses-sample.csv):
//   name, address, area, city            required
//   latitude, longitude, holes           required to publish; a row missing any of them is imported as draft
//   contact_phone, contact_email         optional
//   opening_hours                        optional, e.g. "T2-T6 06:00-18:00; T7,CN 05:30-18:30"
//   photo_urls                           optional, https links separated by "|"
//   publish                              optional, "yes" (default) or "no"
// Rules:
//   - All or nothing: any invalid row stops the import and nothing is written.
//   - A course is matched by name + address (case-insensitive, same unique key as the table), so re-running
//     the same file updates instead of duplicating.
//   - Courses that a partner or FlyGolf admin already manages (source not `directory`, or an active course
//     permission) are skipped: the directory never overwrites their data.
//   - Each created or updated course gets an `audit_logs` row (`course.import.create` / `course.import.update`).
import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import pg from 'pg';

const REQUIRED = ['name', 'address', 'area', 'city'];
const KNOWN = [
  ...REQUIRED,
  'latitude',
  'longitude',
  'holes',
  'contact_phone',
  'contact_email',
  'opening_hours',
  'photo_urls',
  'publish',
];
const HOLES = [9, 18, 27, 36];
const DAY = { T2: 1, T3: 2, T4: 3, T5: 4, T6: 5, T7: 6, CN: 7 };

/** RFC 4180 CSV: quoted fields, doubled quotes, commas and line breaks inside quotes, optional BOM. */
export function parseCsv(text) {
  const src = text.replace(/^﻿/, '');
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  let line = 1;
  let rowLine = 1;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        if (ch === '\n') line++;
        field += ch;
      }
      continue;
    }
    if (ch === '"' && field === '') quoted = true;
    else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(field);
      rows.push({ line: rowLine, cells: row });
      row = [];
      field = '';
      line++;
      rowLine = line;
    } else field += ch;
  }
  if (quoted) throw new Error(`Dòng ${rowLine}: thiếu dấu " đóng.`);
  if (field !== '' || row.length) {
    row.push(field);
    rows.push({ line: rowLine, cells: row });
  }
  // Drop fully empty lines (trailing newline, blank lines in the spreadsheet export).
  return rows.filter((r) => r.cells.some((c) => c.trim() !== ''));
}

/** "T2-T6 06:00-18:00; T7,CN 05:30-18:30" → [{weekdays:[1..5], opensAt, closesAt}, …] */
export function parseOpeningHours(text) {
  const out = [];
  for (const part of text.split(';').map((p) => p.trim()).filter(Boolean)) {
    const m = part.match(/^(.+?)\s+(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})$/);
    if (!m) throw new Error(`giờ hoạt động "${part}" chưa đúng dạng, ví dụ "T2-T6 06:00-18:00"`);
    const days = new Set();
    for (const token of m[1].split(',').map((t) => t.trim().toUpperCase())) {
      const range = token.split(/\s*[-–]\s*/);
      const a = DAY[range[0]];
      const b = DAY[range[range.length - 1]];
      if (!a || !b || range.length > 2) throw new Error(`thứ "${token}" không hợp lệ (dùng T2…T7, CN)`);
      if (a > b) throw new Error(`khoảng thứ "${token}" bị ngược`);
      for (let d = a; d <= b; d++) days.add(d);
    }
    const time = (t) => {
      const [h, mm] = t.split(':').map(Number);
      if (h > 23 || mm > 59) throw new Error(`giờ "${t}" không hợp lệ`);
      return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    };
    const opensAt = time(m[2]);
    const closesAt = time(m[3]);
    if (opensAt >= closesAt) throw new Error(`giờ mở ${opensAt} phải trước giờ đóng ${closesAt}`);
    out.push({ weekdays: [...days].sort((x, y) => x - y), opensAt, closesAt });
  }
  return out;
}

/** Validates the parsed CSV. Returns { courses, errors, warnings }; line numbers refer to the file. */
export function validateRows(rows) {
  const errors = [];
  const warnings = [];
  const courses = [];
  if (rows.length === 0) return { courses, errors: ['File rỗng.'], warnings };
  const header = rows[0].cells.map((h) => h.trim().toLowerCase());
  for (const col of REQUIRED) if (!header.includes(col)) errors.push(`Thiếu cột bắt buộc "${col}".`);
  for (const col of header) if (col && !KNOWN.includes(col)) warnings.push(`Bỏ qua cột lạ "${col}".`);
  if (errors.length) return { courses, errors, warnings };

  const seen = new Map();
  for (const { line, cells } of rows.slice(1)) {
    const v = Object.fromEntries(header.map((h, i) => [h, (cells[i] ?? '').trim()]));
    const err = (msg) => errors.push(`Dòng ${line}: ${msg}`);
    const before = errors.length;
    if (cells.length > header.length && cells.slice(header.length).some((c) => c.trim())) {
      err(`nhiều ô hơn số cột (${cells.length} > ${header.length})`);
    }
    for (const col of REQUIRED) if (!v[col]) err(`thiếu "${col}"`);

    const num = (col, min, max) => {
      if (!v[col]) return null;
      const n = Number(v[col].replace(',', '.'));
      if (!Number.isFinite(n) || n < min || n > max) {
        err(`"${col}" = "${v[col]}" phải là số từ ${min} đến ${max}`);
        return null;
      }
      return n;
    };
    const latitude = num('latitude', -90, 90);
    const longitude = num('longitude', -180, 180);
    let holes = null;
    if (v.holes) {
      holes = Number(v.holes);
      if (!HOLES.includes(holes)) err(`"holes" = "${v.holes}" phải là 9, 18, 27 hoặc 36`);
    }
    let phone = null;
    if (v.contact_phone) {
      phone = v.contact_phone.replace(/[\s.()-]/g, '');
      if (!/^\+?\d{8,12}$/.test(phone)) err(`số liên hệ "${v.contact_phone}" không hợp lệ`);
    }
    const email = v.contact_email || null;
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) err(`email "${email}" không hợp lệ`);
    let hours = [];
    if (v.opening_hours) {
      try {
        hours = parseOpeningHours(v.opening_hours);
      } catch (e) {
        err(e.message);
      }
    }
    const photos = (v.photo_urls ?? '')
      .split('|')
      .map((u) => u.trim())
      .filter(Boolean);
    for (const u of photos) {
      let ok = false;
      try {
        ok = new URL(u).protocol === 'https:';
      } catch {}
      if (!ok) err(`link ảnh "${u}" phải là https`);
    }
    const publishRaw = (v.publish || 'yes').toLowerCase();
    if (!['yes', 'no', 'có', 'không'].includes(publishRaw)) err(`"publish" = "${v.publish}" phải là yes hoặc no`);
    let publish = publishRaw === 'yes' || publishRaw === 'có';

    const key = `${v.name.toLowerCase()}|${v.address.toLowerCase()}`;
    if (v.name && v.address) {
      if (seen.has(key)) err(`trùng sân với dòng ${seen.get(key)} (cùng tên và địa chỉ)`);
      else seen.set(key, line);
    }
    if (errors.length > before) continue;

    if (publish && (latitude === null || longitude === null || holes === null)) {
      warnings.push(`Dòng ${line}: "${v.name}" thiếu toạ độ hoặc số hố, nhập ở trạng thái nháp (draft).`);
      publish = false;
    }
    courses.push({
      line,
      name: v.name,
      address: v.address,
      area: v.area,
      city: v.city,
      latitude,
      longitude,
      holes,
      phone,
      email,
      hours,
      photos,
      status: publish ? 'published' : 'draft',
    });
  }
  if (rows.length === 1) errors.push('File chỉ có dòng tiêu đề.');
  return { courses, errors, warnings };
}

/**
 * Writes the validated courses in one transaction. With `dryRun` everything is rolled back at the end,
 * so the summary still shows what would happen.
 */
export async function importCourses(client, courses, { dryRun = false, fileName = 'csv' } = {}) {
  const summary = { created: [], updated: [], skipped: [], areasCreated: [] };
  await client.query('BEGIN');
  try {
    const areaIds = new Map();
    for (const c of courses) {
      const k = `${c.area.toLowerCase()}|${c.city.toLowerCase()}`;
      if (areaIds.has(k)) continue;
      const found = await client.query(
        `SELECT id FROM areas WHERE lower(name) = lower($1) AND lower(city) = lower($2)`,
        [c.area, c.city],
      );
      if (found.rows[0]) {
        areaIds.set(k, found.rows[0].id);
      } else {
        const sort = await client.query(`SELECT coalesce(max(sort_order), 0) + 1 AS n FROM areas`);
        const r = await client.query(
          `INSERT INTO areas (name, city, sort_order) VALUES ($1, $2, $3) RETURNING id`,
          [c.area, c.city, sort.rows[0].n],
        );
        areaIds.set(k, r.rows[0].id);
        summary.areasCreated.push(`${c.area}, ${c.city}`);
      }
    }

    for (const c of courses) {
      const areaId = areaIds.get(`${c.area.toLowerCase()}|${c.city.toLowerCase()}`);
      const existing = (
        await client.query(
          `SELECT c.*, EXISTS (SELECT 1 FROM course_permissions p
                                WHERE p.course_id = c.id AND p.revoked_at IS NULL) AS managed
             FROM courses c WHERE lower(c.name) = lower($1) AND lower(c.address) = lower($2)`,
          [c.name, c.address],
        )
      ).rows[0];

      if (existing && (existing.source !== 'directory' || existing.managed)) {
        summary.skipped.push(
          `${c.name} (dòng ${c.line}): ${existing.managed ? 'đã có đối tác quản lý' : `nguồn "${existing.source}"`}, giữ nguyên`,
        );
        continue;
      }

      const values = [c.name, c.address, areaId, c.latitude, c.longitude, c.holes, c.phone, c.email, c.status];
      let id;
      if (existing) {
        await client.query(
          `UPDATE courses SET area_id = $3, latitude = $4, longitude = $5, holes = $6, contact_phone = $7,
                  contact_email = $8, status = $9, name = $1, address = $2
            WHERE id = $10`,
          [...values, existing.id],
        );
        id = existing.id;
        summary.updated.push(c.name);
      } else {
        const r = await client.query(
          `INSERT INTO courses (name, address, area_id, latitude, longitude, holes, contact_phone, contact_email,
                                status, operating_status, status_source, source)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'active', 'directory', 'directory')
           RETURNING id`,
          values,
        );
        id = r.rows[0].id;
        summary.created.push(c.name);
      }

      // Hours and photos come only from the directory for these courses: replace them when the file has them.
      if (c.hours.length) {
        await client.query(`DELETE FROM course_time_windows WHERE course_id = $1 AND kind = 'opening'`, [id]);
        for (const h of c.hours) {
          await client.query(
            `INSERT INTO course_time_windows (course_id, kind, weekdays, opens_at, closes_at)
             VALUES ($1, 'opening', $2, $3, $4)`,
            [id, h.weekdays, h.opensAt, h.closesAt],
          );
        }
      }
      if (c.photos.length) {
        await client.query(`DELETE FROM course_photos WHERE course_id = $1`, [id]);
        for (const [i, url] of c.photos.entries()) {
          await client.query(`INSERT INTO course_photos (course_id, url, sort_order) VALUES ($1, $2, $3)`, [id, url, i]);
        }
      }

      await client.query(
        `INSERT INTO audit_logs (actor_id, action, target_type, target_id, note, before, after)
         VALUES (NULL, $1, 'course', $2, $3, $4, $5)`,
        [
          existing ? 'course.import.update' : 'course.import.create',
          id,
          `Nhập danh bạ từ ${fileName}, dòng ${c.line}`,
          existing
            ? JSON.stringify({
                latitude: existing.latitude,
                longitude: existing.longitude,
                holes: existing.holes,
                contactPhone: existing.contact_phone,
                status: existing.status,
              })
            : null,
          JSON.stringify({
            latitude: c.latitude,
            longitude: c.longitude,
            holes: c.holes,
            contactPhone: c.phone,
            status: c.status,
          }),
        ],
      );
    }
    await client.query(dryRun ? 'ROLLBACK' : 'COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  }
  return summary;
}

async function main(argv) {
  const args = argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const file = args.find((a) => !a.startsWith('--'));
  if (!file) {
    console.error('Cách dùng: node scripts/import-courses.mjs <file.csv> [--dry-run]');
    return 2;
  }
  const { courses, errors, warnings } = validateRows(parseCsv(await readFile(file, 'utf8')));
  for (const w of warnings) console.warn(`Cảnh báo: ${w}`);
  if (errors.length) {
    for (const e of errors) console.error(`Lỗi: ${e}`);
    console.error(`Không nhập gì: ${errors.length} lỗi. Sửa file rồi chạy lại.`);
    return 1;
  }
  const client = new pg.Client({
    connectionString: process.env.DATABASE_URL ?? 'postgresql://flygolf:flygolf_local@localhost:55432/flygolf',
  });
  await client.connect();
  try {
    const s = await importCourses(client, courses, { dryRun, fileName: basename(file) });
    const head = dryRun ? 'Chạy thử (không ghi gì)' : 'Đã nhập';
    console.log(
      `${head}: ${s.created.length} sân mới, ${s.updated.length} sân cập nhật, ${s.skipped.length} sân giữ nguyên, ` +
        `${s.areasCreated.length} khu vực mới.`,
    );
    for (const a of s.areasCreated) console.log(`  + khu vực ${a}`);
    for (const n of s.created) console.log(`  + ${n}`);
    for (const n of s.updated) console.log(`  ~ ${n}`);
    for (const n of s.skipped) console.log(`  = ${n}`);
    return 0;
  } finally {
    await client.end();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main(process.argv).then(
    (code) => process.exit(code),
    (e) => {
      console.error(e.message);
      process.exit(1);
    },
  );
}
