import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { runMigrations } from '../scripts/migrate.mjs';

const base = process.env.DATABASE_URL;
if (!base) throw new Error('Thiếu DATABASE_URL');

const dbName = `flygolf_pc_${randomBytes(4).toString('hex')}`;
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
     ON CONFLICT (phone) DO UPDATE SET roles = EXCLUDED.roles RETURNING id`,
    [phone, displayName, roles],
  );
  await call('POST', '/v1/auth/otp/request', { body: { phone } });
  const r = await call('POST', '/v1/auth/otp/verify', { body: { phone, code: OTP, client: 'mobile' } });
  assert.equal(r.status, 200);
  return { userId: r.json.user.id, token: r.json.tokens.accessToken };
}

describe('API Đối tác nhận quyền sân, Admin xác minh & Audit Log (T12)', () => {
  let golfer, partnerA, partnerB, adminOp, adminMgr;
  let areaId, courseA, courseB;
  let claimIdA, claimIdB;

  before(async () => {
    golfer = await loginAs('+84982222101', ['golfer'], 'Golfer Thường');
    partnerA = await loginAs('+84982222102', ['partner'], 'Nguyễn Văn A');
    partnerB = await loginAs('+84982222103', ['partner'], 'Trần Thị B');
    adminOp = await loginAs('+84982222104', ['admin_operator'], 'Vận Hành');
    adminMgr = await loginAs('+84982222105', ['admin_manager'], 'Quản Trị');

    areaId = (
      await db.query(`INSERT INTO areas (name, city, sort_order) VALUES ('Long Biên', 'Hà Nội', 1) RETURNING id`)
    ).rows[0].id;

    courseA = (
      await db.query(
        `INSERT INTO courses (name, area_id, address, latitude, longitude, holes, contact_phone, status, source)
         VALUES ('Sân Golf Long Biên', $1, 'Phúc Đồng, Long Biên', 21.03, 105.91, 27, '02438756666', 'published', 'directory')
         RETURNING id`,
        [areaId],
      )
    ).rows[0].id;

    courseB = (
      await db.query(
        `INSERT INTO courses (name, area_id, address, latitude, longitude, holes, contact_phone, status, source)
         VALUES ('Sân Golf Skylake', $1, 'Chương Mỹ, Hà Nội', 20.89, 105.67, 36, '02433711234', 'published', 'directory')
         RETURNING id`,
        [areaId],
      )
    ).rows[0].id;
  });

  test('1. Phân quyền: chưa đăng nhập (401), admin/golfer/partner gọi nhầm endpoint (403)', async () => {
    const rUnauth = await call('POST', '/v1/partner-claims', {
      body: { courseId: courseA, positionAtCourse: 'Quản lý' },
    });
    assert.equal(rUnauth.status, 401);

    const rAdminAsPartner = await call('POST', '/v1/partner-claims', {
      token: adminOp.token,
      body: { courseId: courseA, positionAtCourse: 'Quản lý' },
    });
    assert.equal(rAdminAsPartner.status, 403);

    const rGolferAdmin = await call('GET', '/v1/admin/partner-claims', { token: golfer.token });
    assert.equal(rGolferAdmin.status, 403);

    const rPartnerAdmin = await call('GET', '/v1/admin/partner-claims', { token: partnerA.token });
    assert.equal(rPartnerAdmin.status, 403);
  });

  test('2. Đối tác gửi yêu cầu nhận quyền sân: validation, 404, 201 và chặn gửi trùng pending (409)', async () => {
    const rBad = await call('POST', '/v1/partner-claims', {
      token: partnerA.token,
      body: { courseId: 'not-a-uuid', positionAtCourse: '' },
    });
    assert.equal(rBad.status, 422);
    assert.equal(rBad.json.code, 'VALIDATION_FAILED');

    const rNotFound = await call('POST', '/v1/partner-claims', {
      token: partnerA.token,
      body: { courseId: '00000000-0000-4000-8000-000000000099', positionAtCourse: 'Trưởng bộ phận Booking' },
    });
    assert.equal(rNotFound.status, 404);

    // Before verification, partnerA does not have permission to manage courseA
    const rBeforePerm = await call('PATCH', `/v1/partner/courses/${courseA}/status`, {
      token: partnerA.token,
      body: { operatingStatus: 'active' },
    });
    assert.equal(rBeforePerm.status, 403);

    const rCreate = await call('POST', '/v1/partner-claims', {
      token: partnerA.token,
      body: {
        courseId: courseA,
        positionAtCourse: 'Trưởng bộ phận Booking',
        message: 'Liên hệ giờ hành chính giúp tôi.',
      },
    });
    assert.equal(rCreate.status, 201);
    assert.equal(rCreate.json.status, 'pending');
    assert.equal(rCreate.json.course.id, courseA);
    assert.equal(rCreate.json.auditLog.length, 1);
    assert.equal(rCreate.json.auditLog[0].action, 'claim_submitted');
    claimIdA = rCreate.json.id;

    // Duplicate submission while pending -> 409 ALREADY_REQUESTED
    const rDup = await call('POST', '/v1/partner-claims', {
      token: partnerA.token,
      body: { courseId: courseA, positionAtCourse: 'Quản lý' },
    });
    assert.equal(rDup.status, 409);
    assert.equal(rDup.json.code, 'ALREADY_REQUESTED');

    // partnerB submits a claim for courseB
    const rCreateB = await call('POST', '/v1/partner-claims', {
      token: partnerB.token,
      body: { courseId: courseB, positionAtCourse: 'Nhân viên điều phối' },
    });
    assert.equal(rCreateB.status, 201);
    claimIdB = rCreateB.json.id;

    // GET /v1/partner-claims/mine returns only partnerA's own claims
    const rMine = await call('GET', '/v1/partner-claims/mine', { token: partnerA.token });
    assert.equal(rMine.status, 200);
    assert.equal(rMine.json.total, 1);
    assert.equal(rMine.json.items[0].id, claimIdA);
  });

  test('3. Admin lọc danh sách, xem chi tiết và xác minh cấp quyền (cập nhật ngay quyền sân)', async () => {
    const rList = await call('GET', '/v1/admin/partner-claims?status=pending&q=Long%20Biên', {
      token: adminOp.token,
    });
    assert.equal(rList.status, 200);
    assert.equal(rList.json.total, 1);
    assert.equal(rList.json.items[0].id, claimIdA);

    const rDetail = await call('GET', `/v1/admin/partner-claims/${claimIdA}`, { token: adminOp.token });
    assert.equal(rDetail.status, 200);
    assert.deepEqual(rDetail.json.allowedActions, ['verify', 'reject']);
    assert.equal(rDetail.json.course.contactPhone, '02438756666');
    assert.equal(rDetail.json.course.partnerCount, 0);

    // Admin verifies claim
    const rVerify = await call('POST', `/v1/admin/partner-claims/${claimIdA}/verify`, {
      token: adminMgr.token,
      body: { verificationNote: 'Đã gọi số 02438756666 xác nhận với lễ tân.' },
    });
    assert.equal(rVerify.status, 200);
    assert.equal(rVerify.json.status, 'verified');
    assert.deepEqual(rVerify.json.allowedActions, []);
    assert.equal(rVerify.json.course.partnerCount, 1);
    assert.equal(rVerify.json.decidedBy.id, adminMgr.userId);
    assert.deepEqual(
      rVerify.json.auditLog.map((e) => e.action),
      ['claim_submitted', 'claim_verified', 'course_permission_granted'],
    );

    // Immediately after verify, partnerA can manage the course and course becomes partnerVerified = true
    const rAfterPerm = await call('PATCH', `/v1/partner/courses/${courseA}/status`, {
      token: partnerA.token,
      body: { operatingStatus: 'limited' },
    });
    assert.equal(rAfterPerm.status, 200);

    const rPublicCourse = await call('GET', `/v1/courses/${courseA}`, { token: golfer.token });
    assert.equal(rPublicCourse.status, 200);
    assert.equal(rPublicCourse.json.partnerVerified, true);

    // Re-verifying or rejecting an already verified claim -> 409
    const rVerifyAgain = await call('POST', `/v1/admin/partner-claims/${claimIdA}/verify`, {
      token: adminMgr.token,
      body: {},
    });
    assert.equal(rVerifyAgain.status, 409);

    const rRejectVerified = await call('POST', `/v1/admin/partner-claims/${claimIdA}/reject`, {
      token: adminMgr.token,
      body: { reason: 'Test' },
    });
    assert.equal(rRejectVerified.status, 409);

    // partnerA already holds active permission -> cannot submit another claim for the same course -> 409
    const rClaimAgain = await call('POST', '/v1/partner-claims', {
      token: partnerA.token,
      body: { courseId: courseA, positionAtCourse: 'Quản lý' },
    });
    assert.equal(rClaimAgain.status, 409);
  });

  test('4. Admin từ chối đơn (bắt buộc reason) và cho phép đối tác gửi lại đơn mới', async () => {
    const rNoReason = await call('POST', `/v1/admin/partner-claims/${claimIdB}/reject`, {
      token: adminOp.token,
      body: { reason: '   ' },
    });
    assert.equal(rNoReason.status, 422);

    const rReject = await call('POST', `/v1/admin/partner-claims/${claimIdB}/reject`, {
      token: adminOp.token,
      body: { reason: 'Số hotline sân không xác nhận được nhân sự này.' },
    });
    assert.equal(rReject.status, 200);
    assert.equal(rReject.json.status, 'rejected');
    assert.equal(rReject.json.rejectReason, 'Số hotline sân không xác nhận được nhân sự này.');
    assert.deepEqual(rReject.json.allowedActions, []);
    assert.deepEqual(
      rReject.json.auditLog.map((e) => e.action),
      ['claim_submitted', 'claim_rejected'],
    );

    // After rejection, partnerB can resubmit a new claim for courseB
    const rResubmit = await call('POST', '/v1/partner-claims', {
      token: partnerB.token,
      body: { courseId: courseB, positionAtCourse: 'Trưởng phòng kinh doanh' },
    });
    assert.equal(rResubmit.status, 201);
    assert.equal(rResubmit.json.status, 'pending');
  });

  test('5. Golfer mới (chưa có vai trò partner) gửi yêu cầu, được duyệt và tự động nhận vai trò partner', async () => {
    const rGolferSubmit = await call('POST', '/v1/partner-claims', {
      token: golfer.token,
      body: { courseId: courseA, positionAtCourse: 'Chủ sân' },
    });
    assert.equal(rGolferSubmit.status, 201);
    const golferClaimId = rGolferSubmit.json.id;

    const rGolferMine = await call('GET', '/v1/partner-claims/mine', { token: golfer.token });
    assert.equal(rGolferMine.status, 200);
    assert.equal(rGolferMine.json.total, 1);

    const rVerifyGolfer = await call('POST', `/v1/admin/partner-claims/${golferClaimId}/verify`, {
      token: adminMgr.token,
      body: { verificationNote: 'Verified new partner from golfer account.' },
    });
    assert.equal(rVerifyGolfer.status, 200);

    // Immediately after verify, the former golfer-only user now has 'partner' role in /me and can manage the course
    const rMe = await call('GET', '/v1/me', { token: golfer.token });
    assert.equal(rMe.status, 200);
    assert.ok(rMe.json.roles.includes('partner'));

    const rManage = await call('PATCH', `/v1/partner/courses/${courseA}/status`, {
      token: golfer.token,
      body: { operatingStatus: 'active' },
    });
    assert.equal(rManage.status, 200);
  });

  test('6. FR-52: audit_logs không thể UPDATE hoặc DELETE', async () => {
    await assert.rejects(
      db.query(`UPDATE audit_logs SET note = 'tampered' WHERE target_id = $1`, [claimIdA]),
      /audit_logs là bảng chỉ ghi thêm/,
    );
    await assert.rejects(
      db.query(`DELETE FROM audit_logs WHERE target_id = $1`, [claimIdA]),
      /audit_logs là bảng chỉ ghi thêm/,
    );
  });
});
