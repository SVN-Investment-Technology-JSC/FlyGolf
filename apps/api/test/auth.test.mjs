// T06 tests: OTP login, sessions, web cookies, mobile Bearer, CSRF, multi-value roles (docs/decisions/0003).
// Boots the Nest app from dist/ (needs `pnpm build` first) on a temp DB, calls over real HTTP.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { runMigrations } from '../scripts/migrate.mjs';

const base = process.env.DATABASE_URL;
if (!base) throw new Error('Thiếu DATABASE_URL');

const dbName = `flygolf_a_${randomBytes(4).toString('hex')}`;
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

let seq = 0;
const newPhone = () => `09${String(70000000 + ++seq)}`; // 0970000001…

async function call(method, path, { body, headers = {}, cookies } = {}) {
  const h = { ...headers };
  if (body !== undefined) h['content-type'] = 'application/json';
  if (cookies) h.cookie = Object.entries(cookies).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('; ');
  const res = await fetch(`${origin}/api${path}`, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) : null, setCookie: res.headers.getSetCookie() };
}

// Merge Set-Cookie into a jar { name: { value, attrs } }; Max-Age=0 means deleted.
function jar(setCookie, prev = {}) {
  const out = { ...prev };
  for (const line of setCookie) {
    const [pair, ...attrs] = line.split(';').map((s) => s.trim());
    const i = pair.indexOf('=');
    const name = pair.slice(0, i);
    const a = Object.fromEntries(attrs.map((x) => { const j = x.indexOf('='); return j < 0 ? [x.toLowerCase(), true] : [x.slice(0, j).toLowerCase(), x.slice(j + 1)]; }));
    if (a['max-age'] === '0') delete out[name];
    else out[name] = { value: decodeURIComponent(pair.slice(i + 1)), attrs: a };
  }
  return out;
}
const values = (j) => Object.fromEntries(Object.entries(j).map(([k, v]) => [k, v.value]));

async function otp(phone) {
  await db.query('DELETE FROM otp_challenges WHERE phone = $1', [`+84${phone.slice(1)}`]); // skip the resend limit
  return call('POST', '/v1/auth/otp/request', { body: { phone } });
}
const verify = (phone, extra = {}) =>
  call('POST', '/v1/auth/otp/verify', { body: { phone, code: OTP, displayName: 'Nguyễn Lan', termsVersion: 'v1', ...extra } });

