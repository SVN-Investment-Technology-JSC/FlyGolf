import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { runMigrations } from '../scripts/migrate.mjs';

const base = process.env.DATABASE_URL;
if (!base) throw new Error('Thiếu DATABASE_URL');

const dbName = `flygolf_t27_t30_${randomBytes(4).toString('hex')}`;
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

async function loginAs(phone, roles, displayName) {
  await db.query(
    `INSERT INTO users (phone, display_name, roles) VALUES ($1, $2, $3)
     ON CONFLICT (phone) DO UPDATE SET roles = EXCLUDED.roles, status = 'active'`,
    [phone, displayName, roles],
  );
  const reqRes = await call('POST', '/v1/auth/otp/request', { body: { phone } });
  assert.equal(reqRes.status, 200);
  const verRes = await call('POST', '/v1/auth/otp/verify', {
    body: { phone, code: OTP, client: 'mobile' },
  });
  assert.equal(verRes.status, 200);
  return { token: verRes.json.tokens.accessToken, userId: verRes.json.user.id };
}

async function seedCourseWithPartner(partnerUserId) {
  let area = (await db.query(`SELECT id FROM areas LIMIT 1`)).rows[0];
  if (!area) {
    area = (
      await db.query(`INSERT INTO areas (name, city, sort_order) VALUES ('Thủ Đức', 'TP.HCM', 1) RETURNING id`)
    ).rows[0];
  }
  const suffix = randomBytes(3).toString('hex');
  const courseId = (
    await db.query(
      `INSERT INTO courses (name, address, area_id, holes, latitude, longitude, status, operating_status, source)
       VALUES ($1, $2, $3, 18, 10.8, 106.7, 'published', 'active', 'admin') RETURNING id`,
      [`Sân P1 ${suffix}`, `Addr ${suffix}`, area.id],
    )
  ).rows[0].id;
  await db.query(
    `INSERT INTO course_permissions (course_id, user_id, role, granted_by) VALUES ($1, $2, 'manager', $2)`,
    [courseId, partnerUserId],
  );
  return courseId;
}

