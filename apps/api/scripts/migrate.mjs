// Run migrations/*.sql files in name order, one transaction per file.
// Usage: DATABASE_URL=postgresql://... node scripts/migrate.mjs
// Also exports runMigrations() for reuse in tests.
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import pg from 'pg';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'migrations');
const LOCK_KEY = 5471001; // advisory lock: two concurrent migrate processes run one after the other

export async function runMigrations(connectionString, log = console.log) {
  const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    await client.query('SELECT pg_advisory_lock($1)', [LOCK_KEY]);
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`);
    const { rows } = await client.query('SELECT name FROM schema_migrations');
    const done = new Set(rows.map((r) => r.name));
    let applied = 0;
    for (const f of files) {
      if (done.has(f)) continue;
      const sql = await readFile(path.join(dir, f), 'utf8');
      try {
        await client.query('BEGIN');
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [f]);
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        throw new Error(`Migration ${f} lỗi: ${err.message}`);
      }
      log(`đã áp dụng ${f}`);
      applied++;
    }
    log(applied ? `Xong: ${applied} migration` : 'Không có migration mới');
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [LOCK_KEY]).catch(() => {});
    await client.end();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.env.DATABASE_URL) {
    console.error('Thiếu DATABASE_URL');
    process.exit(1);
  }
  runMigrations(process.env.DATABASE_URL).catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
