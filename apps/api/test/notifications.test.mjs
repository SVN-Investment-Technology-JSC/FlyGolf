import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { runMigrations } from '../scripts/migrate.mjs';

const base = process.env.DATABASE_URL;
if (!base) throw new Error('Thiếu DATABASE_URL');

const dbName = `flygolf_nt_${randomBytes(4).toString('hex')}`;
const url = new URL(base);
url.pathname = `/${dbName}`;
let admin, db, app, origin;
let jobsService, pushSender, emailSender;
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
  const { NotificationJobsService } = await import('../dist/notifications/notification-jobs.service.js');
  const { LogPushSender, LogEmailSender } = await import('../dist/notifications/notification-senders.js');
  const { Logger } = await import('@nestjs/common');

  app = await NestFactory.create(AppModule, { logger: false });
  Logger.overrideLogger(false);
  app.setGlobalPrefix('api');
  app.useGlobalFilters(new ApiErrorFilter());
  await app.listen(0, '127.0.0.1');
  origin = await app.getUrl();

  jobsService = app.get(NotificationJobsService);
  pushSender = app.get(LogPushSender);
  emailSender = app.get(LogEmailSender);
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

async function loginAs(phone, roles, displayName, email = null) {
  await db.query(
    `INSERT INTO users (phone, display_name, roles, email) VALUES ($1, $2, $3, $4)
     ON CONFLICT (phone) DO UPDATE SET roles = EXCLUDED.roles, email = EXCLUDED.email RETURNING id`,
    [phone, displayName, roles, email],
  );
  await call('POST', '/v1/auth/otp/request', { body: { phone } });
  const r = await call('POST', '/v1/auth/otp/verify', { body: { phone, code: OTP, client: 'mobile' } });
  assert.equal(r.status, 200);
  return { userId: r.json.user.id, token: r.json.tokens.accessToken, phone, email };
}

function futureIso(hoursFromNow) {
  return new Date(Date.now() + hoursFromNow * 3600_000).toISOString();
}