describe('T27 Đối tượng đoàn (team) & T30 Bảo trì có khoảng thời gian', () => {
  test('T27: Flight đoàn áp cấu hình platform_default/course, ẩn công khai & gửi nhiều slot tee time', async () => {
    const partner = await loginAs('+84927000001', ['partner'], 'Partner T27');
    const host = await loginAs('+84927000002', ['golfer'], 'Team Host');
    const outsider = await loginAs('+84927000003', ['golfer'], 'Outsider');
    const courseId = await seedCourseWithPartner(partner.userId);

    const teeTime = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();
    const recruitDeadline = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();

    // Outside platform_default 8-24 -> 422 OUT_OF_COURSE_LIMITS
    const tooSmall = await call('POST', '/v1/flights', {
      token: host.token,
      body: {
        courseId,
        teeTime,
        recruitDeadline,
        audience: 'team',
        capacity: 5,
        minPlayers: 4,
        purpose: 'social',
      },
    });
    assert.equal(tooSmall.status, 422);
    assert.equal(tooSmall.json.code, 'OUT_OF_COURSE_LIMITS');

    // Valid team flight (12 capacity, 9 companions)
    const teamRes = await call('POST', '/v1/flights', {
      token: host.token,
      body: {
        courseId,
        teeTime,
        recruitDeadline,
        audience: 'team',
        capacity: 12,
        minPlayers: 8,
        companionsCount: 9,
        purpose: 'competitive',
      },
    });
    assert.equal(teamRes.status, 201);
    const flightId = teamRes.json.id;
    assert.equal(teamRes.json.audience, 'team');

    // Hidden from public GET /v1/flights and rejects public join requests
    const listRes = await call('GET', '/v1/flights', { token: outsider.token });
    assert.equal(listRes.status, 200);
    assert.ok(!listRes.json.items.some((f) => f.id === flightId));

    const joinRes = await call('POST', `/v1/flights/${flightId}/join-requests`, {
      token: outsider.token,
      body: { message: 'Join team' },
    });
    assert.equal(joinRes.status, 409);
    assert.equal(joinRes.json.code, 'RECRUITMENT_CLOSED');

    // Send multi-slot course request for team
    const slot2 = new Date(Date.now() + 72 * 60 * 60 * 1000 + 15 * 60 * 1000).toISOString();
    const crRes = await call('POST', `/v1/flights/${flightId}/course-request`, {
      token: host.token,
      body: { hostPhoneConsent: true, note: 'Đoàn công ty', slots: [teeTime, slot2] },
    });
    assert.equal(crRes.status, 201);
    const crRow = (
      await db.query(`SELECT slots FROM course_requests WHERE id = $1`, [crRes.json.courseRequest.id])
    ).rows[0];
    assert.equal(crRow.slots.length, 2);

    // Partner overrides team policy to allow 6..32
    const putPolicy = await call('PUT', `/v1/partner/courses/${courseId}/audience-configs/team`, {
      token: partner.token,
      body: { minPlayers: 6, maxPlayers: 32, referencePricePerPersonVnd: 1800000 },
    });
    assert.equal(putPolicy.status, 200);

    const bigTeam = await call('POST', '/v1/flights', {
      token: host.token,
      body: {
        courseId,
        teeTime,
        recruitDeadline,
        audience: 'team',
        capacity: 28,
        minPlayers: 6,
        companionsCount: 16,
        purpose: 'social',
      },
    });
    assert.equal(bigTeam.status, 201);
  });

  test('T30: Tìm Flight bị ảnh hưởng bảo trì, đề xuất đổi giờ ngoài khung bảo trì & Host xác nhận', async () => {
    const partner = await loginAs('+84930000001', ['partner'], 'Partner T30');
    const host = await loginAs('+84930000002', ['golfer'], 'Host T30');
    const guest = await loginAs('+84930000003', ['golfer'], 'Guest T30');
    const courseId = await seedCourseWithPartner(partner.userId);

    const inWindowTee = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
    const outWindowTee = new Date(Date.now() + 96 * 60 * 60 * 1000).toISOString();
    const dl1 = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const dl2 = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();

    // Flight A inside maintenance window (confirmed)
    const fA = await call('POST', '/v1/flights', {
      token: host.token,
      body: { courseId, teeTime: inWindowTee, recruitDeadline: dl1, audience: 'single_join', capacity: 4, minPlayers: 2, purpose: 'social' },
    });
    assert.equal(fA.status, 201);
    const jA = await call('POST', `/v1/flights/${fA.json.id}/join-requests`, { token: guest.token, body: { message: 'Join' } });
    assert.equal((await call('POST', `/v1/flights/${fA.json.id}/members/${jA.json.viewer.memberId}/accept`, { token: host.token })).status, 200);
    const crA = await call('POST', `/v1/flights/${fA.json.id}/course-request`, { token: host.token, body: { hostPhoneConsent: true } });
    assert.equal((await call('POST', `/v1/partner/course-requests/${crA.json.courseRequest.id}/confirm`, { token: partner.token })).status, 200);

    // Flight B outside maintenance window
    const fB = await call('POST', '/v1/flights', {
      token: host.token,
      body: { courseId, teeTime: outWindowTee, recruitDeadline: dl2, audience: 'single_join', capacity: 4, minPlayers: 2, purpose: 'social' },
    });
    assert.equal(fB.status, 201);

    // Create maintenance notice overlapping only Flight A
    const noticeRes = await call('POST', `/v1/partner/courses/${courseId}/notices`, {
      token: partner.token,
      body: {
        title: 'Bảo trì green 1-9',
        message: 'Đóng bảo trì mặt cỏ',
        startsAt: new Date(Date.now() + 40 * 60 * 60 * 1000).toISOString(),
        endsAt: new Date(Date.now() + 60 * 60 * 60 * 1000).toISOString(),
      },
    });
    assert.equal(noticeRes.status, 201);
    const noticeId = noticeRes.json.id;

    // Affected flights only includes Flight A
    const aff = await call('GET', `/v1/partner/courses/${courseId}/notices/${noticeId}/affected-flights`, {
      token: partner.token,
    });
    assert.equal(aff.status, 200);
    assert.equal(aff.json.items.length, 1);
    assert.equal(aff.json.items[0].flightId, fA.json.id);

    // Proposing a time inside the maintenance window -> 422
    const badProp = await call('POST', `/v1/partner/courses/${courseId}/notices/${noticeId}/propose-reschedule`, {
      token: partner.token,
      body: { flightId: fA.json.id, proposedTeeTime: new Date(Date.now() + 50 * 60 * 60 * 1000).toISOString() },
    });
    assert.equal(badProp.status, 422);

    // Proposing a valid time outside maintenance window -> change_requested, flight reverts confirmed -> ready
    const newTee = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();
    const okProp = await call('POST', `/v1/partner/courses/${courseId}/notices/${noticeId}/propose-reschedule`, {
      token: partner.token,
      body: { flightId: fA.json.id, proposedTeeTime: newTee, note: 'Dời sang sau bảo trì' },
    });
    assert.equal(okProp.status, 200);
    assert.equal(okProp.json.status, 'change_requested');
    assert.equal(okProp.json.flightStatus, 'ready');

    // Host accepts the proposed reschedule -> flight confirmed at new tee time
    const accProp = await call('POST', `/v1/flights/${fA.json.id}/course-request/accept-proposal`, {
      token: host.token,
    });
    assert.equal(accProp.status, 200);
    assert.equal(accProp.json.status, 'confirmed');
    assert.equal(accProp.json.scheduleVersion, 2);

    // Verify Host received notification and audit log recorded
    const notifs = await call('GET', '/v1/notifications', { token: host.token });
    assert.ok(notifs.json.items.some((n) => n.type === 'course_request_proposed_time' && n.payload.reason === 'maintenance'));
    const audits = await db.query(
      `SELECT action FROM audit_logs WHERE action = 'course.maintenance_reschedule_proposed' AND target_id = $1`,
      [okProp.json.requestId],
    );
    assert.equal(audits.rowCount, 1);
  });
});
