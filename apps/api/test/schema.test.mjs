// T04 schema tests: migrations run cleanly from an empty DB, D10 constraints and points agreed in the API contract (docs/api).
// Needs DATABASE_URL pointing to a Postgres that allows CREATE DATABASE; the test creates its own DB and drops it when done.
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

// Run a statement expected to be rejected by the DB; use a SAVEPOINT so the transaction is not broken.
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
  const r = await q(`INSERT INTO users (phone, roles, display_name) VALUES ($1, $2, $3) RETURNING id`, [phone, [role], `Người ${seq}`]);
  return r.rows[0].id;
}
async function area() {
  const r = await q(`INSERT INTO areas (name, city) VALUES ($1, 'Hà Nội') RETURNING id`, [`Khu ${++seq}`]);
  return r.rows[0].id;
}
async function course() {
  const r = await q(
    `INSERT INTO courses (name, address, source, status, area_id, holes, latitude, longitude)
     VALUES ($1, $2, 'test', 'published', $3, 18, 21.0, 105.9) RETURNING id`,
    [`Sân ${++seq}`, 'Đồng Nai', await area()],
  );
  return r.rows[0].id;
}
async function flight(host, courseId, extra = {}) {
  const r = await q(
    `INSERT INTO flights (host_id, course_id, tee_time, audience, capacity, min_players, recruit_deadline, status, purpose)
     VALUES ($1, $2, now() + interval '5 days', 'single_join', $3, $4, now() + interval '3 days', $5, 'social') RETURNING id`,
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
      'areas', 'courses', 'course_photos', 'course_time_windows', 'course_notices', 'audience_configs',
      'flight_purposes', 'system_settings', 'partner_claims', 'course_permissions',
      'flights', 'flight_members', 'course_requests', 'idempotency_keys',
      'reports', 'blocks', 'notifications', 'deletion_requests',
      'events', 'audit_logs', 'schema_migrations',
    ]) {
      assert.ok(have.has(t), `thiếu bảng ${t}`);
    }
  });

  test('có cấu hình mặc định nền tảng (BR-13) với source = platform_default', async () => {
    const { rows } = await q(`SELECT audience, min_players, max_players, source FROM audience_configs WHERE course_id IS NULL ORDER BY audience`);
    assert.deepEqual(rows, [
      { audience: 'full_group', min_players: 2, max_players: 4, source: 'platform_default' },
      { audience: 'single_join', min_players: 2, max_players: 4, source: 'platform_default' },
      { audience: 'team', min_players: 8, max_players: 24, source: 'platform_default' },
    ]);
  });

  test('có danh mục mục đích chơi và quy tắc thời gian khởi đầu (Q3, Q6)', async () => {
    const p = await q(`SELECT code, label FROM flight_purposes WHERE is_active ORDER BY sort_order`);
    assert.deepEqual(p.rows, [
      { code: 'social', label: 'Giao lưu' },
      { code: 'practice', label: 'Luyện tập' },
      { code: 'competitive', label: 'Thi đấu vui' },
    ]);
    const r = await q(`SELECT key, value FROM system_settings ORDER BY key`);
    assert.deepEqual(r.rows, [
      { key: 'flight.default_recruit_deadline_hours_before', value: 12 },
      { key: 'flight.important_change_minutes', value: 60 },
      { key: 'flight.min_lead_time_hours', value: 2 },
    ]);
  });
});

