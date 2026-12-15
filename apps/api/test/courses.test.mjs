import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { runMigrations } from '../scripts/migrate.mjs';

const base = process.env.DATABASE_URL;
if (!base) throw new Error('Thiếu DATABASE_URL');

const dbName = `flygolf_c_${randomBytes(4).toString('hex')}`;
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

describe('API Sân và Quyền theo sân', () => {
  let golfer, partnerA, partnerOther, adminUser;
  let areaHcm, areaHn, areaEmpty;
  let courseTsn, courseLb, courseDraft;

  before(async () => {
    golfer = await loginAs('+84981111101', ['golfer'], 'Golfer Test');
    partnerA = await loginAs('+84981111102', ['partner'], 'Đối tác A');
    partnerOther = await loginAs('+84981111103', ['partner'], 'Đối tác Khác');
    adminUser = await loginAs('+84981111104', ['admin_manager'], 'Admin Test');

    areaHcm = (await db.query(`INSERT INTO areas (name, city, sort_order) VALUES ('Gò Vấp', 'TP. Hồ Chí Minh', 2) RETURNING id`)).rows[0].id;
    areaHn = (await db.query(`INSERT INTO areas (name, city, sort_order) VALUES ('Long Biên', 'Hà Nội', 1) RETURNING id`)).rows[0].id;
    areaEmpty = (await db.query(`INSERT INTO areas (name, city, sort_order) VALUES ('Chưa có sân', 'Đà Nẵng', 3) RETURNING id`)).rows[0].id;

    courseTsn = (
      await db.query(
        `INSERT INTO courses (name, address, area_id, latitude, longitude, holes, contact_phone, status, operating_status, status_source, source)
         VALUES ('Sân Golf Tân Sơn Nhất', '6 Tân Sơn, Gò Vấp', $1, 10.8231, 106.6522, 36, '02839876666', 'published', 'active', 'directory', 'directory')
         RETURNING id`,
        [areaHcm],
      )
    ).rows[0].id;

    courseLb = (
      await db.query(
        `INSERT INTO courses (name, address, area_id, latitude, longitude, holes, status, operating_status, status_source, source)
         VALUES ('Sân Golf Long Biên', 'Khu Trung Đoàn 918, Long Biên', $1, 21.0365, 105.9012, 27, 'published', 'active', 'admin', 'admin')
         RETURNING id`,
        [areaHn],
      )
    ).rows[0].id;

    courseDraft = (
      await db.query(
        `INSERT INTO courses (name, address, area_id, status, source)
         VALUES ('Sân Nháp', 'Chưa công bố', $1, 'draft', 'directory') RETURNING id`,
        [areaEmpty],
      )
    ).rows[0].id;

    await db.query(
      `INSERT INTO course_photos (course_id, url, sort_order) VALUES
       ($1, 'https://example.com/tsn-2.jpg', 2),
       ($1, 'https://example.com/tsn-1.jpg', 1)`,
      [courseTsn],
    );

    await db.query(
      `INSERT INTO course_time_windows (course_id, kind, weekdays, opens_at, closes_at) VALUES
       ($1, 'opening', ARRAY[1,2,3,4,5,6,7]::smallint[], '05:30', '18:30'),
       ($1, 'intake', ARRAY[1,2,3,4,5]::smallint[], '08:00', '17:00')`,
      [courseTsn],
    );

    await db.query(
      `INSERT INTO audience_configs (course_id, audience, min_players, max_players, eligibility_text, reference_price_per_person_vnd, cancellation_policy_text, source)
       VALUES ($1, 'single_join', 2, 4, 'Handicap <= 36', 2500000, 'Hủy trước 24h', 'admin')`,
      [courseTsn],
    );

    await db.query(
      `INSERT INTO course_permissions (course_id, user_id, role, granted_by)
       VALUES ($1, $2, 'owner', $3)`,
      [courseTsn, partnerA.userId, adminUser.userId],
    );
  });

  test('GET /v1/areas chỉ trả khu vực có sân published theo sort_order; ?all=true trả tất cả khu vực active', async () => {
    const r = await call('GET', '/v1/areas', { token: golfer.token });
    assert.equal(r.status, 200);
    assert.deepEqual(
      r.json.items.map((a) => a.name),
      ['Long Biên', 'Gò Vấp'],
    );

    const all = await call('GET', '/v1/areas?all=true', { token: golfer.token });
    assert.equal(all.status, 200);
    assert.deepEqual(
      all.json.items.map((a) => a.name),
      ['Long Biên', 'Gò Vấp', 'Chưa có sân'],
    );
  });

  test('GET /v1/courses tìm không dấu, lọc areaId, ẩn sân draft, trả giá thấp nhất & partnerVerified', async () => {
    const all = await call('GET', '/v1/courses', { token: golfer.token });
    assert.equal(all.status, 200);
    assert.equal(all.json.total, 2);
    assert.deepEqual(
      all.json.items.map((c) => c.name),
      ['Sân Golf Long Biên', 'Sân Golf Tân Sơn Nhất'],
    );

    const search = await call('GET', '/v1/courses?q=tan%20son', { token: golfer.token });
    assert.equal(search.status, 200);
    assert.equal(search.json.total, 1);
    const tsn = search.json.items[0];
    assert.equal(tsn.id, courseTsn);
    assert.equal(tsn.coverPhotoUrl, 'https://example.com/tsn-1.jpg');
    assert.equal(tsn.partnerVerified, true);
    assert.equal(tsn.maintenanceActive, false);
    assert.equal(tsn.priceFromVnd, 2500000);
    assert.equal(tsn.priceSource, 'admin');
    assert.match(tsn.priceUpdatedAt, /\+07:00$/);

    const byArea = await call('GET', `/v1/courses?areaId=${areaHn}`, { token: golfer.token });
    assert.equal(byArea.status, 200);
    assert.equal(byArea.json.total, 1);
    assert.equal(byArea.json.items[0].id, courseLb);
    assert.equal(byArea.json.items[0].partnerVerified, false);
    assert.equal(byArea.json.items[0].priceFromVnd, null);

    const badArea = await call('GET', '/v1/courses?areaId=not-a-uuid', { token: golfer.token });
    assert.equal(badArea.status, 422);
    assert.equal(badArea.json.code, 'VALIDATION_FAILED');
  });

  test('GET /v1/courses/:id trả chi tiết đầy đủ kèm fallback platform_default; sân draft trả 404', async () => {
    const draftRes = await call('GET', `/v1/courses/${courseDraft}`, { token: golfer.token });
    assert.equal(draftRes.status, 404);

    const r = await call('GET', `/v1/courses/${courseTsn}`, { token: golfer.token });
    assert.equal(r.status, 200);
    assert.deepEqual(r.json.photos, ['https://example.com/tsn-1.jpg', 'https://example.com/tsn-2.jpg']);
    assert.equal(r.json.openingHours[0].opensAt, '05:30');
    assert.equal(r.json.intakeWindows[0].closesAt, '17:00');
    assert.equal(r.json.audienceConfigs.length, 2);

    const single = r.json.audienceConfigs.find((x) => x.audience === 'single_join');
    const full = r.json.audienceConfigs.find((x) => x.audience === 'full_group');
    assert.equal(single.source, 'admin');
    assert.equal(single.referencePricePerPersonVnd, 2500000);
    assert.equal(full.source, 'platform_default');
    assert.equal(full.referencePricePerPersonVnd, null);
  });

  test('quyền theo sân: chặn golfer và đối tác không có quyền (403); đối tác có quyền cập nhật trạng thái, bảo trì, giá', async () => {
    const asGolfer = await call('PATCH', `/v1/partner/courses/${courseTsn}/status`, {
      token: golfer.token,
      body: { operatingStatus: 'closed', statusNote: 'Hack' },
    });
    assert.equal(asGolfer.status, 403);

    const asOtherPartner = await call('PATCH', `/v1/partner/courses/${courseTsn}/status`, {
      token: partnerOther.token,
      body: { operatingStatus: 'closed', statusNote: 'Không phải sân của tôi' },
    });
    assert.equal(asOtherPartner.status, 403);

    const myCourses = await call('GET', '/v1/partner/courses', { token: partnerA.token });
    assert.equal(myCourses.status, 200);
    assert.equal(myCourses.json.items.length, 1);
    assert.equal(myCourses.json.items[0].permissionRole, 'owner');

    // Update course status -> statusSource becomes partner
    const st = await call('PATCH', `/v1/partner/courses/${courseTsn}/status`, {
      token: partnerA.token,
      body: { operatingStatus: 'limited', statusNote: 'Bảo trì 9 hố đầu' },
    });
    assert.equal(st.status, 200);
    assert.equal(st.json.operatingStatus, 'limited');
    assert.equal(st.json.statusSource, 'partner');

    // Create a maintenance notice -> maintenanceActive = true
    const notice = await call('POST', `/v1/partner/courses/${courseTsn}/notices`, {
      token: partnerA.token,
      body: {
        title: 'Bảo trì sân cỏ',
        message: 'Đóng 9 hố A sáng thứ Hai',
        startsAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      },
    });
    assert.equal(notice.status, 201);

    // Update audience prices -> priceSource = partner
    const cfg = await call('PUT', `/v1/partner/courses/${courseTsn}/audience-configs/single_join`, {
      token: partnerA.token,
      body: {
        minPlayers: 2,
        maxPlayers: 4,
        eligibilityText: 'Mọi trình độ',
        referencePricePerPersonVnd: 2200000,
        cancellationPolicyText: 'Hủy trước 12h',
      },
    });
    assert.equal(cfg.status, 200);
    assert.equal(cfg.json.source, 'partner');
    assert.equal(cfg.json.referencePricePerPersonVnd, 2200000);

    const detail = await call('GET', `/v1/courses/${courseTsn}`, { token: golfer.token });
    assert.equal(detail.status, 200);
    assert.equal(detail.json.operatingStatus, 'limited');
    assert.equal(detail.json.statusSource, 'partner');
    assert.equal(detail.json.maintenanceActive, true);
    assert.equal(detail.json.maintenanceNotices.length, 1);
    assert.equal(detail.json.priceFromVnd, 2200000);
    assert.equal(detail.json.priceSource, 'partner');

    // Delete the maintenance notice
    const del = await call('DELETE', `/v1/partner/courses/${courseTsn}/notices/${notice.json.id}`, {
      token: partnerA.token,
    });
    assert.equal(del.status, 204);

    // Revoke permission -> 403 immediately
    await db.query(`UPDATE course_permissions SET revoked_at = now() WHERE course_id = $1 AND user_id = $2`, [
      courseTsn,
      partnerA.userId,
    ]);
    const revoked = await call('PATCH', `/v1/partner/courses/${courseTsn}/status`, {
      token: partnerA.token,
      body: { operatingStatus: 'active' },
    });
    assert.equal(revoked.status, 403);
  });
});