describe('OTP và đăng nhập', () => {
  test('health vẫn mở và /me chưa đăng nhập trả 401 đúng định dạng lỗi', async () => {
    const h = await call('GET', '/health');
    assert.equal(h.status, 200);
    const r = await call('GET', '/v1/me');
    assert.equal(r.status, 401);
    assert.equal(r.json.code, 'UNAUTHENTICATED');
    assert.ok(r.json.message);
    assert.ok('details' in r.json);
  });

  test('số điện thoại sai định dạng: 422 VALIDATION_FAILED với field phone', async () => {
    const r = await call('POST', '/v1/auth/otp/request', { body: { phone: '12345' } });
    assert.equal(r.status, 422);
    assert.equal(r.json.code, 'VALIDATION_FAILED');
    assert.equal(r.json.details.fields[0].field, 'phone');
  });

  test('mobile: tài khoản mới nhận tokens trong body, /me bằng Bearer, vai trò golfer', async () => {
    const phone = newPhone();
    const o = await otp(phone);
    assert.equal(o.status, 200);
    assert.equal(o.json.resendAfterSeconds, 60);
    const v = await verify(phone, { client: 'mobile' });
    assert.equal(v.status, 200, JSON.stringify(v.json));
    assert.equal(v.setCookie.length, 0);
    assert.equal(v.json.user.displayName, 'Nguyễn Lan');
    assert.deepEqual(v.json.user.roles, ['golfer']);
    assert.equal(v.json.user.avatarUrl, null);
    assert.ok(v.json.tokens.accessToken && v.json.tokens.refreshToken);
    const me = await call('GET', '/v1/me', { headers: { authorization: `Bearer ${v.json.tokens.accessToken}` } });
    assert.equal(me.status, 200);
    assert.equal(me.json.id, v.json.user.id);
    // terms are recorded
    const c = await db.query(`SELECT version FROM consents WHERE user_id = $1 AND type = 'terms_privacy'`, [v.json.user.id]);
    assert.equal(c.rows[0].version, 'v1');
  });

  test('tài khoản mới thiếu tên hoặc điều khoản: 422 REQUIRED, chưa tiêu thụ mã', async () => {
    const phone = newPhone();
    await otp(phone);
    const r = await call('POST', '/v1/auth/otp/verify', { body: { phone, code: OTP, client: 'mobile' } });
    assert.equal(r.status, 422);
    assert.deepEqual(r.json.details.fields.map((f) => f.field).sort(), ['displayName', 'termsVersion']);
    const ok = await verify(phone, { client: 'mobile' }); // same code, with all fields filled it gets in
    assert.equal(ok.status, 200);
  });

  test('mã sai: 422 INVALID; sai 5 lần thì khóa 429 dù sau đó nhập đúng', async () => {
    const phone = newPhone();
    await otp(phone);
    for (let i = 0; i < 5; i++) {
      const r = await verify(phone, { client: 'mobile', code: '000000' });
      assert.equal(r.status, 422);
      assert.equal(r.json.details.fields[0].code, 'INVALID');
    }
    const locked = await verify(phone, { client: 'mobile' });
    assert.equal(locked.status, 429);
    assert.equal(locked.json.code, 'RATE_LIMITED');
  });

  test('mã hết hạn: 422 EXPIRED; mã chỉ dùng một lần', async () => {
    const phone = newPhone();
    await otp(phone);
    await db.query(`UPDATE otp_challenges SET expires_at = now() - interval '1 second' WHERE phone = $1`, [`+84${phone.slice(1)}`]);
    const r = await verify(phone, { client: 'mobile' });
    assert.equal(r.status, 422);
    assert.equal(r.json.details.fields[0].code, 'EXPIRED');

    const p2 = newPhone();
    await otp(p2);
    assert.equal((await verify(p2, { client: 'mobile' })).status, 200);
    assert.equal((await verify(p2, { client: 'mobile' })).status, 422); // already consumed
  });

  test('gửi lại trong 60 giây: 429 RATE_LIMITED', async () => {
    const phone = newPhone();
    assert.equal((await call('POST', '/v1/auth/otp/request', { body: { phone } })).status, 200);
    const again = await call('POST', '/v1/auth/otp/request', { body: { phone } });
    assert.equal(again.status, 429);
    assert.equal(again.json.code, 'RATE_LIMITED');
  });

  test('tài khoản bị khóa: 403 FORBIDDEN', async () => {
    const phone = newPhone();
    await otp(phone);
    const first = await verify(phone, { client: 'mobile' });
    await db.query(`UPDATE users SET status = 'blocked' WHERE id = $1`, [first.json.user.id]);
    await otp(phone);
    const r = await verify(phone, { client: 'mobile' });
    assert.equal(r.status, 403);
    // the old session is no longer usable either
    const me = await call('GET', '/v1/me', { headers: { authorization: `Bearer ${first.json.tokens.accessToken}` } });
    assert.equal(me.status, 403);
  });
});

