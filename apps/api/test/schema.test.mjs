// Kiểm tra schema T04: migration chạy sạch từ DB trống và các ràng buộc D10.
// Cần DATABASE_URL trỏ tới một Postgres cho phép CREATE DATABASE; test tự tạo DB riêng và xóa khi xong.
import { after, afterEach, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { runMigrations } from '../scripts/migrate.mjs';

const base = process.env.DATABASE_URL;
if (!base) throw new Error('Thiếu DATABASE_URL');

const dbName = `flygolf_t_${randomBytes(4).toString('hex')}`;
const url = new URL(base);
url.pathname = `/${dbName}`;
let admin;
let db;

before(async () => {
  admin = new pg.Client({ connectionString: base });
  await admin.connect();
  await admin.query(`CREATE DATABASE ${dbName}`);
  await runMigrations(url.toString(), () => {});
  db = new pg.Client({ connectionString: url.toString() });
  await db.connect();
});

after(async () => {
  await db?.end();
  await admin?.query(`DROP DATABASE IF EXISTS ${dbName} WITH (FORCE)`);
  await admin?.end();
});

let seq = 0;
const q = (sql, params) => db.query(sql, params);

// Chạy một câu lệnh mong đợi bị DB từ chối; dùng SAVEPOINT để giữ transaction không hỏng.
async function rejects(sql, params, code) {
  await q('SAVEPOINT s');
  try {
    await q(sql, params);
  } catch (e) {
    await q('ROLLBACK TO SAVEPOINT s');
    if (code) assert.equal(e.code, code, e.message);
    return e;
  }
  await q('ROLLBACK TO SAVEPOINT s');
  assert.fail(`câu lệnh lẽ ra phải bị từ chối: ${sql}`);
}

async function user(role = 'golfer') {
  const phone = `+8490${String(1000000 + ++seq)}`;
  const r = await q(`INSERT INTO users (phone, role) VALUES ($1, $2) RETURNING id`, [phone, role]);
  return r.rows[0].id;
}
async function course() {
  const r = await q(
    `INSERT INTO courses (name, address, source, status) VALUES ($1, $2, 'test', 'published') RETURNING id`,
    [`Sân ${++seq}`, 'Đồng Nai'],
  );
  return r.rows[0].id;
}
async function flight(host, courseId, extra = {}) {
  const r = await q(
    `INSERT INTO flights (host_id, course_id, tee_time, segment, capacity, min_players, recruit_deadline, status)
     VALUES ($1, $2, now() + interval '5 days', 'le_ghep', $3, $4, now() + interval '3 days', $5) RETURNING id`,
    [host, courseId, extra.capacity ?? 4, extra.min ?? 2, extra.status ?? 'recruiting'],
  );
  return r.rows[0].id;
}

describe('migration', () => {
  test('áp dụng lại không làm gì (idempotent)', async () => {
    const logs = [];
    await runMigrations(url.toString(), (m) => logs.push(m));
    assert.deepEqual(logs, ['Không có migration mới']);
  });

  test('tạo đủ các bảng của lịch v4', async () => {
    const { rows } = await q(`SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'`);
    const have = new Set(rows.map((r) => r.table_name));
    for (const t of [
      'users', 'consents', 'golfer_profiles', 'otp_challenges', 'sessions',
      'courses', 'course_notices', 'segment_policies', 'published_slots',
      'partner_accounts', 'course_permissions', 'flights', 'flight_members',
      'course_requests', 'reports', 'blocks', 'notifications', 'deletion_requests',
      'events', 'audit_logs', 'schema_migrations',
    ]) {
      assert.ok(have.has(t), `thiếu bảng ${t}`);
    }
  });

  test('có chính sách mặc định nền tảng (BR-13)', async () => {
    const { rows } = await q(`SELECT segment, min_players, max_players FROM segment_policies WHERE course_id IS NULL ORDER BY segment`);
    assert.deepEqual(rows, [
      { segment: 'le_ghep', min_players: 2, max_players: 4 },
      { segment: 'nhom_du', min_players: 2, max_players: 4 },
    ]);
  });
});

describe('ràng buộc D10', () => {
  // Mỗi test chạy trong một transaction rồi rollback, nên các test không ảnh hưởng nhau.
  beforeEach(() => q('BEGIN'));
  afterEach(() => q('ROLLBACK'));

  test('User: số điện thoại duy nhất; email duy nhất (không phân biệt hoa thường) khi có', async () => {
    const phone = '+84911111111';
    await q(`INSERT INTO users (phone, role, email) VALUES ($1, 'golfer', 'A@x.vn')`, [phone]);
    await rejects(`INSERT INTO users (phone, role) VALUES ($1, 'golfer')`, [phone], '23505');
    await rejects(`INSERT INTO users (phone, role, email) VALUES ('+84922222222', 'golfer', 'a@X.vn')`, [], '23505');
    // nhiều user không có email thì được
    await q(`INSERT INTO users (phone, role) VALUES ('+84933333333', 'golfer'), ('+84944444444', 'golfer')`);
  });

  test('SegmentPolicy: min <= max; duy nhất (course, segment); mặc định duy nhất theo segment', async () => {
    const c = await course();
    await rejects(`INSERT INTO segment_policies (course_id, segment, min_players, max_players) VALUES ($1, 'doan', 5, 4)`, [c], '23514');
    await q(`INSERT INTO segment_policies (course_id, segment, min_players, max_players) VALUES ($1, 'doan', 5, 20)`, [c]);
    await rejects(`INSERT INTO segment_policies (course_id, segment, min_players, max_players) VALUES ($1, 'doan', 6, 20)`, [c], '23505');
    await rejects(`INSERT INTO segment_policies (course_id, segment, min_players, max_players) VALUES (NULL, 'le_ghep', 2, 4)`, [], '23505');
  });

  test('CoursePermission: một quyền hiệu lực cho mỗi (sân, người); thu hồi rồi cấp lại được', async () => {
    const c = await course();
    const u = await user('partner');
    const admin1 = await user('admin_quan_tri');
    const ins = `INSERT INTO course_permissions (course_id, user_id, role, granted_by) VALUES ($1, $2, 'owner', $3)`;
    await q(ins, [c, u, admin1]);
    await rejects(ins, [c, u, admin1], '23505');
    await q(`UPDATE course_permissions SET revoked_at = now() WHERE course_id = $1 AND user_id = $2`, [c, u]);
    await q(ins, [c, u, admin1]);
  });

  test('Flight: min_players <= capacity; hủy phải có lý do; completed phải có người và thời điểm', async () => {
    const c = await course();
    const h = await user();
    await rejects(
      `INSERT INTO flights (host_id, course_id, tee_time, segment, capacity, min_players, recruit_deadline)
       VALUES ($1, $2, now(), 'le_ghep', 2, 3, now())`, [h, c], '23514');
    const f = await flight(h, c);
    await rejects(`UPDATE flights SET status = 'cancelled' WHERE id = $1`, [f], '23514');
    await q(`UPDATE flights SET status = 'cancelled', cancel_reason = 'host' WHERE id = $1`, [f]);
    const f2 = await flight(h, c, { status: 'confirmed' });
    await rejects(`UPDATE flights SET status = 'completed' WHERE id = $1`, [f2], '23514');
    await q(`UPDATE flights SET status = 'completed', completed_by = $2, completed_at = now() WHERE id = $1`, [f2, h]);
  });

  test('Flight: row_version tăng mỗi lần sửa (khóa lạc quan)', async () => {
    const c = await course();
    const h = await user();
    const f = await flight(h, c);
    await q(`UPDATE flights SET description = 'a' WHERE id = $1`, [f]);
    await q(`UPDATE flights SET description = 'b' WHERE id = $1`, [f]);
    const { rows } = await q(`SELECT row_version FROM flights WHERE id = $1`, [f]);
    assert.equal(rows[0].row_version, 3);
  });

  test('FlightMember (BR-03): một đơn hoạt động cho mỗi (flight, người)', async () => {
    const c = await course();
    const h = await user();
    const g = await user();
    const f = await flight(h, c);
    const ins = (status) => q(`INSERT INTO flight_members (flight_id, user_id, status) VALUES ($1, $2, $3)`, [f, g, status]);
    await ins('requested');
    await rejects(`INSERT INTO flight_members (flight_id, user_id, status) VALUES ($1, $2, 'requested')`, [f, g], '23505');
    await rejects(`INSERT INTO flight_members (flight_id, user_id, status) VALUES ($1, $2, 'accepted')`, [f, g], '23505');
    // sau khi rút/từ chối thì xin lại được
    await q(`UPDATE flight_members SET status = 'declined' WHERE flight_id = $1 AND user_id = $2`, [f, g]);
    await ins('requested');
  });

  test('FlightMember: user_id cho phép trống (khách) nhưng phải có tên; Host không ở trạng thái requested', async () => {
    const c = await course();
    const h = await user();
    const f = await flight(h, c);
    await q(`INSERT INTO flight_members (flight_id, guest_name, status) VALUES ($1, 'Khách A', 'accepted'), ($1, 'Khách B', 'accepted')`, [f]);
    await rejects(`INSERT INTO flight_members (flight_id, status) VALUES ($1, 'accepted')`, [f], '23514');
    await rejects(`INSERT INTO flight_members (flight_id, user_id, status, is_host) VALUES ($1, $2, 'requested', true)`, [f, h], '23514');
  });

  test('FlightMember: attended/no_show phải có người và thời điểm ghi nhận (BR-12)', async () => {
    const c = await course();
    const h = await user();
    const g = await user();
    const f = await flight(h, c);
    await rejects(`INSERT INTO flight_members (flight_id, user_id, status) VALUES ($1, $2, 'attended')`, [f, g], '23514');
    await q(`INSERT INTO flight_members (flight_id, user_id, status, attendance_by, attendance_at) VALUES ($1, $2, 'no_show', $3, now())`, [f, g, h]);
  });

  test('CourseRequest: một yêu cầu hoạt động cho mỗi (flight, schedule_version)', async () => {
    const c = await course();
    const h = await user();
    const f = await flight(h, c);
    const ins = (version, status = 'pending') =>
      q(`INSERT INTO course_requests (flight_id, course_id, schedule_version, slots, desired_time, player_count, status, reply_due_at)
         VALUES ($1, $2, $3, '["2026-12-20T06:00:00Z"]'::jsonb, now(), 4, $4, now() + interval '24 hours')`, [f, c, version, status]);
    await ins(1);
    await rejects(
      `INSERT INTO course_requests (flight_id, course_id, schedule_version, slots, desired_time, player_count, reply_due_at)
       VALUES ($1, $2, 1, '["x"]'::jsonb, now(), 4, now())`, [f, c], '23505');
    // phiên bản lịch mới thì tạo được yêu cầu mới; yêu cầu cũ đã hủy không chặn
    await q(`UPDATE course_requests SET status = 'cancelled' WHERE flight_id = $1`, [f]);
    await ins(1);
    await ins(2);
  });

  test('CourseRequest: confirmed phải có nguồn và người xác nhận (BR-07); slots không rỗng', async () => {
    const c = await course();
    const h = await user();
    const f = await flight(h, c);
    const base = `INSERT INTO course_requests (flight_id, course_id, schedule_version, slots, desired_time, player_count, reply_due_at, status, confirm_source, responded_by, responded_at)
       VALUES ($1, $2, 1, $3::jsonb, now(), 4, now(), $4, $5, $6, $7)`;
    await rejects(base, [f, c, '["x"]', 'confirmed', null, h, new Date()], '23514');
    await rejects(base, [f, c, '["x"]', 'confirmed', 'partner_portal', null, null], '23514');
    await rejects(base, [f, c, '[]', 'pending', null, null, null], '23514');
    await q(base, [f, c, '["x"]', 'confirmed', 'admin_manual', h, new Date()]);
  });

  test('Block: duy nhất theo cặp, không tự chặn mình', async () => {
    const a = await user();
    const b = await user();
    await q(`INSERT INTO blocks (blocker_id, blocked_id) VALUES ($1, $2)`, [a, b]);
    await rejects(`INSERT INTO blocks (blocker_id, blocked_id) VALUES ($1, $2)`, [a, b], '23505');
    await rejects(`INSERT INTO blocks (blocker_id, blocked_id) VALUES ($1, $1)`, [a], '23514');
  });

  test('Notification: dedupe_key duy nhất theo người nhận (NFR-09)', async () => {
    const a = await user();
    const b = await user();
    const ins = (u) => q(`INSERT INTO notifications (user_id, type, channel, dedupe_key) VALUES ($1, 'flight.confirmed', 'push', 'f1:t-24h')`, [u]);
    await ins(a);
    await rejects(`INSERT INTO notifications (user_id, type, channel, dedupe_key) VALUES ($1, 'flight.confirmed', 'push', 'f1:t-24h')`, [a], '23505');
    await ins(b);
  });

  test('CourseNotice: from_date không sau to_date', async () => {
    const c = await course();
    await rejects(`INSERT INTO course_notices (course_id, kind, from_date, to_date, body) VALUES ($1, 'maintenance', '2026-12-10', '2026-12-09', 'x')`, [c], '23514');
    await q(`INSERT INTO course_notices (course_id, kind, from_date, to_date, body) VALUES ($1, 'maintenance', '2026-12-10', '2026-12-10', 'x')`, [c]);
  });

  test('DeletionRequest: hạn xử lý đúng 7 ngày (NFR-02)', async () => {
    const u = await user();
    await rejects(`INSERT INTO deletion_requests (user_id, received_at, due_at) VALUES ($1, now(), now() + interval '8 days')`, [u], '23514');
    await q(`INSERT INTO deletion_requests (user_id, received_at, due_at) VALUES ($1, '2026-12-10T00:00:00Z', '2026-12-17T00:00:00Z')`, [u]);
  });

  test('AuditLog: không sửa, không xóa (FR-52)', async () => {
    const id = (await q(`INSERT INTO audit_logs (action, target_type, target_id) VALUES ('course.updated', 'course', gen_random_uuid()) RETURNING id`)).rows[0].id;
    await rejects(`UPDATE audit_logs SET action = 'x' WHERE id = $1`, [id]);
    await rejects(`DELETE FROM audit_logs WHERE id = $1`, [id]);
    await rejects(`TRUNCATE audit_logs`, []);
  });

  test('Course: tìm tên không dấu dùng được hàm f_unaccent', async () => {
    await q(`INSERT INTO courses (name, address, source) VALUES ('Sân Long Thành', 'Đồng Nai', 'test')`);
    const { rows } = await q(`SELECT name FROM courses WHERE lower(f_unaccent(name)) LIKE '%long thanh%'`);
    assert.equal(rows.length, 1);
  });

  test('Course: khóa tự nhiên (tên, địa chỉ) không phân biệt hoa thường', async () => {
    await q(`INSERT INTO courses (name, address, source) VALUES ('Sân X', 'Hà Nội', 'sheet')`);
    await rejects(`INSERT INTO courses (name, address, source) VALUES ('SÂN x', 'hà nội', 'sheet')`, [], '23505');
  });

  test('FK: Flight phải trỏ tới sân và Host tồn tại', async () => {
    await rejects(
      `INSERT INTO flights (host_id, course_id, tee_time, segment, capacity, min_players, recruit_deadline)
       VALUES (gen_random_uuid(), gen_random_uuid(), now(), 'le_ghep', 4, 2, now())`, [], '23503');
  });
});
