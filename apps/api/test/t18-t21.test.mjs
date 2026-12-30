import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { runMigrations } from '../scripts/migrate.mjs';

const base = process.env.DATABASE_URL;
if (!base) throw new Error('Thiếu DATABASE_URL');

const dbName = `flygolf_t18_t21_${randomBytes(4).toString('hex')}`;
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
  assert.equal(reqRes.status, 200);
  const verRes = await call('POST', '/v1/auth/otp/verify', {
    body: { phone, code: OTP, client: 'mobile' },
  });
  assert.equal(verRes.status, 200);
  return { token: verRes.json.tokens.accessToken, userId: verRes.json.user.id };
}

async function seedAreaAndCourse({ status = 'published', complete = true } = {}) {
  let area = (await db.query(`SELECT id FROM areas LIMIT 1`)).rows[0];
  if (!area) {
    area = (
      await db.query(`INSERT INTO areas (name, city, sort_order) VALUES ('Thủ Đức', 'TP.HCM', 1) RETURNING id`)
    ).rows[0];
  }
  const suffix = randomBytes(3).toString('hex');
  const res = await db.query(
    `INSERT INTO courses (name, address, area_id, holes, latitude, longitude, status, operating_status, source)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'active', 'admin')
     RETURNING id`,
    [
      `Sân ${suffix}`,
      `Địa chỉ ${suffix}`,
      complete ? area.id : null,
      complete ? 18 : null,
      complete ? 10.8 : null,
      complete ? 106.7 : null,
      status,
    ],
  );
  return { areaId: area.id, courseId: res.rows[0].id };
}