describe('phiên web: cookie, CSRF, xoay refresh token, đăng xuất', () => {
  let cookies;
  let userId;
  const phone = newPhone();

  test('đăng nhập web đặt đúng bốn cookie với thuộc tính đã chốt', async () => {
    await otp(phone);
    const v = await verify(phone, { client: 'web' });
    assert.equal(v.status, 200);
    assert.equal(v.json.tokens, null);
    userId = v.json.user.id;
    cookies = jar(v.setCookie);
    assert.deepEqual(Object.keys(cookies).sort(), ['fg_csrf', 'fg_refresh', 'fg_session', 'fg_session_exp']);
    const s = cookies.fg_session.attrs, r = cookies.fg_refresh.attrs, c = cookies.fg_csrf.attrs, e = cookies.fg_session_exp.attrs;
    assert.ok(s.httponly && s.samesite === 'Lax' && s.path === '/' && s['max-age'] === '1800');
    assert.ok(r.httponly && r.samesite === 'Lax' && r.path === '/api/v1/auth' && r['max-age'] === String(30 * 86400));
    assert.ok(!c.httponly && c.samesite === 'Lax' && c.path === '/');
    assert.ok(!e.httponly && e.path === '/');
    assert.ok(Number(cookies.fg_session_exp.value) > Date.now());
    assert.ok(!('secure' in s), 'AUTH_COOKIE_SECURE=false thì không đặt Secure');
  });

  test('/me bằng cookie; có cả Bearer sai và cookie đúng thì ưu tiên Bearer (401)', async () => {
    const me = await call('GET', '/v1/me', { cookies: values(cookies) });
    assert.equal(me.status, 200);
    assert.equal(me.json.id, userId);
    const both = await call('GET', '/v1/me', { cookies: values(cookies), headers: { authorization: 'Bearer sai' } });
    assert.equal(both.status, 401);
  });

  test('refresh qua cookie thiếu hoặc sai CSRF: 403, token chưa bị xoay', async () => {
    const none = await call('POST', '/v1/auth/refresh', { cookies: values(cookies) });
    assert.equal(none.status, 403);
    assert.equal(none.json.code, 'FORBIDDEN');
    const wrong = await call('POST', '/v1/auth/refresh', { cookies: values(cookies), headers: { 'x-csrf-token': 'khac' } });
    assert.equal(wrong.status, 403);
    // CSRF cookie and header match but are not the session's code: also rejected
    const forged = await call('POST', '/v1/auth/refresh', { cookies: { ...values(cookies), fg_csrf: 'x' }, headers: { 'x-csrf-token': 'x' } });
    assert.equal(forged.status, 403);
  });

  test('refresh đúng CSRF: đặt lại cookie, body có user, refresh token cũ hết dùng được', async () => {
    const old = values(cookies);
    const r = await call('POST', '/v1/auth/refresh', { cookies: old, headers: { 'x-csrf-token': old.fg_csrf } });
    assert.equal(r.status, 200, JSON.stringify(r.json));
    assert.equal(r.json.user.id, userId);
    assert.equal(r.json.tokens, null);
    const next = jar(r.setCookie, cookies);
    assert.notEqual(next.fg_refresh.value, old.fg_refresh);
    assert.notEqual(next.fg_csrf.value, old.fg_csrf);
    const reuse = await call('POST', '/v1/auth/refresh', { cookies: old, headers: { 'x-csrf-token': old.fg_csrf } });
    assert.equal(reuse.status, 401);
    cookies = next;
    assert.equal((await call('GET', '/v1/me', { cookies: values(cookies) })).status, 200);
  });

  test('refresh qua body với phiên web (hoặc ngược lại): 401', async () => {
    const r = await call('POST', '/v1/auth/refresh', { body: { refreshToken: cookies.fg_refresh.value } });
    assert.equal(r.status, 401);
  });

  test('thêm vai trò partner: /me thấy ngay với cùng token, không cần đăng nhập lại', async () => {
    const before = await call('GET', '/v1/me', { cookies: values(cookies) });
    assert.deepEqual(before.json.roles, ['golfer']);
    await db.query(`UPDATE users SET roles = array_append(roles, 'partner') WHERE id = $1`, [userId]);
    const after = await call('GET', '/v1/me', { cookies: values(cookies) });
    assert.equal(after.status, 200);
    assert.deepEqual(after.json.roles, ['golfer', 'partner']);
  });

  test('đăng xuất cần CSRF khi dùng cookie; xóa đủ bốn cookie; idempotent', async () => {
    const noCsrf = await call('POST', '/v1/auth/logout', { cookies: values(cookies) });
    assert.equal(noCsrf.status, 403);
    const out = await call('POST', '/v1/auth/logout', { cookies: values(cookies), headers: { 'x-csrf-token': cookies.fg_csrf.value } });
    assert.equal(out.status, 204);
    const cleared = out.setCookie.map((l) => l.split(';').map((x) => x.trim()));
    assert.equal(cleared.length, 4);
    for (const parts of cleared) assert.ok(parts.includes('Max-Age=0'), parts.join(';'));
    const refreshCleared = cleared.find((p) => p[0].startsWith('fg_refresh='));
    assert.ok(refreshCleared.includes('Path=/api/v1/auth'), 'xóa fg_refresh phải đúng Path lúc đặt');

    assert.equal((await call('GET', '/v1/me', { cookies: values(cookies) })).status, 401);
    assert.equal((await call('POST', '/v1/auth/refresh', { cookies: values(cookies), headers: { 'x-csrf-token': cookies.fg_csrf.value } })).status, 401);
    // already logged out, calling again still returns 204 (with or without the old cookie)
    const again = await call('POST', '/v1/auth/logout', { cookies: values(cookies), headers: { 'x-csrf-token': cookies.fg_csrf.value } });
    assert.equal(again.status, 204);
    assert.equal((await call('POST', '/v1/auth/logout')).status, 204);
  });
});

