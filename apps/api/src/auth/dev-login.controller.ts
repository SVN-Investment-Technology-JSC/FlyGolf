import { Controller, Get, NotFoundException, Res } from '@nestjs/common';
import { Public } from './auth.guard';

// Login test page for dev machines and CI: GET /api/dev/login. Same origin as the API, so (web) session cookies work.
// Fully disabled when NODE_ENV=production (staging and pilot): returns 404.
const PAGE = `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>FlyGolf: thử đăng nhập (dev)</title>
<style>
  :root { --g: #0F7B4F; }
  * { box-sizing: border-box; }
  body { font-family: system-ui, sans-serif; margin: 0; background: #f4f6f5; color: #1a1a1a; }
  main { max-width: 520px; margin: 0 auto; padding: 16px; }
  h1 { font-size: 20px; margin: 8px 0 4px; }
  .note { font-size: 13px; color: #555; margin: 0 0 12px; }
  .card { background: #fff; border-radius: 16px; padding: 16px; margin-bottom: 12px; box-shadow: 0 1px 3px rgba(0,0,0,.08); }
  label { display: block; font-size: 14px; margin: 8px 0 4px; }
  input, select { width: 100%; height: 44px; padding: 0 12px; border: 1px solid #c8d0cc; border-radius: 10px; font-size: 16px; }
  .row { display: flex; gap: 8px; }
  .row > * { flex: 1; }
  button { height: 48px; border: 0; border-radius: 12px; background: var(--g); color: #fff; font-size: 16px; font-weight: 600; cursor: pointer; margin-top: 12px; width: 100%; }
  button.sec { background: #e6efea; color: var(--g); }
  button:disabled { opacity: .5; cursor: wait; }
  pre { background: #0f1a14; color: #d7f5e6; border-radius: 12px; padding: 12px; font-size: 12px; white-space: pre-wrap; word-break: break-all; margin: 0; max-height: 280px; overflow: auto; }
  .ok { color: var(--g); } .err { color: #b3261e; }
  [hidden] { display: none; }
</style>
</head>
<body>
<main>
  <h1>Thử đăng nhập FlyGolf</h1>
  <p class="note">Chỉ dành cho máy dev. Mã OTP cố định <b>123456</b> khi chạy bằng Docker local. Tài khoản mẫu: <b>0900000001</b> đến <b>0900000006</b> (nạp bằng seed-dev).</p>

  <section class="card">
    <label for="client">Kênh đăng nhập</label>
    <select id="client">
      <option value="web">web (cookie phiên)</option>
      <option value="mobile">mobile (Bearer token)</option>
    </select>
    <label for="phone">Số điện thoại</label>
    <input id="phone" type="tel" inputmode="tel" autocomplete="tel" value="0900000001">
    <div id="step1">
      <button id="btnReq">Gửi mã OTP</button>
    </div>
    <div id="step2" hidden>
      <label for="code">Mã OTP (6 số)</label>
      <input id="code" inputmode="numeric" maxlength="6" value="123456">
      <div id="newUser" hidden>
        <label for="name">Tên hiển thị (tài khoản mới)</label>
        <input id="name" value="Người dùng thử">
        <label><input id="terms" type="checkbox" style="width:auto;height:auto" checked> Đồng ý điều khoản (phiên bản 1)</label>
      </div>
      <button id="btnVerify">Đăng nhập</button>
    </div>
  </section>

  <section class="card" id="session" hidden>
    <div id="who"></div>
    <div class="row">
      <button class="sec" id="btnMe">Gọi /me</button>
      <button class="sec" id="btnRefresh">Làm mới phiên</button>
      <button class="sec" id="btnLogout">Đăng xuất</button>
    </div>
  </section>

  <section class="card">
    <div id="status" class="note">Chưa có yêu cầu nào.</div>
    <pre id="out">{}</pre>
  </section>
</main>
<script>
const $ = (id) => document.getElementById(id);
const BASE = '/api/v1';
let tokens = null; // mobile channel only

const cookie = (name) => document.cookie.split('; ').find((c) => c.startsWith(name + '='))?.split('=')[1];

async function call(method, path, body, extra = {}) {
  const headers = { 'content-type': 'application/json', ...extra };
  const res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin' });
  const text = await res.text();
  let json; try { json = text ? JSON.parse(text) : null; } catch { json = text; }
  $('status').innerHTML = method + ' ' + path + ' → <b class="' + (res.ok ? 'ok' : 'err') + '">' + res.status + '</b>';
  $('out').textContent = JSON.stringify(json, null, 2) ?? '';
  return { res, json };
}

const authHeader = () => ($('client').value === 'mobile' && tokens ? { authorization: 'Bearer ' + tokens.accessToken } : {});
const csrf = () => ($('client').value === 'web' ? { 'x-csrf-token': cookie('fg_csrf') ?? '' } : {});

function showSession(user) {
  $('session').hidden = !user;
  if (user) $('who').innerHTML = 'Đã đăng nhập: <b>' + user.displayName + '</b> · vai trò: ' + user.roles.join(', ');
}

$('btnReq').onclick = async () => {
  $('btnReq').disabled = true;
  const { res } = await call('POST', '/auth/otp/request', { phone: $('phone').value });
  $('btnReq').disabled = false;
  if (res.ok) $('step2').hidden = false;
};

$('btnVerify').onclick = async () => {
  const payload = { phone: $('phone').value, code: $('code').value, client: $('client').value };
  if (!$('newUser').hidden) { payload.displayName = $('name').value; payload.termsVersion = $('terms').checked ? '1' : undefined; }
  const { res, json } = await call('POST', '/auth/otp/verify', payload);
  if (res.ok) {
    tokens = json.tokens ?? null;
    showSession(json.user);
  } else if (json?.details?.fields?.some((f) => f.field === 'displayName' || f.field === 'termsVersion')) {
    $('newUser').hidden = false; // new account: name and terms required
  }
};

$('btnMe').onclick = async () => {
  const { res, json } = await call('GET', '/me', undefined, authHeader());
  if (res.ok) showSession(json);
};

$('btnRefresh').onclick = async () => {
  const mobile = $('client').value === 'mobile';
  const { res, json } = await call('POST', '/auth/refresh', mobile ? { refreshToken: tokens?.refreshToken } : undefined, csrf());
  if (res.ok && mobile) tokens = json.tokens ?? json;
};

$('btnLogout').onclick = async () => {
  const { res } = await call('POST', '/auth/logout', undefined, { ...authHeader(), ...csrf() });
  if (res.ok) { tokens = null; showSession(null); }
};
</script>
</body>
</html>`;

@Controller('dev')
export class DevLoginController {
  @Public()
  @Get('login')
  page(@Res() res: { type(t: string): { send(b: string): void } }) {
    if (process.env.NODE_ENV === 'production') throw new NotFoundException();
    res.type('html').send(PAGE);
  }
}
