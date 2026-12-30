import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';
import { runMigrations } from '../scripts/migrate.mjs';

const base = process.env.DATABASE_URL;
if (!base) throw new Error('Thiếu DATABASE_URL');

const dbName = `flygolf_t22_${randomBytes(4).toString('hex')}`;
const url = new URL(base);
url.pathname = `/${dbName}`;
let admin, db, app, origin, generateTotpCode;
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
  process.env.ADMIN_MFA_REQUIRED = 'false';
  delete process.env.AUTH_ALLOWED_ORIGINS;
  process.env.NODE_ENV = 'test';

  ({ generateTotpCode } = await import('../dist/auth/totp.js'));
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
  delete process.env.ADMIN_MFA_REQUIRED;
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
  if (reqRes.status === 429) {
    // Backdate previous OTP challenge to avoid hitting 60s cooldown in repeated test logins
    await db.query(`DELETE FROM otp_challenges WHERE phone = $1`, [phone]);
    const retry = await call('POST', '/v1/auth/otp/request', { body: { phone } });
    assert.equal(retry.status, 200);
  } else {
    assert.equal(reqRes.status, 200);
  }
  const verRes = await call('POST', '/v1/auth/otp/verify', {
    body: { phone, code: OTP, client: 'mobile' },
  });
  assert.equal(verRes.status, 200);
  return {
    token: verRes.json.tokens.accessToken,
    refreshToken: verRes.json.tokens.refreshToken,
    userId: verRes.json.user.id,
  };
}

async function seedCourse(name) {
  let area = (await db.query(`SELECT id FROM areas LIMIT 1`)).rows[0];
  if (!area) {
    area = (
      await db.query(`INSERT INTO areas (name, city, sort_order) VALUES ('Tân Sơn Nhất', 'TP.HCM', 1) RETURNING id`)
    ).rows[0];
  }
  const res = await db.query(
    `INSERT INTO courses (name, address, area_id, holes, latitude, longitude, status, operating_status, source)
     VALUES ($1, $2, $3, 18, 10.8, 106.6, 'published', 'active', 'admin')
     RETURNING id`,
    [name, `Addr ${randomBytes(3).toString('hex')}`, area.id],
  );
  return res.rows[0].id;
}