describe('dữ liệu mẫu dev', () => {
  test('nạp tài khoản bốn vai trò, chạy lại không trùng, đăng nhập bằng OTP cố định', async () => {
    const { seedDev } = await import('../scripts/seed-dev.mjs');
    await seedDev(url.toString(), () => {});
    await seedDev(url.toString(), () => {});
    const r = await db.query(`SELECT count(*)::int AS n FROM users WHERE phone LIKE '+8490000000_'`);
    assert.equal(r.rows[0].n, 6);
    const perms = await db.query(`SELECT count(*)::int AS n FROM course_permissions WHERE revoked_at IS NULL`);
    assert.equal(perms.rows[0].n, 2);
    await otp('0900000006');
    const v = await call('POST', '/v1/auth/otp/verify', { body: { phone: '0900000006', code: OTP, client: 'mobile' } });
    assert.equal(v.status, 200);
    assert.deepEqual(v.json.user.roles, ['golfer', 'partner']); // one user granted both roles
  });
});

describe('phiên mobile và vai trò', () => {
  test('refresh qua body xoay token; Bearer đăng xuất không cần CSRF', async () => {
    const phone = newPhone();
    await otp(phone);
    const v = await verify(phone, { client: 'mobile' });
    const r = await call('POST', '/v1/auth/refresh', { body: { refreshToken: v.json.tokens.refreshToken } });
    assert.equal(r.status, 200);
    assert.equal(r.setCookie.length, 0);
    assert.notEqual(r.json.tokens.refreshToken, v.json.tokens.refreshToken);
    assert.equal((await call('POST', '/v1/auth/refresh', { body: { refreshToken: v.json.tokens.refreshToken } })).status, 401);

    const out = await call('POST', '/v1/auth/logout', { headers: { authorization: `Bearer ${r.json.tokens.accessToken}` } });
    assert.equal(out.status, 204);
    assert.equal((await call('GET', '/v1/me', { headers: { authorization: `Bearer ${r.json.tokens.accessToken}` } })).status, 401);
  });

  test('access token giả hoặc hết hạn: 401', async () => {
    const { signAccess } = await import('../dist/auth/tokens.js');
    const forged = signAccess('khoa-khac', { sub: '00000000-0000-0000-0000-000000000000', sid: '00000000-0000-0000-0000-000000000000' }, 60);
    assert.equal((await call('GET', '/v1/me', { headers: { authorization: `Bearer ${forged.token}` } })).status, 401);
    assert.equal((await call('GET', '/v1/me', { headers: { authorization: 'Bearer abc.def.ghi' } })).status, 401);
  });

  test('guard vai trò: người có nhiều vai trò khớp khi có một trong các vai trò yêu cầu', async () => {
    const { Roles, AuthGuard } = await import('../dist/auth/auth.guard.js');
    const { Reflector } = await import('@nestjs/core');
    class C { handler() {} }
    Roles('partner')(C.prototype, 'handler', Object.getOwnPropertyDescriptor(C.prototype, 'handler'));
    const make = (roles) => ({
      getHandler: () => C.prototype.handler, getClass: () => C,
      switchToHttp: () => ({ getRequest: () => ({ method: 'GET', headers: { authorization: 'Bearer t' } }) }),
    });
    const stub = (roles) => new AuthGuard(new Reflector(), { authenticate: async () => ({ userId: 'u', sessionId: 's', roles, channel: 'web' }) }, { allowedOrigins: [] });
    assert.equal(await stub(['golfer', 'partner']).canActivate(make()), true);
    await assert.rejects(stub(['golfer']).canActivate(make()), (e) => e.getStatus() === 403);
  });
});