describe('T16 Thông báo (in_app, push, email) & Jobs chạy lại an toàn', () => {
  let host, memberA, partnerA, adminOp;
  let areaId, courseId;

  before(async () => {
    host = await loginAs('+84984444101', ['golfer'], 'Host T16', 'host.t16@example.com');
    memberA = await loginAs('+84984444102', ['golfer'], 'Member T16', 'member.t16@example.com');
    partnerA = await loginAs('+84984444103', ['partner'], 'Partner T16', 'partner.t16@example.com');
    adminOp = await loginAs('+84984444104', ['admin_operator'], 'Admin T16');

    areaId = (
      await db.query(`INSERT INTO areas (name, city, sort_order) VALUES ('Thủ Đức', 'TP. Hồ Chí Minh', 1) RETURNING id`)
    ).rows[0].id;

    courseId = (
      await db.query(
        `INSERT INTO courses (name, area_id, address, latitude, longitude, holes, status, source)
         VALUES ('Sân Thủ Đức T16', $1, 'Thủ Đức, HCM', 10.85, 106.79, 18, 'published', 'directory')
         RETURNING id`,
        [areaId],
      )
    ).rows[0].id;

    await db.query(
      `INSERT INTO course_permissions (course_id, user_id, role, granted_by) VALUES ($1, $2, 'owner', $3)`,
      [courseId, partnerA.userId, adminOp.userId],
    );
  });

  test('1. Đăng ký và thu hồi FCM push device token (0002-S4, 0006)', async () => {
    const rBad = await call('POST', '/v1/me/devices', {
      token: memberA.token,
      body: { pushToken: 'short', platform: 'windows' },
    });
    assert.equal(rBad.status, 422);

    const fcmToken = 'fcm_token_device_0001_abcdefghij';
    const rReg = await call('POST', '/v1/me/devices', {
      token: memberA.token,
      body: { pushToken: fcmToken, platform: 'ios' },
    });
    assert.equal(rReg.status, 204);

    // Upsert same token does not duplicate
    const rUpsert = await call('POST', '/v1/me/devices', {
      token: memberA.token,
      body: { pushToken: fcmToken, platform: 'android' },
    });
    assert.equal(rUpsert.status, 204);
    const devCount = await db.query(`SELECT count(*)::int AS cnt FROM push_devices WHERE token = $1`, [fcmToken]);
    assert.equal(devCount.rows[0].cnt, 1);

    // Register active device for Host as well, and test revoke idempotency
    const tempToken = 'fcm_temp_token_to_revoke_12345';
    await call('POST', '/v1/me/devices', {
      token: host.token,
      body: { pushToken: tempToken, platform: 'ios' },
    });
    const rDel = await call('DELETE', `/v1/me/devices/${tempToken}`, { token: host.token });
    assert.equal(rDel.status, 204);
    const rDelAgain = await call('DELETE', `/v1/me/devices/${tempToken}`, { token: host.token });
    assert.equal(rDelAgain.status, 204);

    const revRes = await db.query(`SELECT revoked_at FROM push_devices WHERE token = $1`, [tempToken]);
    assert.ok(revRes.rows[0].revoked_at !== null);
  });

  test('2. Gửi thông báo in_app + push + email khi duyệt, đổi giờ, xác nhận sân, hủy và đánh dấu đã đọc', async () => {
    pushSender.sent.length = 0;
    emailSender.sent.length = 0;

    const fRes = await call('POST', '/v1/flights', {
      token: host.token,
      body: {
        courseId,
        teeTime: futureIso(12),
        audience: 'single_join',
        capacity: 4,
        minPlayers: 2,
        recruitDeadline: futureIso(6),
        purpose: 'social',
      },
    });
    assert.equal(fRes.status, 201);
    const flightId = fRes.json.id;

    // Member joins -> Host gets member_requested -> Host accepts -> memberA gets in_app + push + email with courseName & teeTime
    await call('POST', `/v1/flights/${flightId}/join-requests`, { token: memberA.token, body: {} });
    const hostNotifsAfterJoin = await call('GET', '/v1/notifications', { token: host.token });
    assert.equal(hostNotifsAfterJoin.json.items.some((n) => n.type === 'member_requested' && n.payload.courseName === 'Sân Thủ Đức T16'), true);
    const detailAfterJoin = await call('GET', `/v1/flights/${flightId}`, { token: host.token });
    const memRow = detailAfterJoin.json.members.find((m) => m.user.id === memberA.userId);

    const rAccept = await call('POST', `/v1/flights/${flightId}/members/${memRow.id}/accept`, {
      token: host.token,
    });
    assert.equal(rAccept.status, 200);
    assert.equal(pushSender.sent.some((p) => p.userId === memberA.userId && p.type === 'member_accepted' && p.payload.courseName === 'Sân Thủ Đức T16'), true);
    assert.equal(emailSender.sent.some((e) => e.userId === memberA.userId && e.type === 'member_accepted'), true);

    // Host sends course request -> Partner gets course_request_new via email + in_app -> Partner confirms -> Host & memberA get course_request_confirmed
    const rCr = await call('POST', `/v1/flights/${flightId}/course-request`, {
      token: host.token,
      body: { hostPhoneConsent: true },
    });
    assert.equal(rCr.status, 201);
    const reqId = rCr.json.courseRequest.id;
    assert.equal(emailSender.sent.some((e) => e.userId === partnerA.userId && e.type === 'course_request_new'), true);

    const rConfirm = await call('POST', `/v1/partner/course-requests/${reqId}/confirm`, {
      token: partnerA.token,
    });
    assert.equal(rConfirm.status, 200);
    assert.equal(
      emailSender.sent.some((e) => e.userId === host.userId && e.type === 'course_request_confirmed'),
      true,
    );
    assert.equal(
      pushSender.sent.some((p) => p.userId === memberA.userId && p.type === 'course_request_confirmed'),
      true,
    );

    // Host reopens recruitment -> edits teeTime by +3 hours (important change) -> memberA gets flight_schedule_changed
    await call('POST', `/v1/flights/${flightId}/reopen-recruitment`, { token: host.token });
    const fAfterReopen = await call('GET', `/v1/flights/${flightId}`, { token: host.token });
    const rPatch = await call('PATCH', `/v1/flights/${flightId}`, {
      token: host.token,
      body: { rowVersion: fAfterReopen.json.rowVersion, teeTime: futureIso(15) },
    });
    assert.equal(rPatch.status, 200);
    assert.equal(
      pushSender.sent.some((p) => p.userId === memberA.userId && p.type === 'flight_schedule_changed'),
      true,
    );

    // Host cancels flight -> memberA gets flight_cancelled
    const rCancel = await call('POST', `/v1/flights/${flightId}/cancel`, {
      token: host.token,
      body: { reason: 'Thời tiết xấu' },
    });
    assert.equal(rCancel.status, 200);
    assert.equal(
      emailSender.sent.some((e) => e.userId === memberA.userId && e.type === 'flight_cancelled'),
      true,
    );

    // Test A2 (course_request_cancelled_by_host) & A3 (member_withdrawn) on a fresh flight
    const f2Res = await call('POST', '/v1/flights', {
      token: host.token,
      body: {
        courseId,
        teeTime: futureIso(20),
        audience: 'single_join',
        capacity: 4,
        minPlayers: 2,
        recruitDeadline: futureIso(10),
        purpose: 'social',
      },
    });
    const f2Id = f2Res.json.id;
    await call('POST', `/v1/flights/${f2Id}/join-requests`, { token: memberA.token, body: {} });
    const f2Detail = await call('GET', `/v1/flights/${f2Id}`, { token: host.token });
    const m2Id = f2Detail.json.members.find((m) => m.user.id === memberA.userId).id;
    await call('POST', `/v1/flights/${f2Id}/members/${m2Id}/accept`, { token: host.token });
    const cr2 = await call('POST', `/v1/flights/${f2Id}/course-request`, {
      token: host.token,
      body: { hostPhoneConsent: true },
    });
    await call('POST', `/v1/partner/course-requests/${cr2.json.courseRequest.id}/confirm`, {
      token: partnerA.token,
    });
    // Member withdraws -> Host gets member_withdrawn with belowMin = true
    const rWith = await call('POST', `/v1/flights/${f2Id}/withdraw`, {
      token: memberA.token,
      body: { reason: 'Bận đột xuất' },
    });
    assert.equal(rWith.status, 200);
    assert.equal(
      emailSender.sent.some((e) => e.userId === host.userId && e.type === 'member_withdrawn' && e.payload.belowMin === true),
      true,
    );
    // Host cancels flight while course_request is confirmed -> Partner gets course_request_cancelled_by_host
    await call('POST', `/v1/flights/${f2Id}/cancel`, {
      token: host.token,
      body: { reason: 'Hủy nhóm' },
    });
    assert.equal(
      emailSender.sent.some((e) => e.userId === partnerA.userId && e.type === 'course_request_cancelled_by_host'),
      true,
    );

    // In-app list & mark read / read-all
    const rNotifList = await call('GET', '/v1/notifications', { token: memberA.token });
    assert.equal(rNotifList.status, 200);
    assert.equal(rNotifList.json.unreadCount >= 4, true);
    const firstId = rNotifList.json.items[0].id;

    const rReadOne = await call('POST', `/v1/notifications/${firstId}/read`, { token: memberA.token });
    assert.equal(rReadOne.status, 200);
    assert.ok(rReadOne.json.readAt !== null);

    const rReadAll = await call('POST', '/v1/notifications/read-all', { token: memberA.token });
    assert.equal(rReadAll.status, 200);
    assert.equal(rReadAll.json.updatedCount >= 3, true);

    const rAfterAll = await call('GET', '/v1/notifications', { token: memberA.token });
    assert.equal(rAfterAll.json.unreadCount, 0);
  });

  test('3. Job nhắc lịch 24h và Job hết hạn tuyển chạy lại nhiều lần không gửi trùng (NFR-09)', async () => {
    pushSender.sent.length = 0;
    emailSender.sent.length = 0;

    // Create a flight starting in 10 hours (within 24h reminder window) and recruit_deadline in 3 hours
    const fRes = await call('POST', '/v1/flights', {
      token: host.token,
      body: {
        courseId,
        teeTime: futureIso(10),
        audience: 'single_join',
        capacity: 4,
        minPlayers: 2,
        recruitDeadline: futureIso(3),
        purpose: 'social',
      },
    });
    assert.equal(fRes.status, 201);
    const flightId = fRes.json.id;

    // memberA requests to join (stays 'requested' to test expired recruitment auto-decline)
    await call('POST', `/v1/flights/${flightId}/join-requests`, { token: memberA.token, body: {} });

    // Make flight 'ready' via companions/or mark ready for reminder test (Host is accepted)
    await db.query(`UPDATE flights SET status = 'confirmed' WHERE id = $1`, [flightId]);

    // Run 24h reminder job 2 times -> must send only once!
    const rem1 = await jobsService.runTeeTimeReminders(new Date());
    assert.equal(rem1 >= 1, true);
    const sentPushCount1 = pushSender.sent.filter((p) => p.type === 'flight_reminder_24h').length;
    const sentEmailCount1 = emailSender.sent.filter((e) => e.type === 'flight_reminder_24h').length;
    assert.equal(sentEmailCount1 >= 1, true);

    await jobsService.runTeeTimeReminders(new Date());
    const sentPushCount2 = pushSender.sent.filter((p) => p.type === 'flight_reminder_24h').length;
    const sentEmailCount2 = emailSender.sent.filter((e) => e.type === 'flight_reminder_24h').length;
    assert.equal(sentPushCount2, sentPushCount1);
    assert.equal(sentEmailCount2, sentEmailCount1);

    // Bump schedule_version (A6: Host changed teeTime) -> reminder must fire again for the new version
    await db.query(`UPDATE flights SET schedule_version = schedule_version + 1 WHERE id = $1`, [flightId]);
    await jobsService.runTeeTimeReminders(new Date());
    const sentEmailCount3 = emailSender.sent.filter((e) => e.type === 'flight_reminder_24h').length;
    assert.equal(sentEmailCount3 > sentEmailCount2, true);

    // Move flight back to recruiting with expired deadline in the past
    await db.query(
      `UPDATE flights SET status = 'recruiting', recruit_deadline = now() - interval '5 minutes' WHERE id = $1`,
      [flightId],
    );

    const exp1 = await jobsService.runExpiredRecruitmentJob(new Date());
    assert.equal(exp1, 1);

    const fCheck = await db.query(`SELECT recruiting_closed FROM flights WHERE id = $1`, [flightId]);
    assert.equal(fCheck.rows[0].recruiting_closed, true);

    const mCheck = await db.query(
      `SELECT status FROM flight_members WHERE flight_id = $1 AND user_id = $2`,
      [flightId, memberA.userId],
    );
    assert.equal(mCheck.rows[0].status, 'declined');

    assert.equal(
      emailSender.sent.some((e) => e.userId === host.userId && e.type === 'recruitment_expired'),
      true,
    );
    assert.equal(
      pushSender.sent.some((p) => p.userId === memberA.userId && p.type === 'member_declined_expired'),
      true,
    );

    // Re-run expired recruitment job -> 0 processed, no duplicate notifications
    const pushBefore = pushSender.sent.length;
    const emailBefore = emailSender.sent.length;
    const exp2 = await jobsService.runExpiredRecruitmentJob(new Date());
    assert.equal(exp2, 0);
    assert.equal(pushSender.sent.length, pushBefore);
    assert.equal(emailSender.sent.length, emailBefore);
  });
});