describe('ràng buộc D10', () => {
  // Each test runs in a transaction and then rolls back, so tests do not affect each other.
  beforeEach(() => q('BEGIN'));
  afterEach(() => q('ROLLBACK'));

  test('User: số điện thoại duy nhất; email duy nhất (không phân biệt hoa thường) khi có', async () => {
    const phone = '+84911111111';
    await q(`INSERT INTO users (phone, roles, display_name, email) VALUES ($1, '{golfer}', 'A', 'A@x.vn')`, [phone]);
    await rejects(`INSERT INTO users (phone, roles, display_name) VALUES ($1, '{golfer}', 'B')`, [phone], '23505');
    await rejects(`INSERT INTO users (phone, roles, display_name, email) VALUES ('+84922222222', '{golfer}', 'C', 'a@X.vn')`, [], '23505');
    // multiple users without email are allowed
    await q(`INSERT INTO users (phone, roles, display_name) VALUES ('+84933333333', '{golfer}', 'D'), ('+84944444444', '{golfer}', 'E')`);
  });

  test('User (PO 07/12): một người có nhiều vai trò; không rỗng; Quản trị và Vận hành loại trừ nhau', async () => {
    const ins = `INSERT INTO users (phone, roles, display_name) VALUES ($1, $2, 'X')`;
    await q(ins, ['+84955000001', ['golfer', 'partner']]);
    await q(ins, ['+84955000002', ['admin_manager', 'golfer']]);
    await rejects(ins, ['+84955000003', []], '23514');
    await rejects(ins, ['+84955000004', ['admin_manager', 'admin_operator']], '23514');
    // adding a role to an existing user: no need to touch sessions
    await q(`UPDATE users SET roles = array_append(roles, 'partner') WHERE phone = '+84955000002'`);
    const r = await q(`SELECT roles FROM users WHERE phone = '+84955000002'`);
    assert.deepEqual(r.rows[0].roles, ['admin_manager', 'golfer', 'partner']);
  });

  test('Session: băm refresh token duy nhất; web có CSRF, kênh bắt buộc', async () => {
    const u = await user();
    const ins = `INSERT INTO sessions (user_id, expires_at, channel, refresh_token_hash, csrf_token_hash)
                 VALUES ($1, now() + interval '30 days', $2, $3, $4)`;
    await q(ins, [u, 'web', 'hash-a', 'csrf-a']);
    await rejects(ins, [u, 'mobile', 'hash-a', null], '23505');
    await q(ins, [u, 'mobile', 'hash-b', null]);
    await rejects(`INSERT INTO sessions (user_id, expires_at, refresh_token_hash) VALUES ($1, now(), 'h')`, [u], '23502');
  });

  test('AudienceConfig: min <= max; giá không âm; duy nhất (sân, đối tượng); mặc định duy nhất và gắn platform_default', async () => {
    const c = await course();
    const ins = `INSERT INTO audience_configs (course_id, audience, min_players, max_players, source, reference_price_per_person_vnd) VALUES ($1, $2, $3, $4, $5, $6)`;
    await rejects(ins, [c, 'team', 5, 4, 'partner', null], '23514');
    await rejects(ins, [c, 'team', 5, 20, 'partner', -1], '23514');
    await q(ins, [c, 'team', 5, 20, 'partner', 2500000]);
    await rejects(ins, [c, 'team', 6, 20, 'admin', null], '23505');
    await rejects(ins, [null, 'single_join', 2, 4, 'platform_default', null], '23505');
    // a real course may not have source platform_default, and the default may not be tied to a course
    await rejects(ins, [c, 'single_join', 2, 4, 'platform_default', null], '23514');
    await rejects(ins, [null, 'team', 2, 4, 'admin', null], '23514');
  });

  test('Course: công bố phải đủ holes, toạ độ và khu vực; bản nháp được thiếu', async () => {
    await q(`INSERT INTO courses (name, address, source) VALUES ('Nháp', 'x', 'directory')`);
    await rejects(`INSERT INTO courses (name, address, source, status) VALUES ('Thiếu', 'y', 'directory', 'published')`, [], '23514');
    await rejects(`INSERT INTO courses (name, address, source, holes) VALUES ('Lỗ lạ', 'z', 'directory', 10)`, [], '23514');
  });

  test('Course: khung giờ lặp theo thứ trong tuần (thứ 1–7, giờ mở < giờ đóng)', async () => {
    const c = await course();
    const ins = `INSERT INTO course_time_windows (course_id, kind, weekdays, opens_at, closes_at) VALUES ($1, $2, $3::smallint[], $4, $5)`;
    await q(ins, [c, 'opening', '{1,2,3,4,5,6,7}', '05:30', '18:00']);
    await q(ins, [c, 'intake', '{6,7}', '06:00', '09:00']);
    await rejects(ins, [c, 'intake', '{}', '06:00', '09:00'], '23514');
    await rejects(ins, [c, 'intake', '{8}', '06:00', '09:00'], '23514');
    await rejects(ins, [c, 'intake', '{1}', '09:00', '06:00'], '23514');
    await rejects(ins, [c, 'other', '{1}', '06:00', '09:00'], '23514');
  });

  test('FlightPurpose: mã đúng mẫu; Flight chỉ nhận mã có trong danh mục', async () => {
    await rejects(`INSERT INTO flight_purposes (code, label) VALUES ('Giao Luu', 'x')`, [], '23514');
    await q(`INSERT INTO flight_purposes (code, label, sort_order) VALUES ('charity', 'Từ thiện', 4)`);
    const c = await course();
    const h = await user();
    await rejects(
      `INSERT INTO flights (host_id, course_id, tee_time, audience, capacity, min_players, recruit_deadline, purpose)
       VALUES ($1, $2, now() + interval '2 days', 'single_join', 4, 2, now() + interval '1 day', 'khong_co')`, [h, c], '23503');
    await q(
      `INSERT INTO flights (host_id, course_id, tee_time, audience, capacity, min_players, recruit_deadline, purpose)
       VALUES ($1, $2, now() + interval '2 days', 'single_join', 4, 2, now() + interval '1 day', 'charity')`, [h, c]);
  });

  test('PartnerClaim: một yêu cầu đang chờ cho mỗi (người, sân); xử lý phải có người và thời điểm; từ chối phải có lý do', async () => {
    const c = await course();
    const u = await user('partner');
    const adm = await user('admin_operator');
    const ins = `INSERT INTO partner_claims (applicant_id, course_id, position_at_course) VALUES ($1, $2, 'Quản lý')`;
    await q(ins, [u, c]);
    await rejects(ins, [u, c], '23505');
    await rejects(`UPDATE partner_claims SET status = 'verified' WHERE applicant_id = $1`, [u], '23514');
    await rejects(`UPDATE partner_claims SET status = 'rejected', decided_by = $2, decided_at = now() WHERE applicant_id = $1`, [u, adm], '23514');
    await q(`UPDATE partner_claims SET status = 'rejected', reject_reason = 'Không gọi được', decided_by = $2, decided_at = now() WHERE applicant_id = $1`, [u, adm]);
    await q(ins, [u, c]); // after a rejection, resubmitting is allowed
  });

  test('IdempotencyKey: khoá gắn theo người gọi, cùng người cùng khoá thì từ chối', async () => {
    const a = await user();
    const b = await user();
    const ins = `INSERT INTO idempotency_keys (user_id, key, request_hash) VALUES ($1, 'k1', 'h')`;
    await q(ins, [a]);
    await rejects(ins, [a], '23505');
    await q(ins, [b]);
    const { rows } = await q(`SELECT expires_at - created_at = interval '24 hours' AS ok FROM idempotency_keys WHERE user_id = $1`, [a]);
    assert.equal(rows[0].ok, true);
  });

  test('CoursePermission: một quyền hiệu lực cho mỗi (sân, người); thu hồi rồi cấp lại được', async () => {
    const c = await course();
    const u = await user('partner');
    const admin1 = await user('admin_manager');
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
      `INSERT INTO flights (host_id, course_id, tee_time, audience, capacity, min_players, recruit_deadline, purpose)
       VALUES ($1, $2, now() + interval '2 days', 'single_join', 2, 3, now() + interval '1 day', 'social')`, [h, c], '23514');
    const f = await flight(h, c);
    await rejects(`UPDATE flights SET status = 'cancelled' WHERE id = $1`, [f], '23514');
    await rejects(`UPDATE flights SET status = 'cancelled', cancel_reason = 'host' WHERE id = $1`, [f], '23514');
    await q(`UPDATE flights SET status = 'cancelled', cancel_reason = 'host', cancelled_by = $2, cancelled_at = now() WHERE id = $1`, [f, h]);
    const f2 = await flight(h, c, { status: 'confirmed' });
    await rejects(`UPDATE flights SET status = 'completed' WHERE id = $1`, [f2], '23514');
    await q(`UPDATE flights SET status = 'completed', attendance_recorded_by = $2, attendance_recorded_at = now() WHERE id = $1`, [f2, h]);
  });

  test('Flight (API): capacity và min_players tối thiểu 2; mô tả ≤ 500 ký tự; hạn tuyển phải trước giờ chơi', async () => {
    const c = await course();
    const h = await user();
    const ins = `INSERT INTO flights (host_id, course_id, tee_time, audience, capacity, min_players, recruit_deadline, purpose, description)
       VALUES ($1, $2, now() + interval '2 days', 'single_join', $3, $4, now() + $5::interval, 'social', $6)`;
    await rejects(ins, [h, c, 4, 1, '1 day', null], '23514');
    await rejects(ins, [h, c, 1, 1, '1 day', null], '23514');
    await rejects(ins, [h, c, 4, 2, '3 days', null], '23514');
    await rejects(ins, [h, c, 4, 2, '1 day', 'x'.repeat(501)], '23514');
    await q(ins, [h, c, 4, 2, '1 day', 'x'.repeat(500)]);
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

  test('Flight: người đi cùng chiếm chỗ nhưng Host cũng chiếm một chỗ (WF-02B, BR-02)', async () => {
    const c = await course();
    const h = await user();
    const f = await flight(h, c, { capacity: 4 });
    await q(`UPDATE flights SET companions_count = 3 WHERE id = $1`, [f]); // Host + 3 = 4, exactly full
    await rejects(`UPDATE flights SET companions_count = 4 WHERE id = $1`, [f], '23514');
    await rejects(`UPDATE flights SET companions_count = -1 WHERE id = $1`, [f], '23514');
  });

  test('Flight: cờ dưới tối thiểu chỉ có khi confirmed; mở tuyển lại phải tắt cờ (WF-10)', async () => {
    const c = await course();
    const h = await user();
    const f = await flight(h, c, { status: 'confirmed' });
    await q(`UPDATE flights SET below_min_flag = true WHERE id = $1`, [f]);
    await rejects(`UPDATE flights SET status = 'recruiting' WHERE id = $1`, [f], '23514'); // forgot to clear the flag
    await q(`UPDATE flights SET status = 'recruiting', below_min_flag = false WHERE id = $1`, [f]);
    const f2 = await flight(h, c, { status: 'recruiting' });
    await rejects(`UPDATE flights SET below_min_flag = true WHERE id = $1`, [f2], '23514');
    const { rows } = await q(`SELECT nobody_played_flag FROM flights WHERE id = $1`, [f2]);
    assert.equal(rows[0].nobody_played_flag, false);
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
    // after withdrawing/declining, requesting again is allowed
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

  test('FlightMember: đúng một Host mỗi Flight; lời nhắn ≤ 300 ký tự', async () => {
    const c = await course();
    const h = await user();
    const g = await user();
    const f = await flight(h, c);
    await q(`INSERT INTO flight_members (flight_id, user_id, status, is_host) VALUES ($1, $2, 'accepted', true)`, [f, h]);
    await rejects(`INSERT INTO flight_members (flight_id, user_id, status, is_host) VALUES ($1, $2, 'accepted', true)`, [f, g], '23505');
    await rejects(`INSERT INTO flight_members (flight_id, user_id, status, message) VALUES ($1, $2, 'requested', $3)`, [f, g, 'x'.repeat(301)], '23514');
    await q(`INSERT INTO flight_members (flight_id, user_id, status, message) VALUES ($1, $2, 'requested', $3)`, [f, g, 'x'.repeat(300)]);
  });

  test('FlightMember: attended/no_show phải có người và thời điểm ghi nhận (BR-12)', async () => {
    const c = await course();
    const h = await user();
    const g = await user();
    const f = await flight(h, c);
    await rejects(`INSERT INTO flight_members (flight_id, user_id, status) VALUES ($1, $2, 'attended')`, [f, g], '23514');
    await q(`INSERT INTO flight_members (flight_id, user_id, status, attendance_by, attendance_at) VALUES ($1, $2, 'no_show', $3, now())`, [f, g, h]);
  });

  const reqIns = `INSERT INTO course_requests (flight_id, course_id, schedule_version, requested_tee_time, player_count, host_phone_consent_at, reply_due_at, status)
       VALUES ($1, $2, $3, now() + interval '5 days', 4, now(), now() + interval '24 hours', $4)`;

  test('CourseRequest: mỗi Flight chỉ một yêu cầu hoạt động; huỷ rồi gửi lại được', async () => {
    const c = await course();
    const h = await user();
    const f = await flight(h, c);
    await q(reqIns, [f, c, 1, 'pending']);
    await rejects(reqIns, [f, c, 1, 'pending'], '23505');
    await rejects(reqIns, [f, c, 2, 'pending'], '23505'); // changing the schedule version still does not allow two active requests
    await q(`UPDATE course_requests SET status = 'cancelled' WHERE flight_id = $1`, [f]);
    await q(reqIns, [f, c, 2, 'pending']);
  });

  test('CourseRequest: Host phải đồng ý chia sẻ số điện thoại khi gửi (Q4)', async () => {
    const c = await course();
    const h = await user();
    const f = await flight(h, c);
    await rejects(
      `INSERT INTO course_requests (flight_id, course_id, schedule_version, requested_tee_time, player_count, reply_due_at)
       VALUES ($1, $2, 1, now(), 4, now())`, [f, c], '23502');
    await rejects(
      `INSERT INTO course_requests (flight_id, course_id, schedule_version, requested_tee_time, player_count, host_phone_consent_at, reply_due_at)
       VALUES ($1, $2, 1, now(), 0, now(), now())`, [f, c], '23514');
  });

  test('CourseRequest: confirmed cần nguồn và người xác nhận (BR-07); rejected cần lý do; change_requested cần giờ đề xuất', async () => {
    const c = await course();
    const h = await user();
    const f = await flight(h, c);
    await q(reqIns, [f, c, 1, 'pending']);
    const upd = (set, params = []) => q(`UPDATE course_requests SET ${set} WHERE flight_id = $1`, [f, ...params]);
    await rejects(`UPDATE course_requests SET status = 'confirmed', responded_by = $2, responded_at = now() WHERE flight_id = $1`, [f, h], '23514');
    await rejects(`UPDATE course_requests SET status = 'confirmed', confirmed_via = 'partner' WHERE flight_id = $1`, [f], '23514');
    await rejects(`UPDATE course_requests SET status = 'rejected', responded_by = $2, responded_at = now() WHERE flight_id = $1`, [f, h], '23514');
    await rejects(`UPDATE course_requests SET status = 'change_requested', responded_by = $2, responded_at = now() WHERE flight_id = $1`, [f, h], '23514');
    await upd(`status = 'change_requested', proposed_tee_time = now() + interval '6 days', responded_by = $2, responded_at = now()`, [h]);
    await upd(`status = 'confirmed', confirmed_via = 'admin_external', responded_by = $2, responded_at = now()`, [h]);
  });

  test('CourseRequest: thu hồi xác nhận ghi đủ người, lý do, thời điểm và đưa yêu cầu về cancelled', async () => {
    const c = await course();
    const h = await user();
    const p = await user('partner');
    const f = await flight(h, c);
    await q(reqIns, [f, c, 1, 'pending']);
    await q(`UPDATE course_requests SET status = 'confirmed', confirmed_via = 'partner', responded_by = $2, responded_at = now() WHERE flight_id = $1`, [f, p]);
    // missing reason or missing revoker is rejected
    await rejects(`UPDATE course_requests SET status = 'cancelled', revoked_at = now(), revoked_by = $2 WHERE flight_id = $1`, [f, p], '23514');
    await rejects(`UPDATE course_requests SET status = 'cancelled', revoked_at = now(), revoke_reason = 'x' WHERE flight_id = $1`, [f], '23514');
    await q(`UPDATE course_requests SET status = 'cancelled', revoked_at = now(), revoked_by = $2, revoke_reason = 'Sân kín lịch' WHERE flight_id = $1`, [f, p]);
    await q(reqIns, [f, c, 1, 'pending']); // Host may send a new request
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

  test('MaintenanceNotice: kết thúc có thể trống, nếu có thì không trước lúc bắt đầu', async () => {
    const c = await course();
    const ins = `INSERT INTO course_notices (course_id, title, message, starts_at, ends_at) VALUES ($1, 'Bảo trì', 'x', $2, $3)`;
    await rejects(ins, [c, '2026-12-10T07:00:00+07:00', '2026-12-10T06:00:00+07:00'], '23514');
    await q(ins, [c, '2026-12-10T07:00:00+07:00', null]);
    await q(ins, [c, '2026-12-10T07:00:00+07:00', '2026-12-10T12:00:00+07:00']);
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
      `INSERT INTO flights (host_id, course_id, tee_time, audience, capacity, min_players, recruit_deadline, purpose)
       VALUES (gen_random_uuid(), gen_random_uuid(), now() + interval '2 days', 'single_join', 4, 2, now() + interval '1 day', 'social')`, [], '23503');
  });
});
