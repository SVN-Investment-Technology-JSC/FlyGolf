import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { runMigrations } from '../scripts/migrate.mjs';

const base = process.env.DATABASE_URL;
if (!base) throw new Error('Thiếu DATABASE_URL');

const dbName = `flygolf_cr_${randomBytes(4).toString('hex')}`;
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
  return { userId: r.json.user.id, token: r.json.tokens.accessToken, phone };
}

function futureIso(hoursFromNow) {
  return new Date(Date.now() + hoursFromNow * 3600_000).toISOString();
}

describe('T13 Chia sẻ liên hệ & T14 API Yêu cầu sân', () => {
  let host, memberA, outsider, partnerA, partnerOther, adminOp;
  let areaId, courseWithPartner, courseNoPartner;
  let flightWithPartner, flightNoPartner;

  before(async () => {
    host = await loginAs('+84983333101', ['golfer'], 'Host Flight');
    memberA = await loginAs('+84983333102', ['golfer'], 'Member A');
    outsider = await loginAs('+84983333103', ['golfer'], 'Outsider');
    partnerA = await loginAs('+84983333104', ['partner'], 'Đối tác Sân A');
    partnerOther = await loginAs('+84983333105', ['partner'], 'Đối tác Sân Khác');
    adminOp = await loginAs('+84983333106', ['admin_operator'], 'Admin Vận Hành');

    areaId = (
      await db.query(`INSERT INTO areas (name, city, sort_order) VALUES ('Long Biên', 'Hà Nội', 1) RETURNING id`)
    ).rows[0].id;

    courseWithPartner = (
      await db.query(
        `INSERT INTO courses (name, area_id, address, latitude, longitude, holes, contact_phone, status, source)
         VALUES ('Sân Có Đối Tác', $1, 'Long Biên, HN', 21.03, 105.91, 18, '02438750001', 'published', 'directory')
         RETURNING id`,
        [areaId],
      )
    ).rows[0].id;

    courseNoPartner = (
      await db.query(
        `INSERT INTO courses (name, area_id, address, latitude, longitude, holes, contact_phone, status, source)
         VALUES ('Sân Chưa Có Đối Tác', $1, 'Đông Anh, HN', 21.13, 105.84, 18, '02438750002', 'published', 'directory')
         RETURNING id`,
        [areaId],
      )
    ).rows[0].id;

    await db.query(
      `INSERT INTO course_permissions (course_id, user_id, role, granted_by) VALUES ($1, $2, 'owner', $3)`,
      [courseWithPartner, partnerA.userId, adminOp.userId],
    );

    const f1 = await call('POST', '/v1/flights', {
      token: host.token,
      body: {
        courseId: courseWithPartner,
        teeTime: futureIso(48),
        audience: 'single_join',
        capacity: 4,
        minPlayers: 2,
        recruitDeadline: futureIso(24),
        purpose: 'social',
      },
    });
    assert.equal(f1.status, 201);
    flightWithPartner = f1.json.id;

    const f2 = await call('POST', '/v1/flights', {
      token: host.token,
      body: {
        courseId: courseNoPartner,
        teeTime: futureIso(48),
        audience: 'full_group',
        capacity: 4,
        minPlayers: 2,
        companionsCount: 1,
        recruitDeadline: futureIso(24),
        purpose: 'social',
      },
    });
    assert.equal(f2.status, 201, JSON.stringify(f2.json));
    flightNoPartner = f2.json.id;
  });

  test('T13: Ẩn SĐT trong danh sách, chia sẻ SĐT theo đồng ý phoneShareConsent và quyền thành viên', async () => {
    // List endpoint must never expose phone numbers
    const rList = await call('GET', '/v1/flights', { token: outsider.token });
    assert.equal(rList.status, 200);
    assert.equal(JSON.stringify(rList.json).includes('+84983333'), false);

    // memberA requests to join; while requested, Host cannot see memberA phone
    const rJoin = await call('POST', `/v1/flights/${flightWithPartner}/join-requests`, {
      token: memberA.token,
      body: { message: 'Cho mình ghép nhé' },
    });
    assert.equal(rJoin.status, 201);

    const rHostBeforeAccept = await call('GET', `/v1/flights/${flightWithPartner}`, { token: host.token });
    const reqMemberView = rHostBeforeAccept.json.members.find((m) => m.user.id === memberA.userId);
    assert.equal(reqMemberView.phone, null);
    assert.equal(reqMemberView.phoneHiddenReason, 'not_member');

    // Host accepts memberA; without phoneShareConsent, Host still sees not_consented
    const rAccept = await call(
      'POST',
      `/v1/flights/${flightWithPartner}/members/${reqMemberView.id}/accept`,
      { token: host.token },
    );
    assert.equal(rAccept.status, 200);
    const accNoConsent = rAccept.json.members.find((m) => m.user.id === memberA.userId);
    assert.equal(accNoConsent.phone, null);
    assert.equal(accNoConsent.phoneHiddenReason, 'not_consented');

    // memberA enables phoneShareConsent via PATCH /v1/me/profile
    const rEnable = await call('PATCH', '/v1/me/profile', {
      token: memberA.token,
      body: { phoneShareConsent: true },
    });
    assert.equal(rEnable.status, 200);
    assert.equal(rEnable.json.phoneShareConsent, true);

    const rMe = await call('GET', '/v1/me', { token: memberA.token });
    assert.equal(rMe.status, 200);
    assert.equal(rMe.json.phoneShareConsent, true);

    // Host now sees memberA's phone, but outsider still sees not_member
    const rHostSees = await call('GET', `/v1/flights/${flightWithPartner}`, { token: host.token });
    const accWithConsent = rHostSees.json.members.find((m) => m.user.id === memberA.userId);
    assert.equal(accWithConsent.phone, memberA.phone);
    assert.equal(accWithConsent.phoneHiddenReason, null);

    const rOutsiderSees = await call('GET', `/v1/flights/${flightWithPartner}`, { token: outsider.token });
    const outMemberView = rOutsiderSees.json.members.find((m) => m.user.id === memberA.userId);
    assert.equal(outMemberView.phone, null);
    assert.equal(outMemberView.phoneHiddenReason, 'not_member');

    // memberA revokes phoneShareConsent -> phone hidden again
    const rDisable = await call('PATCH', '/v1/me/profile', {
      token: memberA.token,
      body: { phoneShareConsent: false },
    });
    assert.equal(rDisable.status, 200);
    assert.equal(rDisable.json.phoneShareConsent, false);

    const rHostAfterRevoke = await call('GET', `/v1/flights/${flightWithPartner}`, { token: host.token });
    const revView = rHostAfterRevoke.json.members.find((m) => m.user.id === memberA.userId);
    assert.equal(revView.phone, null);
    assert.equal(revView.phoneHiddenReason, 'not_consented');
  });

  test('T14: Host gửi yêu cầu sân, đối tác từ chối / đề xuất giờ / xác nhận -> Flight Confirmed & thu hồi', async () => {
    // Missing hostPhoneConsent -> 422
    const rNoConsent = await call('POST', `/v1/flights/${flightWithPartner}/course-request`, {
      token: host.token,
      body: { note: 'Xin giờ đẹp' },
    });
    assert.equal(rNoConsent.status, 422);

    // Non-host -> 403
    const rNonHost = await call('POST', `/v1/flights/${flightWithPartner}/course-request`, {
      token: memberA.token,
      body: { hostPhoneConsent: true },
    });
    assert.equal(rNonHost.status, 403);

    // Host sends request -> 201
    const rSend = await call('POST', `/v1/flights/${flightWithPartner}/course-request`, {
      token: host.token,
      body: { hostPhoneConsent: true, note: 'Xin 2 xe điện' },
    });
    assert.equal(rSend.status, 201);
    assert.equal(rSend.json.courseRequest.status, 'pending');
    assert.equal(rSend.json.courseRequest.playerCount, 2);
    assert.equal(rSend.json.allowedActions.includes('send_course_request'), false);
    const req1Id = rSend.json.courseRequest.id;

    // Duplicate active request -> 409
    const rDup = await call('POST', `/v1/flights/${flightWithPartner}/course-request`, {
      token: host.token,
      body: { hostPhoneConsent: true },
    });
    assert.equal(rDup.status, 409);

    // partnerOther cannot see or act on courseWithPartner -> 403
    const rOtherList = await call('GET', `/v1/partner/course-requests?courseId=${courseWithPartner}`, {
      token: partnerOther.token,
    });
    assert.equal(rOtherList.status, 403);

    const rOtherConfirm = await call('POST', `/v1/partner/course-requests/${req1Id}/confirm`, {
      token: partnerOther.token,
    });
    assert.equal(rOtherConfirm.status, 403);

    // partnerA lists and sees Host's phone
    const rListPartner = await call('GET', '/v1/partner/course-requests', { token: partnerA.token });
    assert.equal(rListPartner.status, 200);
    assert.equal(rListPartner.json.total, 1);
    assert.equal(rListPartner.json.items[0].host.phone, host.phone);

    // partnerA proposes a new tee time -> Host declines -> cancelled -> Host resends -> partnerA confirms
    const proposedTime = futureIso(50);
    const rPropose = await call('POST', `/v1/partner/course-requests/${req1Id}/propose-time`, {
      token: partnerA.token,
      body: { proposedTeeTime: proposedTime, partnerNote: 'Giờ cũ hết slot, đổi sang giờ này nhé.' },
    });
    assert.equal(rPropose.status, 200);
    assert.equal(rPropose.json.status, 'change_requested');

    const rHostCheckProp = await call('GET', `/v1/flights/${flightWithPartner}`, { token: host.token });
    assert.equal(rHostCheckProp.json.allowedActions.includes('respond_course_proposal'), true);

    const rDecline = await call('POST', `/v1/flights/${flightWithPartner}/course-request/decline-proposal`, {
      token: host.token,
    });
    assert.equal(rDecline.status, 200);
    assert.equal(rDecline.json.courseRequest.status, 'cancelled');

    // Host resends -> partnerA confirms -> Flight transitions to confirmed!
    const rSend2 = await call('POST', `/v1/flights/${flightWithPartner}/course-request`, {
      token: host.token,
      body: { hostPhoneConsent: true, note: 'Gửi lại lần 2' },
    });
    assert.equal(rSend2.status, 201);
    const req2Id = rSend2.json.courseRequest.id;

    const rConfirm = await call('POST', `/v1/partner/course-requests/${req2Id}/confirm`, {
      token: partnerA.token,
    });
    assert.equal(rConfirm.status, 200);
    assert.equal(rConfirm.json.status, 'confirmed');
    assert.equal(rConfirm.json.confirmedVia, 'partner');
    assert.equal(rConfirm.json.flight.status, 'confirmed');

    // Partner revokes confirmation -> Flight returns to ready (since occupiedCount 2 >= minPlayers 2)
    const rRevoke = await call('POST', `/v1/partner/course-requests/${req2Id}/revoke`, {
      token: partnerA.token,
      body: { reason: 'Sân bảo trì đột xuất.' },
    });
    assert.equal(rRevoke.status, 200);
    assert.equal(rRevoke.json.status, 'cancelled');
    assert.equal(rRevoke.json.flight.status, 'ready');
  });

  test('T14 (FR-41): Admin ghi nhận xác nhận ngoài (admin_external) cho sân chưa có đối tác -> Flight Confirmed', async () => {
    const rSend = await call('POST', `/v1/flights/${flightNoPartner}/course-request`, {
      token: host.token,
      body: { hostPhoneConsent: true, note: 'Đặt sân Đông Anh' },
    });
    assert.equal(rSend.status, 201);
    const reqId = rSend.json.courseRequest.id;

    // Admin lists pending requests for courses without partner
    const rAdminList = await call('GET', '/v1/admin/course-requests?hasPartner=false&status=pending', {
      token: adminOp.token,
    });
    assert.equal(rAdminList.status, 200);
    assert.equal(rAdminList.json.items.some((x) => x.id === reqId), true);

    // Partner cannot call admin external-confirm -> 403
    const rForbidden = await call('POST', `/v1/admin/course-requests/${reqId}/external-confirm`, {
      token: partnerA.token,
      body: { note: 'Unauthorized' },
    });
    assert.equal(rForbidden.status, 403);

    // Admin records external confirmation -> Flight Confirmed
    const rExt = await call('POST', `/v1/admin/course-requests/${reqId}/external-confirm`, {
      token: adminOp.token,
      body: { note: 'Gọi hotline 02438750002, chị Lan lễ tân xác nhận giữ 2 chỗ.' },
    });
    assert.equal(rExt.status, 200);
    assert.equal(rExt.json.status, 'confirmed');
    assert.equal(rExt.json.confirmedVia, 'admin_external');
    assert.equal(rExt.json.respondedBy.id, adminOp.userId);
    assert.equal(rExt.json.flight.status, 'confirmed');

    // Verify audit_logs recorded external confirmation
    const auditRes = await db.query(
      `SELECT actor_id, action, note FROM audit_logs WHERE target_type = 'course_request' AND target_id = $1`,
      [reqId],
    );
    assert.equal(auditRes.rows.length, 1);
    assert.equal(auditRes.rows[0].actor_id, adminOp.userId);
    assert.equal(auditRes.rows[0].action, 'course_request_external_confirmed');
  });

  test('T14 (BR-06): Sân đã xác nhận lúc Flight còn thiếu người -> Host hạ minPlayers thì Flight chuyển sang confirmed', async () => {
    const fRes = await call('POST', '/v1/flights', {
      token: host.token,
      body: {
        courseId: courseWithPartner,
        teeTime: futureIso(60),
        audience: 'single_join',
        capacity: 4,
        minPlayers: 3,
        recruitDeadline: futureIso(30),
        purpose: 'social',
      },
    });
    assert.equal(fRes.status, 201);
    const fId = fRes.json.id;

    // Host sends course request while Flight has only 1/3 players (recruiting)
    const rCr = await call('POST', `/v1/flights/${fId}/course-request`, {
      token: host.token,
      body: { hostPhoneConsent: true },
    });
    assert.equal(rCr.status, 201);
    const reqId = rCr.json.courseRequest.id;

    // Partner confirms course request -> Flight stays recruiting (1 < minPlayers 3)
    const rConfirm = await call('POST', `/v1/partner/course-requests/${reqId}/confirm`, {
      token: partnerA.token,
    });
    assert.equal(rConfirm.status, 200);
    assert.equal(rConfirm.json.flight.status, 'recruiting');

    // Accept memberA so occupied = 2 (< minPlayers 3), then Host lowers minPlayers to 2 -> must become confirmed!
    await call('POST', `/v1/flights/${fId}/join-requests`, { token: memberA.token, body: {} });
    const fDetail = await call('GET', `/v1/flights/${fId}`, { token: host.token });
    const mem = fDetail.json.members.find((m) => m.user.id === memberA.userId);
    const rAcc = await call('POST', `/v1/flights/${fId}/members/${mem.id}/accept`, { token: host.token });
    assert.equal(rAcc.status, 200);
    assert.equal(rAcc.json.status, 'recruiting');

    const rPatch = await call('PATCH', `/v1/flights/${fId}`, {
      token: host.token,
      body: { rowVersion: rAcc.json.rowVersion, minPlayers: 2 },
    });
    assert.equal(rPatch.status, 200);
    assert.equal(rPatch.json.status, 'confirmed');
  });

  test('T14 (BR-06): Host đổi lịch quan trọng khi yêu cầu sân đã confirmed -> hủy yêu cầu cũ, Flight về ready và Host gửi lại được yêu cầu mới', async () => {
    const fRes = await call('POST', '/v1/flights', {
      token: host.token,
      body: {
        courseId: courseWithPartner,
        teeTime: futureIso(60),
        audience: 'single_join',
        capacity: 4,
        minPlayers: 3,
        recruitDeadline: futureIso(30),
        purpose: 'social',
      },
    });
    assert.equal(fRes.status, 201);
    const fId = fRes.json.id;

    // Host sends course request and Partner confirms while Flight is still recruiting (1/3)
    const rCr1 = await call('POST', `/v1/flights/${fId}/course-request`, {
      token: host.token,
      body: { hostPhoneConsent: true },
    });
    assert.equal(rCr1.status, 201);
    const req1Id = rCr1.json.courseRequest.id;

    const rConfirm1 = await call('POST', `/v1/partner/course-requests/${req1Id}/confirm`, {
      token: partnerA.token,
    });
    assert.equal(rConfirm1.status, 200);
    assert.equal(rConfirm1.json.status, 'confirmed');

    // Accept memberA so occupied = 2, then Host makes an important schedule change + lowers minPlayers to 2
    await call('POST', `/v1/flights/${fId}/join-requests`, { token: memberA.token, body: {} });
    const fDetail = await call('GET', `/v1/flights/${fId}`, { token: host.token });
    const mem = fDetail.json.members.find((m) => m.user.id === memberA.userId);
    const rAcc = await call('POST', `/v1/flights/${fId}/members/${mem.id}/accept`, { token: host.token });
    assert.equal(rAcc.status, 200);

    const rPatch = await call('PATCH', `/v1/flights/${fId}`, {
      token: host.token,
      body: {
        rowVersion: rAcc.json.rowVersion,
        minPlayers: 2,
        teeTime: futureIso(96),
      },
    });
    assert.equal(rPatch.status, 200);
    assert.equal(rPatch.json.status, 'ready');
    assert.equal(rPatch.json.courseRequest.status, 'cancelled');
    assert.equal(rPatch.json.allowedActions.includes('send_course_request'), true);

    // Host must be able to send a new course request for the new schedule
    const rCr2 = await call('POST', `/v1/flights/${fId}/course-request`, {
      token: host.token,
      body: { hostPhoneConsent: true, note: 'Xin xác nhận lại theo lịch mới' },
    });
    assert.equal(rCr2.status, 201);
    assert.equal(rCr2.json.courseRequest.status, 'pending');
  });
});