describe('T22 Security: Cross-role RBAC, IDOR, Rate Limits & Admin 2FA', () => {
  test('Unauthenticated requests return 401 across protected endpoints', async () => {
    const protectedEndpoints = [
      ['GET', '/v1/me'],
      ['GET', '/v1/courses'],
      ['GET', '/v1/flights'],
      ['GET', '/v1/me/trips?tab=upcoming'],
      ['GET', '/v1/me/blocks'],
      ['GET', '/v1/notifications'],
      ['GET', '/v1/partner/courses'],
      ['GET', '/v1/partner/course-requests'],
      ['GET', '/v1/admin/courses'],
      ['GET', '/v1/admin/audit-logs'],
      ['GET', '/v1/admin/partner-claims'],
      ['GET', '/v1/admin/reports'],
      ['GET', '/v1/admin/deletion-requests'],
    ];
    for (const [method, path] of protectedEndpoints) {
      const res = await call(method, path);
      assert.equal(res.status, 401, `${method} ${path} should return 401`);
    }
  });

  test('Cross-role RBAC: golfer blocked from partner/admin; operator blocked from manager-only admin routes', async () => {
    const golfer = await loginAs('+84922000001', ['golfer'], 'Golfer RBAC');
    const operator = await loginAs('+84922000002', ['admin_operator'], 'Operator RBAC');
    const courseId = await seedCourse('RBAC Course');

    // Golfer cannot call partner or admin APIs
    for (const [method, path] of [
      ['GET', '/v1/partner/courses'],
      ['GET', '/v1/partner/course-requests'],
      ['GET', '/v1/admin/courses'],
      ['GET', '/v1/admin/audit-logs'],
      ['GET', '/v1/admin/partner-claims'],
      ['GET', '/v1/admin/reports'],
      ['GET', '/v1/admin/deletion-requests'],
    ]) {
      const res = await call(method, path, { token: golfer.token });
      assert.equal(res.status, 403, `Golfer ${method} ${path} should return 403`);
    }

    // Operator cannot PATCH courses or view/handle deletion requests
    const opPatch = await call('PATCH', `/v1/admin/courses/${courseId}`, {
      token: operator.token,
      body: { status: 'hidden', note: 'Unauthorized' },
    });
    assert.equal(opPatch.status, 403);

    const opDelList = await call('GET', '/v1/admin/deletion-requests', { token: operator.token });
    assert.equal(opDelList.status, 403);

    const opDelHandle = await call('POST', `/v1/admin/deletion-requests/${randomUUID()}/handle`, {
      token: operator.token,
      body: { result: 'rejected' },
    });
    assert.equal(opDelHandle.status, 403);
  });

  test('IDOR: users and partners cannot mutate or read another owner resources', async () => {
    const courseA = await seedCourse('IDOR Course A');
    const courseB = await seedCourse('IDOR Course B');
    const hostA = await loginAs('+84922000011', ['golfer'], 'Host A');
    const outsiderB = await loginAs('+84922000012', ['golfer'], 'Outsider B');
    const partnerA = await loginAs('+84922000013', ['partner'], 'Partner A');
    const partnerB = await loginAs('+84922000014', ['partner'], 'Partner B');

    await db.query(
      `INSERT INTO course_permissions (course_id, user_id, role, granted_by) VALUES ($1, $2, 'manager', $2), ($3, $4, 'manager', $4)`,
      [courseA, partnerA.userId, courseB, partnerB.userId],
    );

    const teeTime = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const recruitDeadline = new Date(Date.now() + 10 * 60 * 60 * 1000).toISOString();

    const fRes = await call('POST', '/v1/flights', {
      token: hostA.token,
      body: {
        courseId: courseA,
        teeTime,
        recruitDeadline,
        audience: 'single_join',
        capacity: 4,
        minPlayers: 2,
        purpose: 'social',
      },
    });
    assert.equal(fRes.status, 201);
    const flightId = fRes.json.id;
    const hostMemberId = fRes.json.members[0].id;

    // Outsider B sees flight detail but phone is hidden (BR-10)
    const outsiderView = await call('GET', `/v1/flights/${flightId}`, { token: outsiderB.token });
    assert.equal(outsiderView.status, 200);
    assert.equal(outsiderView.json.members[0].phone, null);
    assert.equal(outsiderView.json.members[0].phoneHiddenReason, 'not_member');

    // Outsider B cannot edit, close, reopen, cancel, accept, decline, or record attendance on Host A's flight
    assert.equal(
      (await call('PATCH', `/v1/flights/${flightId}`, { token: outsiderB.token, body: { rowVersion: 1, capacity: 3 } })).status,
      403,
    );
    assert.equal((await call('POST', `/v1/flights/${flightId}/close-recruitment`, { token: outsiderB.token })).status, 403);
    assert.equal((await call('POST', `/v1/flights/${flightId}/reopen-recruitment`, { token: outsiderB.token })).status, 403);
    assert.equal(
      (await call('POST', `/v1/flights/${flightId}/cancel`, { token: outsiderB.token, body: { reason: 'IDOR' } })).status,
      403,
    );
    assert.equal(
      (
        await call('POST', `/v1/flights/${flightId}/members/${hostMemberId}/accept`, {
          token: outsiderB.token,
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await call('POST', `/v1/flights/${flightId}/members/${hostMemberId}/decline`, {
          token: outsiderB.token,
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await call('POST', `/v1/flights/${flightId}/attendance`, {
          token: outsiderB.token,
          body: { items: [{ memberId: hostMemberId, status: 'attended' }] },
        })
      ).status,
      403,
    );

    // Host A sends course request to Course A; Partner B cannot confirm/reject/propose it
    const crRes = await call('POST', `/v1/flights/${flightId}/course-request`, {
      token: hostA.token,
      body: { hostPhoneConsent: true },
    });
    assert.equal(crRes.status, 201);
    const requestId = crRes.json.courseRequest.id;

    assert.equal((await call('POST', `/v1/partner/course-requests/${requestId}/confirm`, { token: partnerB.token })).status, 403);
    assert.equal(
      (await call('POST', `/v1/partner/course-requests/${requestId}/reject`, { token: partnerB.token, body: { reason: 'IDOR' } }))
        .status,
      403,
    );
    assert.equal(
      (
        await call('POST', `/v1/partner/course-requests/${requestId}/propose-time`, {
          token: partnerB.token,
          body: { proposedTeeTime: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString() },
        })
      ).status,
      403,
    );

    // Partner B cannot update Course A
    assert.equal(
      (
        await call('PATCH', `/v1/partner/courses/${courseA}/status`, {
          token: partnerB.token,
          body: { operatingStatus: 'closed' },
        })
      ).status,
      403,
    );

    // Outsider B cannot mark Host A's notification as read
    const notif = (
      await db.query(
        `INSERT INTO notifications (user_id, type, channel, payload) VALUES ($1, 'member_requested', 'in_app', '{}'::jsonb) RETURNING id`,
        [hostA.userId],
      )
    ).rows[0];
    assert.equal((await call('POST', `/v1/notifications/${notif.id}/read`, { token: outsiderB.token })).status, 404);

    // Invalid UUIDs never return 500
    for (const badPath of [
      '/v1/flights/not-a-uuid',
      '/v1/courses/not-a-uuid',
      '/v1/admin/courses/not-a-uuid',
      '/v1/admin/deletion-requests/not-a-uuid/handle',
      '/v1/notifications/not-a-uuid/read',
    ]) {
      const method = badPath.endsWith('/handle') || badPath.endsWith('/read') ? 'POST' : 'GET';
      const token = badPath.includes('/admin/')
        ? (await loginAs('+84922000019', ['admin_manager'], 'Admin UUID')).token
        : outsiderB.token;
      const res = await call(method, badPath, { token, body: method === 'POST' ? { result: 'rejected' } : undefined });
      assert.equal(res.status, 404, `${method} ${badPath} should return 404, got ${res.status}`);
    }
  });

  test('Admin 2FA: setup required -> new session MFA_REQUIRED -> verify preserves access across refresh', async () => {
    process.env.ADMIN_MFA_REQUIRED = 'true';
    try {
      const phone = '+84922000099';
      const s1 = await loginAs(phone, ['admin_manager'], '2FA Admin');

      // Before enrollment -> MFA_SETUP_REQUIRED across admin routes
      for (const path of [
        '/v1/admin/courses',
        '/v1/admin/audit-logs',
        '/v1/admin/partner-claims',
        '/v1/admin/reports',
        '/v1/admin/deletion-requests',
      ]) {
        const res = await call('GET', path, { token: s1.token });
        assert.equal(res.status, 403, `${path} should require MFA setup`);
        assert.equal(res.json.code, 'MFA_SETUP_REQUIRED');
      }

      // Enroll via setup + verify
      const setup = await call('POST', '/v1/admin/mfa/setup', { token: s1.token });
      assert.equal(setup.status, 200);
      const verify1 = await call('POST', '/v1/admin/mfa/verify', {
        token: s1.token,
        body: { code: generateTotpCode(setup.json.secret) },
      });
      assert.equal(verify1.status, 200);
      assert.equal((await call('GET', '/v1/admin/courses', { token: s1.token })).status, 200);

      // Refresh preserves MFA verification on the same session
      const refreshed = await call('POST', '/v1/auth/refresh', { body: { refreshToken: s1.refreshToken } });
      assert.equal(refreshed.status, 200);
      assert.equal(
        (await call('GET', '/v1/admin/courses', { token: refreshed.json.tokens.accessToken })).status,
        200,
      );

      // A brand-new login session for the same enrolled admin MUST verify MFA again
      const s2 = await loginAs(phone, ['admin_manager'], '2FA Admin');
      const blockedS2 = await call('GET', '/v1/admin/courses', { token: s2.token });
      assert.equal(blockedS2.status, 403);
      assert.equal(blockedS2.json.code, 'MFA_REQUIRED');

      // Rate limit wrong MFA codes (5 attempts / 5 min)
      let got429 = false;
      for (let i = 0; i < 6; i++) {
        const bad = await call('POST', '/v1/admin/mfa/verify', { token: s2.token, body: { code: '000000' } });
        if (bad.status === 429) {
          got429 = true;
          assert.equal(bad.json.code, 'RATE_LIMITED');
          break;
        }
      }
      assert.equal(got429, true, 'Expected 429 RATE_LIMITED after repeated wrong TOTP codes');
    } finally {
      process.env.ADMIN_MFA_REQUIRED = 'false';
    }
  });
});
