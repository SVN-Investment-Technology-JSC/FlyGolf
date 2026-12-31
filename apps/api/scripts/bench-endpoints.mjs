import { randomBytes } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import pg from 'pg';
import { runMigrations } from './migrate.mjs';

const base = process.env.DATABASE_URL;
if (!base) {
  console.error('Missing DATABASE_URL');
  process.exit(1);
}

const dbName = `flygolf_bench_${randomBytes(4).toString('hex')}`;
const url = new URL(base);
url.pathname = `/${dbName}`;
const ITERATIONS = Number(process.env.BENCH_ITERATIONS ?? 30);

function percentile(sorted, p) {
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, idx)];
}

async function main() {
  const admin = new pg.Client({ connectionString: base });
  await admin.connect();
  await admin.query(`CREATE DATABASE ${dbName}`);
  await runMigrations(url.toString(), () => {});
  const db = new pg.Client({ connectionString: url.toString() });
  await db.connect();

  let app;
  try {
    process.env.DATABASE_URL = url.toString();
    process.env.AUTH_DEV_FIXED_OTP = '123456';
    process.env.AUTH_COOKIE_SECURE = 'false';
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
    const origin = await app.getUrl();

    // Seed realistic dataset: 5 areas, 25 courses, 10 users, 40 flights, 40 notifications
    const areaIds = [];
    for (let i = 1; i <= 5; i++) {
      const r = await db.query(
        `INSERT INTO areas (name, city, sort_order) VALUES ($1, 'TP.HCM', $2) RETURNING id`,
        [`Khu vực ${i}`, i],
      );
      areaIds.push(r.rows[0].id);
    }
    const courseIds = [];
    for (let i = 1; i <= 25; i++) {
      const r = await db.query(
        `INSERT INTO courses (name, address, area_id, holes, latitude, longitude, status, operating_status, source)
         VALUES ($1, $2, $3, 18, 10.8, 106.6, 'published', 'active', 'admin') RETURNING id`,
        [`Sân Golf ${i}`, `Địa chỉ ${i}`, areaIds[i % areaIds.length]],
      );
      courseIds.push(r.rows[0].id);
    }
    const host = (
      await db.query(
        `INSERT INTO users (phone, display_name, roles) VALUES ('+84999000001', 'Bench User', ARRAY['golfer']) RETURNING id`,
      )
    ).rows[0].id;

    const flightIds = [];
    for (let i = 1; i <= 40; i++) {
      const tee = new Date(Date.now() + (i + 24) * 60 * 60 * 1000).toISOString();
      const dl = new Date(Date.now() + (i + 12) * 60 * 60 * 1000).toISOString();
      const r = await db.query(
        `INSERT INTO flights (host_id, course_id, tee_time, audience, capacity, min_players, purpose, recruit_deadline, status)
         VALUES ($1, $2, $3, 'single_join', 4, 2, 'social', $4, 'recruiting') RETURNING id`,
        [host, courseIds[i % courseIds.length], tee, dl],
      );
      flightIds.push(r.rows[0].id);
      await db.query(
        `INSERT INTO flight_members (flight_id, user_id, status, is_host, confirmed_schedule_version, decided_at, decided_by)
         VALUES ($1, $2, 'accepted', true, 1, now(), $2)`,
        [r.rows[0].id, host],
      );
      await db.query(
        `INSERT INTO notifications (user_id, type, channel, payload)
         VALUES ($1, 'member_requested', 'in_app', $2::jsonb)`,
        [host, JSON.stringify({ flightId: r.rows[0].id })],
      );
    }

    await fetch(`${origin}/api/v1/auth/otp/request`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ phone: '+84999000001' }),
    });
    const loginRes = await fetch(`${origin}/api/v1/auth/otp/verify`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ phone: '+84999000001', code: '123456', client: 'mobile' }),
    });
    const { tokens } = await loginRes.json();
    const authHeader = { authorization: `Bearer ${tokens.accessToken}` };

    const targets = [
      ['GET /v1/courses', '/api/v1/courses?page=1&pageSize=20'],
      ['GET /v1/courses/:id', `/api/v1/courses/${courseIds[0]}`],
      ['GET /v1/flights', '/api/v1/flights?page=1&pageSize=20'],
      ['GET /v1/flights/:id', `/api/v1/flights/${flightIds[0]}`],
      ['GET /v1/me/trips?tab=upcoming', '/api/v1/me/trips?tab=upcoming&page=1&pageSize=20'],
      ['GET /v1/notifications', '/api/v1/notifications?page=1&pageSize=20'],
    ];

    console.log(`Benchmark (${ITERATIONS} requests each, 25 courses / 40 flights / 40 notifications):`);
    for (const [label, path] of targets) {
      // Warmup
      await fetch(`${origin}${path}`, { headers: authHeader });
      const samples = [];
      for (let i = 0; i < ITERATIONS; i++) {
        const t0 = performance.now();
        const res = await fetch(`${origin}${path}`, { headers: authHeader });
        await res.text();
        if (res.status !== 200) throw new Error(`${label} returned ${res.status}`);
        samples.push(performance.now() - t0);
      }
      samples.sort((a, b) => a - b);
      const p50 = percentile(samples, 50).toFixed(2);
      const p95 = percentile(samples, 95).toFixed(2);
      const max = samples[samples.length - 1].toFixed(2);
      console.log(`  ${label.padEnd(32)} p50=${p50}ms  p95=${p95}ms  max=${max}ms`);
    }
  } finally {
    await app?.close();
    await db?.end();
    await admin.query(`DROP DATABASE IF EXISTS ${dbName} WITH (FORCE)`);
    await admin.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