describe('T18 Chuyến của tôi, xác nhận lại lịch & yêu cầu xoá tài khoản', () => {
  test('GET /v1/me/trips phân tab đúng, needsActionCount & POST /v1/flights/:id/reconfirm', async () => {
    const { courseId } = await seedAreaAndCourse();
    const host = await loginAs('+84911111001', ['golfer'], 'Host Trips');
    const member = await loginAs('+84911111002', ['golfer'], 'Member Trips');
    const pendingUser = await loginAs('+84911111003', ['golfer'], 'Pending Trips');

    const teeTime = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const recruitDeadline = new Date(Date.now() + 10 * 60 * 60 * 1000).toISOString();

    const fRes = await call('POST', '/v1/flights', {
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
    assert.equal(fRes.status, 201);
    const flightId = fRes.json.id;
    const rowVersion = fRes.json.rowVersion;

    // Member joins and gets accepted
    const j1 = await call('POST', `/v1/flights/${flightId}/join-requests`, {
      token: member.token,
      body: { message: 'Xin vào' },
    });
    assert.equal(j1.status, 201);
    const acc1 = await call('POST', `/v1/flights/${flightId}/members/${j1.json.viewer.memberId}/accept`, {
      token: host.token,
    });
    assert.equal(acc1.status, 200);

    // Host updates teeTime -> member needs reconfirmation
    const newTeeTime = new Date(Date.now() + 36 * 60 * 60 * 1000).toISOString();
    const patchRes = await call('PATCH', `/v1/flights/${flightId}`, {
      token: host.token,
      body: { rowVersion: acc1.json.rowVersion, teeTime: newTeeTime },
    });
    assert.equal(patchRes.status, 200);

    const detailMember = await call('GET', `/v1/flights/${flightId}`, { token: member.token });
    assert.equal(detailMember.status, 200);
    assert.equal(detailMember.json.viewer.needsReconfirm, true);
    assert.ok(detailMember.json.allowedActions.includes('reconfirm_schedule'));

    // Member sees it in upcoming with needsAction = reconfirm_change and needsActionCount = 1
    const upMember = await call('GET', '/v1/me/trips?tab=upcoming', { token: member.token });
    assert.equal(upMember.status, 200);
    assert.equal(upMember.json.total, 1);
    assert.equal(upMember.json.needsActionCount, 1);
    assert.equal(upMember.json.items[0].needsAction, 'reconfirm_change');
    assert.equal(upMember.json.items[0].myRole, 'member');

    // Member reconfirms schedule -> clears needsReconfirm
    const recRes = await call('POST', `/v1/flights/${flightId}/reconfirm`, { token: member.token });
    assert.equal(recRes.status, 200);
    assert.equal(recRes.json.viewer.needsReconfirm, false);
    assert.ok(!recRes.json.allowedActions.includes('reconfirm_schedule'));

    // Reconfirm again -> 409 INVALID_STATE
    const recAgain = await call('POST', `/v1/flights/${flightId}/reconfirm`, { token: member.token });
    assert.equal(recAgain.status, 409);

    // Expired requested user sees the flight in cancelled tab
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
    const f2Id = f2Res.json.id;
    const j2 = await call('POST', `/v1/flights/${f2Id}/join-requests`, {
      token: pendingUser.token,
      body: { message: 'Xin vào muộn' },
    });
    assert.equal(j2.status, 201);
    await db.query(
      `UPDATE flights SET tee_time = now() - interval '2 hours', recruit_deadline = now() - interval '14 hours' WHERE id = $1`,
      [f2Id],
    );
    const cancelledPending = await call('GET', '/v1/me/trips?tab=cancelled', { token: pendingUser.token });
    assert.equal(cancelledPending.status, 200);
    assert.equal(cancelledPending.json.total, 1);
    assert.equal(cancelledPending.json.items[0].myMemberStatus, 'requested');
  });

  test('POST /v1/me/deletion-request idempotent & GET /v1/me trả deletionRequest', async () => {
    const golfer = await loginAs('+84911111009', ['golfer'], 'Delete Me');
    const r1 = await call('POST', '/v1/me/deletion-request', { token: golfer.token });
    assert.equal(r1.status, 200);
    assert.ok(r1.json.id && r1.json.receivedAt && r1.json.dueAt);

    const r2 = await call('POST', '/v1/me/deletion-request', { token: golfer.token });
    assert.equal(r2.status, 200);
    assert.equal(r2.json.id, r1.json.id);

    const me = await call('GET', '/v1/me', { token: golfer.token });
    assert.equal(me.status, 200);
    assert.equal(me.json.deletionRequest.dueAt, r1.json.dueAt);
  });
});

describe('T21 Trang quản trị: sân, audit log, xoá tài khoản, phân quyền & MFA 2 lớp', () => {
  test('Admin courses, audit logs, deletion requests & FR-53 role checks', async () => {
    const { courseId: draftId } = await seedAreaAndCourse({ status: 'draft', complete: false });
    const { courseId: pubId } = await seedAreaAndCourse({ status: 'published', complete: true });
    const adminMgr = await loginAs('+84912222001', ['admin_manager'], 'Admin Manager');
    const adminOp = await loginAs('+84912222002', ['admin_operator'], 'Admin Operator');
    const victim = await loginAs('+84912222003', ['golfer'], 'Victim User');

    // Both admin roles can list courses
    const listOp = await call('GET', '/v1/admin/courses?status=draft,published', { token: adminOp.token });
    assert.equal(listOp.status, 200);
    assert.ok(listOp.json.total >= 2);

    // Operator cannot PATCH courses (FR-53)
    const patchOp = await call('PATCH', `/v1/admin/courses/${pubId}`, {
      token: adminOp.token,
      body: { status: 'hidden', note: 'Test' },
    });
    assert.equal(patchOp.status, 403);

    // Publishing incomplete draft -> 422
    const badPub = await call('PATCH', `/v1/admin/courses/${draftId}`, {
      token: adminMgr.token,
      body: { status: 'published' },
    });
    assert.equal(badPub.status, 422);

    // Hiding without note -> 422
    const badHide = await call('PATCH', `/v1/admin/courses/${pubId}`, {
      token: adminMgr.token,
      body: { status: 'hidden' },
    });
    assert.equal(badHide.status, 422);

    // Manager hides course with note -> 200 & audit log recorded
    const okHide = await call('PATCH', `/v1/admin/courses/${pubId}`, {
      token: adminMgr.token,
      body: { status: 'hidden', note: 'Sai thông tin địa chỉ' },
    });
    assert.equal(okHide.status, 200);
    assert.equal(okHide.json.status, 'hidden');

    // Audit log readable by operator
    const logs = await call('GET', `/v1/admin/audit-logs?targetType=course&targetId=${pubId}`, {
      token: adminOp.token,
    });
    assert.equal(logs.status, 200);
    assert.equal(logs.json.total, 1);
    assert.equal(logs.json.items[0].action, 'course.updated');
    assert.ok(logs.json.items[0].targetLabel);

    // Deletion request queue: operator forbidden, manager can anonymize
    const delReq = await call('POST', '/v1/me/deletion-request', { token: victim.token });
    assert.equal(delReq.status, 200);

    const delListOp = await call('GET', '/v1/admin/deletion-requests?status=pending', { token: adminOp.token });
    assert.equal(delListOp.status, 403);

    const delListMgr = await call('GET', '/v1/admin/deletion-requests?status=pending', { token: adminMgr.token });
    assert.equal(delListMgr.status, 200);
    assert.ok(delListMgr.json.items.some((i) => i.id === delReq.json.id));

    const handleDel = await call('POST', `/v1/admin/deletion-requests/${delReq.json.id}/handle`, {
      token: adminMgr.token,
      body: { result: 'anonymized', note: 'Đã xử lý theo NFR-02' },
    });
    assert.equal(handleDel.status, 200);
    assert.equal(handleDel.json.result, 'anonymized');

    const victimRow = (await db.query(`SELECT display_name, status FROM users WHERE id = $1`, [victim.userId])).rows[0];
    assert.equal(victimRow.status, 'deleted');
    assert.equal(victimRow.display_name, 'Người dùng đã xóa');
  });

  test('Admin TOTP MFA flow khi ADMIN_MFA_REQUIRED=true', async () => {
    process.env.ADMIN_MFA_REQUIRED = 'true';
    try {
      const mfaAdmin = await loginAs('+84913333001', ['admin_manager'], 'MFA Admin');

      // Not enrolled yet -> 403 MFA_SETUP_REQUIRED
      const blocked = await call('GET', '/v1/admin/courses', { token: mfaAdmin.token });
      assert.equal(blocked.status, 403);
      assert.equal(blocked.json.code, 'MFA_SETUP_REQUIRED');

      const meBefore = await call('GET', '/v1/me', { token: mfaAdmin.token });
      assert.deepEqual(meBefore.json.mfa, { enrolled: false, verified: false });

      // Setup -> secret & otpauthUrl
      const setup = await call('POST', '/v1/admin/mfa/setup', { token: mfaAdmin.token });
      assert.equal(setup.status, 200);
      assert.ok(setup.json.secret && setup.json.otpauthUrl.startsWith('otpauth://'));

      // Wrong code -> 422
      const badCode = await call('POST', '/v1/admin/mfa/verify', {
        token: mfaAdmin.token,
        body: { code: '000000' },
      });
      assert.equal(badCode.status, 422);

      // Valid TOTP code -> 200 & unlocks /admin/*
      const validCode = generateTotpCode(setup.json.secret);
      const okVerify = await call('POST', '/v1/admin/mfa/verify', {
        token: mfaAdmin.token,
        body: { code: validCode },
      });
      assert.equal(okVerify.status, 200);
      assert.deepEqual(okVerify.json.mfa, { enrolled: true, verified: true });

      const allowed = await call('GET', '/v1/admin/courses', { token: mfaAdmin.token });
      assert.equal(allowed.status, 200);
    } finally {
      process.env.ADMIN_MFA_REQUIRED = 'false';
    }
  });
});