describe('hồ sơ golfer (/me, /me/profile, /me/avatar)', () => {
  test('GET /me trả profile null ban đầu; PATCH /me/profile hỗ trợ areaId FK và validate 0..54', async () => {
    const phone = newPhone();
    await otp(phone);
    const v = await verify(phone, { client: 'mobile' });
    assert.equal(v.status, 200);
    const auth = { authorization: `Bearer ${v.json.tokens.accessToken}` };

    const areaId = (await db.query(`INSERT INTO areas (name, city) VALUES ('Quận 7', 'TP. Hồ Chí Minh') RETURNING id`)).rows[0].id;

    const me0 = await call('GET', '/v1/me', { headers: auth });
    assert.equal(me0.status, 200);
    assert.equal(me0.json.profile, null);

    const badHcp = await call('PATCH', '/v1/me/profile', { headers: auth, body: { handicap: 55 } });
    assert.equal(badHcp.status, 422);
    assert.equal(badHcp.json.code, 'VALIDATION_FAILED');

    const badArea = await call('PATCH', '/v1/me/profile', {
      headers: auth,
      body: { areaId: '00000000-0000-0000-0000-000000000000' },
    });
    assert.equal(badArea.status, 422);

    const p1 = await call('PATCH', '/v1/me/profile', {
      headers: auth,
      body: { areaId, handicap: 18.5 },
    });
    assert.equal(p1.status, 200);
    assert.deepEqual(p1.json, { areaId, region: 'Quận 7', handicap: 18.5 });

    // Updating only handicap keeps areaId & region
    const p2 = await call('PATCH', '/v1/me/profile', { headers: auth, body: { handicap: 16.0 } });
    assert.equal(p2.status, 200);
    assert.deepEqual(p2.json, { areaId, region: 'Quận 7', handicap: 16 });

    const me1 = await call('GET', '/v1/me', { headers: auth });
    assert.equal(me1.status, 200);
    assert.deepEqual(me1.json.profile, { areaId, region: 'Quận 7', handicap: 16 });
  });

  test('POST /me/avatar tải ảnh PNG hợp lệ và từ chối file không phải ảnh', async () => {
    const phone = newPhone();
    await otp(phone);
    const v = await verify(phone, { client: 'mobile' });
    const token = v.json.tokens.accessToken;

    const badForm = new FormData();
    badForm.append('file', new Blob(['not-an-image'], { type: 'text/plain' }), 'bad.txt');
    const badRes = await fetch(`${origin}/api/v1/me/avatar`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
      body: badForm,
    });
    assert.equal(badRes.status, 422);

    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const okForm = new FormData();
    okForm.append('file', new Blob([pngBytes], { type: 'image/png' }), 'avatar.png');
    const okRes = await fetch(`${origin}/api/v1/me/avatar`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
      body: okForm,
    });
    assert.equal(okRes.status, 200);
    const okJson = await okRes.json();
    assert.match(okJson.avatarUrl, /^\/api\/v1\/uploads\/avatars\/[0-9a-f-]+\.png$/);

    const imgRes = await fetch(`${origin}${okJson.avatarUrl}`);
    assert.equal(imgRes.status, 200);
  });
});
