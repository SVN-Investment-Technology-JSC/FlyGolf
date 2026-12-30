// Seeds Flights for integration_test/t18_flow_test.dart on the local API (docker DB flygolf-db-1)
// and prints the dart-defines to pass. Local seed accounts and the fixed dev OTP only:
//   node integration_test/t18_seed.mjs
// Restart the API if sign-in answers 429 (its OTP limits live in memory).
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';

const API = 'http://localhost:3333/api/v1';
const sql = (q) => execFileSync('docker', ['exec', 'flygolf-db-1', 'psql', '-U', 'flygolf', '-d', 'flygolf', '-At', '-c', q], { encoding: 'utf8' }).trim();
async function call(token, method, path, body, headers = {}) {
  const r = await fetch(API + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const t = await r.text();
  return { status: r.status, json: t ? JSON.parse(t) : null };
}
async function login(phone) {
  sql(`DELETE FROM otp_challenges WHERE phone LIKE '%${phone.slice(1)}'`);
  await call(null, 'POST', '/auth/otp/request', { phone });
  const r = await call(null, 'POST', '/auth/otp/verify', { phone, code: '123456', client: 'mobile' });
  const token = r.json.tokens.accessToken;
  return { token, id: (await call(token, 'GET', '/me')).json.id };
}
const host = await login('0900000001');
const golfer = await login('0911000001');
const golfer2 = await login('0911000005');
// Fresh state: old t18 data, blocks between the accounts, Host's unread notifications.
sql(`DELETE FROM idempotency_keys WHERE flight_id IN (SELECT id FROM flights WHERE description LIKE 't18-%')`);
sql(`DELETE FROM notifications WHERE payload->>'flightId' IN (SELECT id::text FROM flights WHERE description LIKE 't18-%')`);
sql(`DELETE FROM flight_members WHERE flight_id IN (SELECT id FROM flights WHERE description LIKE 't18-%')`);
sql(`DELETE FROM course_requests WHERE flight_id IN (SELECT id FROM flights WHERE description LIKE 't18-%')`);
sql(`DELETE FROM flights WHERE description LIKE 't18-%'`);
sql(`DELETE FROM blocks WHERE blocker_id IN ('${host.id}','${golfer.id}','${golfer2.id}') AND blocked_id IN ('${host.id}','${golfer.id}','${golfer2.id}')`);
sql(`DELETE FROM reports WHERE reporter_id = '${host.id}' AND reason ~ ': t18 [0-9]+$'`);
sql(`UPDATE notifications SET read_at = now() WHERE user_id = '${host.id}' AND read_at IS NULL`);

const courses = (await call(host.token, 'GET', '/courses?pageSize=50')).json.items;
const course = courses.find((c) => c.operatingStatus !== 'closed');
async function flight(tag, days) {
  const tee = new Date(Date.now() + days * 86400e3); tee.setUTCMinutes(0, 0, 0);
  const r = await call(host.token, 'POST', '/flights', { courseId: course.id, teeTime: tee.toISOString(), audience: 'single_join', capacity: 4, minPlayers: 2, companionsCount: 0, recruitDeadline: new Date(tee - 12 * 3600e3).toISOString(), purpose: 'social', description: `t18-${tag}` }, { 'idempotency-key': randomUUID() });
  if (r.status !== 201) throw new Error(JSON.stringify(r.json));
  return r.json.id;
}
async function accept(id, u) {
  await call(u.token, 'POST', `/flights/${id}/join-requests`, {}, { 'idempotency-key': randomUUID() });
  const d = await call(host.token, 'GET', `/flights/${id}`);
  const m = d.json.members.find((x) => x.status === 'requested');
  await call(host.token, 'POST', `/flights/${id}/members/${m.id}/accept`);
}
const upcoming = await flight('upcoming', 3);
await accept(upcoming, golfer);
const past = await flight('past', 3);
await accept(past, golfer);
sql(`UPDATE flights SET recruit_deadline = now() - interval '5 hours', tee_time = now() - interval '3 hours' WHERE id = '${past}'`);
const golferName = (await call(golfer.token, 'GET', '/me')).json.displayName;
// The app signs the Host in by OTP next: clear the Host's challenges so the resend wait does not block it.
for (const p of ['900000001', '911000001', '911000005', '900000004']) sql(`DELETE FROM otp_challenges WHERE phone LIKE '%${p}'`);
console.log([
  `--dart-define=UPCOMING_FLIGHT=${upcoming}`,
  `--dart-define=PAST_FLIGHT=${past}`,
  `--dart-define=GOLFER_ID=${golfer.id}`,
  `--dart-define=GOLFER_NAME=${golferName}`,
].join(' '));
