import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';
import { runMigrations } from '../scripts/migrate.mjs';

const base = process.env.DATABASE_URL;
if (!base) throw new Error('Thiếu DATABASE_URL');

const dbName = `flygolf_t19_t20_${randomBytes(4).toString('hex')}`;
const url = new URL(base);
url.pathname = `/${dbName}`;
let admin, db, app, origin;
const OTP = '123456';

before(async () => {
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
});

after(async () => {
  await app?.close();
  await db?.end();
  await admin?.query(`DROP DATABASE IF EXISTS ${dbName} WITH (FORCE)`);
  await admin?.end();
});

async function call(method, path, { body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (token) headers.authorization = `Bearer ${token}`;
  const res = await fetch(`${origin}/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) : null };
}

async function loginAs(phone, roles, displayName, isTest = false) {
  await db.query(
    `INSERT INTO users (phone, display_name, roles, is_test) VALUES ($1, $2, $3, $4)
     ON CONFLICT (phone) DO UPDATE SET roles = EXCLUDED.roles, status = 'active', is_test = EXCLUDED.is_test`,
    [phone, displayName, roles, isTest],
  );
  const reqRes = await call('POST', '/v1/auth/otp/request', { body: { phone } });
  assert.equal(reqRes.status, 200);
  const verRes = await call('POST', '/v1/auth/otp/verify', {
    body: { phone, code: OTP, client: 'mobile' },
  });
  assert.equal(verRes.status, 200);
  return { token: verRes.json.tokens.accessToken, userId: verRes.json.user.id };
}

async function seedCourse() {
  let area = (await db.query(`SELECT id FROM areas LIMIT 1`)).rows[0];
  if (!area) {
    area = (
      await db.query(`INSERT INTO areas (name, city, sort_order) VALUES ('Long Biên', 'Hà Nội', 1) RETURNING id`)
    ).rows[0];
  }
  const res = await db.query(
    `INSERT INTO courses (name, address, area_id, holes, latitude, longitude, status, operating_status, source)
     VALUES ($1, $2, $3, 18, 10.8, 106.6, 'published', 'active', 'admin')
     RETURNING id`,
    [`Sân Test ${randomBytes(3).toString('hex')}`, `Địa chỉ ${randomBytes(3).toString('hex')}`, area.id],
  );
  return res.rows[0].id;
}

describe('T19 Báo cáo, Chặn & Giới hạn spam; T20 Funnel & Điểm danh', () => {
  test('T19: Chặn người dùng hai chiều, tự chặn, bỏ chặn và sự kiện user.blocked', async () => {
    const courseId = await seedCourse();
    const host = await loginAs('+84901111001', ['golfer'], 'Host A');
    const guest = await loginAs('+84901111002', ['golfer'], 'Guest B');

    const teeTime = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const recruitDeadline = new Date(Date.now() + 10 * 60 * 60 * 1000).toISOString();
    const flightRes = await call('POST', '/v1/flights', {
      token: host.token,
      body: {
        courseId,
        teeTime,
        recruitDeadline,
        audience: 'single_join',
        capacity: 4,
        minPlayers: 2,
        purpose: 'social',
      },
    });
    assert.equal(flightRes.status, 201);
    const flightId = flightRes.json.id;

    // Self-block -> 422
    const selfBlock = await call('POST', '/v1/me/blocks', {
      token: host.token,
      body: { userId: host.userId },
    });
    assert.equal(selfBlock.status, 422);

    // Non-existent user -> 404
    const missingBlock = await call('POST', '/v1/me/blocks', {
      token: host.token,
      body: { userId: randomUUID() },
    });
    assert.equal(missingBlock.status, 404);

    // Block guest -> 200 and idempotent
    const blk1 = await call('POST', '/v1/me/blocks', {
      token: host.token,
      body: { userId: guest.userId },
    });
    assert.equal(blk1.status, 200);
    assert.equal(blk1.json.userId, guest.userId);

    const blk2 = await call('POST', '/v1/me/blocks', {
      token: host.token,
      body: { userId: guest.userId },
    });
    assert.equal(blk2.status, 200);

    // Only one user.blocked event emitted
    const evRes = await db.query(
      `SELECT count(*)::int AS cnt FROM events WHERE type = 'user.blocked' AND actor_id = $1 AND entity_id = $2`,
      [host.userId, guest.userId],
    );
    assert.equal(evRes.rows[0].cnt, 1);

    // List blocks
    const listBlk = await call('GET', '/v1/me/blocks', { token: host.token });
    assert.equal(listBlk.status, 200);
    assert.equal(listBlk.json.total, 1);
    assert.equal(listBlk.json.items[0].userId, guest.userId);

    // Guest cannot see host's flight (BR-14)
    const hiddenDetail = await call('GET', `/v1/flights/${flightId}`, { token: guest.token });
    assert.equal(hiddenDetail.status, 404);

    // Unblock -> 204 and flight becomes visible again
    const unblk = await call('DELETE', `/v1/me/blocks/${guest.userId}`, { token: host.token });
    assert.equal(unblk.status, 204);
    const unblkAgain = await call('DELETE', `/v1/me/blocks/${guest.userId}`, { token: host.token });
    assert.equal(unblkAgain.status, 204);

    const visibleDetail = await call('GET', `/v1/flights/${flightId}`, { token: guest.token });
    assert.equal(visibleDetail.status, 200);
  });

  test('T19: Báo cáo người dùng/Flight, giới hạn spam 429 và Admin xử lý khóa tài khoản', async () => {
    const reporter = await loginAs('+84902222001', ['golfer'], 'Reporter');
    const badUser = await loginAs('+84902222002', ['golfer'], 'Bad User');
    const adminUser = await loginAs('+84902222003', ['admin_manager'], 'Admin');

    // Self-report -> 422
    const selfRep = await call('POST', '/v1/reports', {
      token: reporter.token,
      body: { targetType: 'user', targetId: reporter.userId, reason: 'Tự báo cáo' },
    });
    assert.equal(selfRep.status, 422);

    // Golfer cannot view admin queue -> 403
    const forbiddenAdmin = await call('GET', '/v1/admin/reports', { token: reporter.token });
    assert.equal(forbiddenAdmin.status, 403);

    // Create 5 reports (daily limit = 5)
    let firstReportId;
    for (let i = 0; i < 5; i++) {
      const r = await call('POST', '/v1/reports', {
        token: reporter.token,
        body: { targetType: 'user', targetId: badUser.userId, reason: `Spam ${i + 1}` },
      });
      assert.equal(r.status, 201);
      assert.equal(r.json.reporterId, undefined);
      if (i === 0) firstReportId = r.json.id;
    }

    // 6th report in 24h -> 429 RATE_LIMITED
    const rateLimitedRep = await call('POST', '/v1/reports', {
      token: reporter.token,
      body: { targetType: 'user', targetId: badUser.userId, reason: 'Spam 6' },
    });
    assert.equal(rateLimitedRep.status, 429);
    assert.equal(rateLimitedRep.json.code, 'RATE_LIMITED');

    // Admin lists open reports
    const queue = await call('GET', '/v1/admin/reports?status=open', { token: adminUser.token });
    assert.equal(queue.status, 200);
    assert.ok(queue.json.total >= 5);

    // Admin handles report and blocks user
    const handleRes = await call('POST', `/v1/admin/reports/${firstReportId}/handle`, {
      token: adminUser.token,
      body: { status: 'handled', blockUser: true, note: 'Xác minh vi phạm' },
    });
    assert.equal(handleRes.status, 200);
    assert.equal(handleRes.json.status, 'handled');
    assert.equal(handleRes.json.handledBy.id, adminUser.userId);

    // Re-handling -> 409 INVALID_STATE
    const rehandle = await call('POST', `/v1/admin/reports/${firstReportId}/handle`, {
      token: adminUser.token,
      body: { status: 'dismissed' },
    });
    assert.equal(rehandle.status, 409);

    // Blocked user's token is revoked -> /me returns 401/403
    const badMe = await call('GET', '/v1/me', { token: badUser.token });
    assert.ok(badMe.status === 401 || badMe.status === 403);

    // Audit log & report.handled event recorded
    const audit = await db.query(
      `SELECT action FROM audit_logs WHERE target_type = 'report' AND target_id = $1`,
      [firstReportId],
    );
    assert.equal(audit.rows[0].action, 'report.handled');
  });

  test('T19: Giới hạn spam tạo Flight trong ngày (429 RATE_LIMITED)', async () => {
    const courseId = await seedCourse();
    const spammer = await loginAs('+84903333001', ['golfer'], 'Flight Spammer');
    const teeTime = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const recruitDeadline = new Date(Date.now() + 10 * 60 * 60 * 1000).toISOString();

    for (let i = 0; i < 10; i++) {
      const res = await call('POST', '/v1/flights', {
        token: spammer.token,
        body: {
          courseId,
          teeTime,
          recruitDeadline,
          audience: 'single_join',
          capacity: 4,
          minPlayers: 2,
          purpose: 'social',
        },
      });
      assert.equal(res.status, 201);
    }

    const blocked = await call('POST', '/v1/flights', {
      token: spammer.token,
      body: {
        courseId,
        teeTime,
        recruitDeadline,
        audience: 'single_join',
        capacity: 4,
        minPlayers: 2,
        purpose: 'social',
      },
    });
    assert.equal(blocked.status, 429);
    assert.equal(blocked.json.code, 'RATE_LIMITED');
  });

  test('T20: Ghi sự kiện funnel đầy đủ từ tạo -> xin vào -> duyệt -> sân xác nhận -> điểm danh -> hoàn thành & hủy có lý do', async () => {
    const courseId = await seedCourse();
    const host = await loginAs('+84904444001', ['golfer'], 'Host Test', true);
    const guest = await loginAs('+84904444002', ['golfer'], 'Guest Test', true);
    const partner = await loginAs('+84904444003', ['partner'], 'Partner Test');

    await db.query(
      `INSERT INTO course_permissions (course_id, user_id, role, granted_by)
       VALUES ($1, $2, 'manager', $2)`,
      [courseId, partner.userId],
    );

    const teeTime = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const recruitDeadline = new Date(Date.now() + 10 * 60 * 60 * 1000).toISOString();

    // 1. Create flight -> flight.created
    const createRes = await call('POST', '/v1/flights', {
      token: host.token,
      body: {
        courseId,
        teeTime,
        recruitDeadline,
        audience: 'single_join',
        capacity: 4,
        minPlayers: 2,
        purpose: 'social',
      },
    });
    assert.equal(createRes.status, 201);
    const flightId = createRes.json.id;
    const hostMemberId = createRes.json.members[0].id;

    // 2. Join request -> flight.member_requested
    const joinRes = await call('POST', `/v1/flights/${flightId}/join-requests`, {
      token: guest.token,
      body: { message: 'Xin ghép flight' },
    });
    assert.equal(joinRes.status, 201);
    const guestMemberId = joinRes.json.viewer.memberId;

    // 3. Accept -> flight.member_accepted & flight.ready
    const accRes = await call('POST', `/v1/flights/${flightId}/members/${guestMemberId}/accept`, {
      token: host.token,
    });
    assert.equal(accRes.status, 200);
    assert.equal(accRes.json.status, 'ready');

    // 4. Send course request -> course_request.sent
    const sendCr = await call('POST', `/v1/flights/${flightId}/course-request`, {
      token: host.token,
      body: { hostPhoneConsent: true },
    });
    assert.equal(sendCr.status, 201);
    const requestId = sendCr.json.courseRequest.id;

    // 5. Partner confirms -> course_request.confirmed & flight.confirmed
    const confirmCr = await call('POST', `/v1/partner/course-requests/${requestId}/confirm`, {
      token: partner.token,
    });
    assert.equal(confirmCr.status, 200);

    // 6. Attendance before teeTime -> 409 INVALID_STATE
    const earlyAtt = await call('POST', `/v1/flights/${flightId}/attendance`, {
      token: host.token,
      body: {
        items: [
          { memberId: hostMemberId, status: 'attended' },
          { memberId: guestMemberId, status: 'no_show' },
        ],
      },
    });
    assert.equal(earlyAtt.status, 409);

    // Backdate tee_time & recruit_deadline to simulate post-play
    await db.query(
      `UPDATE flights
          SET tee_time = now() - interval '2 hours',
              recruit_deadline = now() - interval '14 hours'
        WHERE id = $1`,
      [flightId],
    );

    // Non-host cannot record attendance -> 403
    const nonHostAtt = await call('POST', `/v1/flights/${flightId}/attendance`, {
      token: guest.token,
      body: {
        items: [
          { memberId: hostMemberId, status: 'attended' },
          { memberId: guestMemberId, status: 'attended' },
        ],
      },
    });
    assert.equal(nonHostAtt.status, 403);

    // Incomplete list -> 422
    const partialAtt = await call('POST', `/v1/flights/${flightId}/attendance`, {
      token: host.token,
      body: { items: [{ memberId: hostMemberId, status: 'attended' }] },
    });
    assert.equal(partialAtt.status, 422);

    // Valid attendance -> 200 completed
    const okAtt = await call('POST', `/v1/flights/${flightId}/attendance`, {
      token: host.token,
      body: {
        items: [
          { memberId: hostMemberId, status: 'attended' },
          { memberId: guestMemberId, status: 'no_show' },
        ],
      },
    });
    assert.equal(okAtt.status, 200);
    assert.equal(okAtt.json.status, 'completed');
    assert.equal(okAtt.json.attendanceRecordedBy.id, host.userId);

    // Update attendance within 7 days -> must NOT duplicate flight.completed or member.attended/member.no_show
    const editAtt = await call('POST', `/v1/flights/${flightId}/attendance`, {
      token: host.token,
      body: {
        items: [
          { memberId: hostMemberId, status: 'attended' },
          { memberId: guestMemberId, status: 'attended' },
        ],
      },
    });
    assert.equal(editAtt.status, 200);
    assert.equal(editAtt.json.status, 'completed');

    // Verify all funnel events recorded with is_test = true and no duplicate completed/member events
    const evRows = await db.query(
      `SELECT type, payload, is_test FROM events WHERE entity_id IN ($1, $2) ORDER BY occurred_at ASC`,
      [flightId, requestId],
    );
    const types = evRows.rows.map((r) => r.type);
    for (const expected of [
      'flight.created',
      'flight.member_requested',
      'flight.ready',
      'flight.member_accepted',
      'course_request.sent',
      'flight.confirmed',
      'course_request.confirmed',
      'member.attended',
      'member.no_show',
      'flight.completed',
      'flight.attendance_updated',
    ]) {
      assert.ok(types.includes(expected), `Thiếu sự kiện funnel: ${expected}`);
    }
    assert.equal(types.filter((t) => t === 'flight.completed').length, 1);
    assert.equal(types.filter((t) => t === 'member.attended').length, 1);
    assert.equal(types.filter((t) => t === 'member.no_show').length, 1);
    assert.equal(types.filter((t) => t === 'flight.attendance_updated').length, 1);
    assert.ok(evRows.rows.every((r) => r.is_test === true), 'Mọi sự kiện phải kế thừa is_test = true');

    // Ready flight (without course confirmation) can also record attendance after tee_time
    const readyRes = await call('POST', '/v1/flights', {
      token: host.token,
      body: {
        courseId,
        teeTime,
        recruitDeadline,
        audience: 'single_join',
        capacity: 4,
        minPlayers: 2,
        purpose: 'social',
      },
    });
    assert.equal(readyRes.status, 201);
    const readyFlightId = readyRes.json.id;
    const readyHostMemberId = readyRes.json.members[0].id;
    const readyJoin = await call('POST', `/v1/flights/${readyFlightId}/join-requests`, {
      token: guest.token,
      body: { message: 'Xin vào flight ready' },
    });
    assert.equal(readyJoin.status, 201);
    const readyGuestMemberId = readyJoin.json.viewer.memberId;
    const readyAcc = await call('POST', `/v1/flights/${readyFlightId}/members/${readyGuestMemberId}/accept`, {
      token: host.token,
    });
    assert.equal(readyAcc.status, 200);
    assert.equal(readyAcc.json.status, 'ready');
    // Send a pending course request before tee_time so we verify it is cancelled on attendance
    const readyCr = await call('POST', `/v1/flights/${readyFlightId}/course-request`, {
      token: host.token,
      body: { hostPhoneConsent: true },
    });
    assert.equal(readyCr.status, 201);
    const readyReqId = readyCr.json.courseRequest.id;
    await db.query(
      `UPDATE flights
          SET tee_time = now() - interval '2 hours',
              recruit_deadline = now() - interval '14 hours'
        WHERE id = $1`,
      [readyFlightId],
    );
    const readyDetail = await call('GET', `/v1/flights/${readyFlightId}`, { token: host.token });
    assert.equal(readyDetail.status, 200);
    assert.ok(readyDetail.json.allowedActions.includes('record_attendance'));
    const readyAtt = await call('POST', `/v1/flights/${readyFlightId}/attendance`, {
      token: host.token,
      body: {
        items: [
          { memberId: readyHostMemberId, status: 'attended' },
          { memberId: readyGuestMemberId, status: 'attended' },
        ],
      },
    });
    assert.equal(readyAtt.status, 200);
    assert.equal(readyAtt.json.status, 'completed');

    // Pending course request was automatically cancelled and partner cannot confirm it
    const reqAfter = await db.query(`SELECT status FROM course_requests WHERE id = $1`, [readyReqId]);
    assert.equal(reqAfter.rows[0].status, 'cancelled');
    const crCancelEv = await db.query(
      `SELECT payload FROM events WHERE entity_id = $1 AND type = 'course_request.cancelled'`,
      [readyReqId],
    );
    assert.equal(crCancelEv.rows[0].payload.reason, 'flight_completed');
    const confirmAfterDone = await call('POST', `/v1/partner/course-requests/${readyReqId}/confirm`, {
      token: partner.token,
    });
    assert.equal(confirmAfterDone.status, 409);

    // Direct test: confirmRequest blocked if flight already passed tee_time even while course_request is still pending
    const pastRes = await call('POST', '/v1/flights', {
      token: host.token,
      body: {
        courseId,
        teeTime,
        recruitDeadline,
        audience: 'single_join',
        capacity: 4,
        minPlayers: 2,
        purpose: 'social',
      },
    });
    assert.equal(pastRes.status, 201);
    const pastFlightId = pastRes.json.id;
    const pastCr = await call('POST', `/v1/flights/${pastFlightId}/course-request`, {
      token: host.token,
      body: { hostPhoneConsent: true },
    });
    assert.equal(pastCr.status, 201);
    const pastReqId = pastCr.json.courseRequest.id;
    await db.query(
      `UPDATE flights
          SET tee_time = now() - interval '1 hour',
              recruit_deadline = now() - interval '13 hours'
        WHERE id = $1`,
      [pastFlightId],
    );
    const lateConfirm = await call('POST', `/v1/partner/course-requests/${pastReqId}/confirm`, {
      token: partner.token,
    });
    assert.equal(lateConfirm.status, 409);

    // Withdraw event includes reason in payload
    const wRes = await call('POST', '/v1/flights', {
      token: host.token,
      body: {
        courseId,
        teeTime,
        recruitDeadline,
        audience: 'single_join',
        capacity: 4,
        minPlayers: 2,
        purpose: 'social',
      },
    });
    assert.equal(wRes.status, 201);
    const wJoin = await call('POST', `/v1/flights/${wRes.json.id}/join-requests`, {
      token: guest.token,
      body: { message: 'Xin vào' },
    });
    assert.equal(wJoin.status, 201);
    const wAcc = await call('POST', `/v1/flights/${wRes.json.id}/members/${wJoin.json.viewer.memberId}/accept`, {
      token: host.token,
    });
    assert.equal(wAcc.status, 200);
    const wOut = await call('POST', `/v1/flights/${wRes.json.id}/withdraw`, {
      token: guest.token,
      body: { reason: 'Bận đột xuất' },
    });
    assert.equal(wOut.status, 200);
    const withdrawEv = await db.query(
      `SELECT payload FROM events WHERE entity_id = $1 AND type = 'flight.member_withdrawn'`,
      [wRes.json.id],
    );
    assert.equal(withdrawEv.rows[0].payload.reason, 'Bận đột xuất');

    // 7. Cancel another flight and verify cancel reason in flight.cancelled payload
    const f2Res = await call('POST', '/v1/flights', {
      token: host.token,
      body: {
        courseId,
        teeTime,
        recruitDeadline,
        audience: 'single_join',
        capacity: 4,
        minPlayers: 2,
        purpose: 'social',
      },
    });
    assert.equal(f2Res.status, 201);
    const cancelRes = await call('POST', `/v1/flights/${f2Res.json.id}/cancel`, {
      token: host.token,
      body: { reason: 'Trời mưa bão' },
    });
    assert.equal(cancelRes.status, 200);

    const cancelEv = await db.query(
      `SELECT payload FROM events WHERE entity_id = $1 AND type = 'flight.cancelled'`,
      [f2Res.json.id],
    );
    assert.equal(cancelEv.rows[0].payload.reason, 'Trời mưa bão');
  });
});
