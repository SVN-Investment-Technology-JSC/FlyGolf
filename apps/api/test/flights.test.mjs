import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { runMigrations } from '../scripts/migrate.mjs';

const base = process.env.DATABASE_URL;
if (!base) throw new Error('Thiếu DATABASE_URL');

const dbName = `flygolf_f_${randomBytes(4).toString('hex')}`;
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

async function call(method, path, { body, token, headers = {} } = {}) {
  const h = { ...headers };
  if (body !== undefined) h['content-type'] = 'application/json';
  if (token) h.authorization = `Bearer ${token}`;
  const res = await fetch(`${origin}/api${path}`, {
    method,
    headers: h,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) : null };
}

async function loginAs(phone, displayName) {
  await db.query(
    `INSERT INTO users (phone, display_name, roles) VALUES ($1, $2, ARRAY['golfer'])
     ON CONFLICT (phone) DO UPDATE SET display_name = EXCLUDED.display_name`,
    [phone, displayName],
  );
  await call('POST', '/v1/auth/otp/request', { body: { phone } });
  const r = await call('POST', '/v1/auth/otp/verify', { body: { phone, code: OTP, client: 'mobile' } });
  assert.equal(r.status, 200);
  return { userId: r.json.user.id, token: r.json.tokens.accessToken, phone };
}

const futureIso = (hours) => new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();

describe('API Flight: vòng đời, thành viên, khóa nguyên tử & đồng thời', () => {
  let host, g1, g2, g3, blockedUser;
  let courseOpen, courseClosed;

  before(async () => {
    host = await loginAs('+84982222201', 'Host A');
    g1 = await loginAs('+84982222202', 'Golfer 1');
    g2 = await loginAs('+84982222203', 'Golfer 2');
    g3 = await loginAs('+84982222204', 'Golfer 3');
    blockedUser = await loginAs('+84982222205', 'Golfer Bị Chặn');

    // Host đồng ý chia sẻ SĐT
    await db.query(`INSERT INTO consents (user_id, type, version) VALUES ($1, 'phone_share', '1')`, [host.userId]);
    // Host chặn blockedUser
    await db.query(`INSERT INTO blocks (blocker_id, blocked_id) VALUES ($1, $2)`, [host.userId, blockedUser.userId]);

    const areaId = (await db.query(`INSERT INTO areas (name, city) VALUES ('Quận 9', 'TP. Hồ Chí Minh') RETURNING id`)).rows[0].id;
    courseOpen = (
      await db.query(
        `INSERT INTO courses (name, address, area_id, latitude, longitude, holes, status, operating_status, source)
         VALUES ('Sân Mở', '1 Đường A', $1, 10.8, 106.8, 18, 'published', 'active', 'directory') RETURNING id`,
        [areaId],
      )
    ).rows[0].id;
    courseClosed = (
      await db.query(
        `INSERT INTO courses (name, address, area_id, latitude, longitude, holes, status, operating_status, source)
         VALUES ('Sân Đóng', '2 Đường B', $1, 10.8, 106.8, 18, 'published', 'closed', 'directory') RETURNING id`,
        [areaId],
      )
    ).rows[0].id;
  });

  test('danh mục mục đích chơi và quy tắc thời gian đọc từ DB', async () => {
    const p = await call('GET', '/v1/flight-purposes', { token: host.token });
    assert.equal(p.status, 200);
    assert.deepEqual(
      p.json.items.map((x) => x.code),
      ['social', 'practice', 'competitive'],
    );

    const rules = await call('GET', '/v1/settings/flight-rules', { token: host.token });
    assert.equal(rules.status, 200);
    assert.equal(rules.json.minLeadTimeHours, 2);
    assert.equal(rules.json.defaultRecruitDeadlineHoursBefore, 12);
  });

  test('tạo Flight: Idempotency-Key chống tạo trùng, kiểm sân đóng & giới hạn sân, lọc chặn 2 chiều', async () => {
    const closed = await call('POST', '/v1/flights', {
      token: host.token,
      body: { courseId: courseClosed, audience: 'single_join', teeTime: futureIso(24), capacity: 4, minPlayers: 2, purpose: 'social' },
    });
    assert.equal(closed.status, 409);
    assert.equal(closed.json.code, 'COURSE_UNAVAILABLE');

    const overLimit = await call('POST', '/v1/flights', {
      token: host.token,
      body: { courseId: courseOpen, audience: 'single_join', teeTime: futureIso(24), capacity: 6, minPlayers: 2, purpose: 'social' },
    });
    assert.equal(overLimit.status, 422);
    assert.equal(overLimit.json.code, 'OUT_OF_COURSE_LIMITS');

    const payload = {
      courseId: courseOpen,
      audience: 'single_join',
      teeTime: futureIso(36),
      capacity: 4,
      minPlayers: 2,
      purpose: 'social',
      description: 'Đánh giao lưu sáng',
    };
    const r1 = await call('POST', '/v1/flights', {
      token: host.token,
      headers: { 'Idempotency-Key': 'idem-flight-1' },
      body: payload,
    });
    assert.equal(r1.status, 201);
    assert.equal(r1.json.status, 'recruiting');
    assert.equal(r1.json.acceptedCount, 1);
    assert.equal(r1.json.openSlots, 3);
    assert.equal(r1.json.viewer.role, 'host');

    // Gửi lại cùng key + cùng nội dung -> trả đúng Flight cũ
    const r2 = await call('POST', '/v1/flights', {
      token: host.token,
      headers: { 'Idempotency-Key': 'idem-flight-1' },
      body: payload,
    });
    assert.equal(r2.status, 201);
    assert.equal(r2.json.id, r1.json.id);

    // Gửi lại cùng key + khác nội dung -> 422
    const r3 = await call('POST', '/v1/flights', {
      token: host.token,
      headers: { 'Idempotency-Key': 'idem-flight-1' },
      body: { ...payload, description: 'Khác nội dung' },
    });
    assert.equal(r3.status, 422);

    // Người bị chặn không thấy Flight ở danh sách và 404 khi xem chi tiết
    const listBlocked = await call('GET', '/v1/flights', { token: blockedUser.token });
    assert.equal(listBlocked.status, 200);
    assert.equal(listBlocked.json.items.some((f) => f.id === r1.json.id), false);

    const detailBlocked = await call('GET', `/v1/flights/${r1.json.id}`, { token: blockedUser.token });
    assert.equal(detailBlocked.status, 404);
  });

  test('vòng đời sửa Flight (khóa lạc quan rowVersion, tăng scheduleVersion), đóng tuyển và hủy', async () => {
    const f = (
      await call('POST', '/v1/flights', {
        token: host.token,
        body: { courseId: courseOpen, audience: 'single_join', teeTime: futureIso(48), capacity: 4, minPlayers: 2, purpose: 'social' },
      })
    ).json;

    // Người không phải Host sửa -> 403
    const forbidden = await call('PATCH', `/v1/flights/${f.id}`, { token: g1.token, body: { description: 'Hack' } });
    assert.equal(forbidden.status, 403);

    // Đổi giờ lệch > 60 phút -> tăng scheduleVersion và rowVersion
    const upd = await call('PATCH', `/v1/flights/${f.id}`, {
      token: host.token,
      body: { teeTime: futureIso(52), rowVersion: f.rowVersion },
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.json.scheduleVersion, 2);
    assert.equal(upd.json.rowVersion, f.rowVersion + 1);

    // Gửi rowVersion cũ -> 409 INVALID_STATE
    const stale = await call('PATCH', `/v1/flights/${f.id}`, {
      token: host.token,
      body: { description: 'Cũ', rowVersion: f.rowVersion },
    });
    assert.equal(stale.status, 409);

    // g1 xin vào rồi Host đóng tuyển -> đơn g1 bị chuyển thành declined
    const join = await call('POST', `/v1/flights/${f.id}/join-requests`, { token: g1.token, body: { message: 'Cho vào nhé' } });
    assert.equal(join.status, 201);
    const closed = await call('POST', `/v1/flights/${f.id}/close-recruitment`, { token: host.token });
    assert.equal(closed.status, 200);
    assert.equal(closed.json.pendingRequestCount, 0);

    // Xin vào sau khi đóng tuyển -> 409 RECRUITMENT_CLOSED
    const joinAfterClose = await call('POST', `/v1/flights/${f.id}/join-requests`, { token: g2.token, body: {} });
    assert.equal(joinAfterClose.status, 409);
    assert.equal(joinAfterClose.json.code, 'RECRUITMENT_CLOSED');

    // Hủy Flight (bắt buộc reason)
    const cancelNoReason = await call('POST', `/v1/flights/${f.id}/cancel`, { token: host.token, body: {} });
    assert.equal(cancelNoReason.status, 422);
    const cancelled = await call('POST', `/v1/flights/${f.id}/cancel`, {
      token: host.token,
      body: { reason: 'Trời mưa lớn' },
    });
    assert.equal(cancelled.status, 200);
    assert.equal(cancelled.json.status, 'cancelled');
    assert.equal(cancelled.json.cancelReason, 'Trời mưa lớn');
  });

  test('xin vào, hủy đơn, từ chối, rút thành viên (ready -> recruiting) và ẩn/hiện SĐT theo consent', async () => {
    const f = (
      await call('POST', '/v1/flights', {
        token: host.token,
        body: { courseId: courseOpen, audience: 'single_join', teeTime: futureIso(40), capacity: 3, minPlayers: 2, purpose: 'practice' },
      })
    ).json;

    // Host không tự xin vào
    const selfJoin = await call('POST', `/v1/flights/${f.id}/join-requests`, { token: host.token, body: {} });
    assert.equal(selfJoin.status, 409);
    assert.equal(selfJoin.json.code, 'HOST_CANNOT_JOIN');

    // g1 chưa là thành viên -> không thấy SĐT Host (not_member)
    const viewBefore = await call('GET', `/v1/flights/${f.id}`, { token: g1.token });
    assert.equal(viewBefore.json.members[0].phone, null);
    assert.equal(viewBefore.json.members[0].phoneHiddenReason, 'not_member');

    // g1 xin vào -> xin trùng lần 2 báo 409 ALREADY_REQUESTED
    await call('POST', `/v1/flights/${f.id}/join-requests`, { token: g1.token, body: { message: 'Hcp 18' } });
    const dup = await call('POST', `/v1/flights/${f.id}/join-requests`, { token: g1.token, body: {} });
    assert.equal(dup.status, 409);
    assert.equal(dup.json.code, 'ALREADY_REQUESTED');

    // g2 xin vào rồi tự hủy đơn
    await call('POST', `/v1/flights/${f.id}/join-requests`, { token: g2.token, body: {} });
    const cancelMine = await call('DELETE', `/v1/flights/${f.id}/join-requests/mine`, { token: g2.token });
    assert.equal(cancelMine.status, 200);
    assert.equal(cancelMine.json.viewer.role, 'none');

    // g3 xin vào rồi bị Host từ chối
    const j3 = await call('POST', `/v1/flights/${f.id}/join-requests`, { token: g3.token, body: {} });
    const m3Id = j3.json.viewer.memberId;
    const dec = await call('POST', `/v1/flights/${f.id}/members/${m3Id}/decline`, { token: host.token });
    assert.equal(dec.status, 200);

    // Host duyệt g1 -> Flight chuyển recruiting -> ready; g1 thấy SĐT Host (vì Host đã consent)
    const hostView = await call('GET', `/v1/flights/${f.id}`, { token: host.token });
    const m1Id = hostView.json.members.find((m) => m.user.id === g1.userId).id;
    const acc = await call('POST', `/v1/flights/${f.id}/members/${m1Id}/accept`, { token: host.token });
    assert.equal(acc.status, 200);
    assert.equal(acc.json.status, 'ready');
    assert.equal(acc.json.acceptedCount, 2);

    const viewAfter = await call('GET', `/v1/flights/${f.id}`, { token: g1.token });
    const hostMember = viewAfter.json.members.find((m) => m.isHost);
    assert.equal(hostMember.phone, host.phone);
    assert.equal(hostMember.phoneHiddenReason, null);

    // g1 rút -> tụt dưới minPlayers (2) -> Flight quay về recruiting
    const wd = await call('POST', `/v1/flights/${f.id}/withdraw`, { token: g1.token, body: { reason: 'Bận đột xuất' } });
    assert.equal(wd.status, 200);
    assert.equal(wd.json.status, 'recruiting');
    assert.equal(wd.json.acceptedCount, 1);
  });

  test('DUYỆT SUẤT CUỐI ĐỒNG THỜI (Concurrency): bắn song song 3 lệnh accept vào 1 suất cuối -> đúng 1 thành công, 2 bị 409 FLIGHT_FULL', async () => {
    // Flight capacity = 2 (Host chiếm 1 chỗ -> chỉ còn ĐÚNG 1 suất cuối!)
    const f = (
      await call('POST', '/v1/flights', {
        token: host.token,
        body: { courseId: courseOpen, audience: 'single_join', teeTime: futureIso(60), capacity: 2, minPlayers: 2, purpose: 'social' },
      })
    ).json;
    assert.equal(f.openSlots, 1);

    // 3 golfer cùng gửi yêu cầu xin vào
    const [j1, j2, j3] = await Promise.all([
      call('POST', `/v1/flights/${f.id}/join-requests`, { token: g1.token, body: { message: '1' } }),
      call('POST', `/v1/flights/${f.id}/join-requests`, { token: g2.token, body: { message: '2' } }),
      call('POST', `/v1/flights/${f.id}/join-requests`, { token: g3.token, body: { message: '3' } }),
    ]);
    assert.equal(j1.status, 201);
    assert.equal(j2.status, 201);
    assert.equal(j3.status, 201);

    const mIds = [j1.json.viewer.memberId, j2.json.viewer.memberId, j3.json.viewer.memberId];

    // Bắn đồng thời 3 lệnh accept vào cùng 1 suất cuối
    const results = await Promise.all(
      mIds.map((mId) => call('POST', `/v1/flights/${f.id}/members/${mId}/accept`, { token: host.token })),
    );

    const okCount = results.filter((r) => r.status === 200).length;
    const fullCount = results.filter((r) => r.status === 409 && r.json.code === 'FLIGHT_FULL').length;

    assert.equal(okCount, 1, `Phải có đúng 1 người được duyệt, thực tế: ${JSON.stringify(results.map((r) => r.status))}`);
    assert.equal(fullCount, 2, `Phải có đúng 2 lệnh bị FLIGHT_FULL, thực tế: ${JSON.stringify(results.map((r) => r.json?.code))}`);

    // Kiểm tra DB thực tế: tổng accepted đúng bằng capacity (2), tuyệt đối không lố chỗ
    const finalFlight = await call('GET', `/v1/flights/${f.id}`, { token: host.token });
    assert.equal(finalFlight.json.acceptedCount, 2);
    assert.equal(finalFlight.json.openSlots, 0);
    assert.equal(finalFlight.json.status, 'ready');
  });
});
