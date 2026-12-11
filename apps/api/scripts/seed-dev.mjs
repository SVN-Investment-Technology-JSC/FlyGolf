// Sample data for dev machines and test staging: accounts for each role and one course with a permitted partner.
// Safe to re-run (no duplicates). Do not run in production.
// Usage: DATABASE_URL=postgresql://... node scripts/seed-dev.mjs   (fixed OTP login: AUTH_DEV_FIXED_OTP=123456)
import { fileURLToPath } from 'node:url';
import pg from 'pg';

export const DEV_USERS = [
  { phone: '+84900000001', name: 'Golfer Mẫu', roles: ['golfer'] },
  { phone: '+84900000002', name: 'Đối tác Mẫu', roles: ['partner'] },
  { phone: '+84900000003', name: 'Đối tác Chưa Có Sân', roles: ['partner'] },
  { phone: '+84900000004', name: 'Quản trị Mẫu', roles: ['admin_manager'] },
  { phone: '+84900000005', name: 'Vận hành Mẫu', roles: ['admin_operator'] },
  { phone: '+84900000006', name: 'Golfer Kiêm Đối tác', roles: ['golfer', 'partner'] },
];

export async function seedDev(connectionString, log = console.log) {
  if (process.env.NODE_ENV === 'production') throw new Error('Không chạy dữ liệu mẫu ở production.');
  const c = new pg.Client({ connectionString });
  await c.connect();
  try {
    await c.query('BEGIN');
    const ids = {};
    for (const u of DEV_USERS) {
      const r = await c.query(
        `INSERT INTO users (phone, display_name, roles, is_test) VALUES ($1, $2, $3, true)
         ON CONFLICT (phone) DO UPDATE SET display_name = EXCLUDED.display_name, roles = EXCLUDED.roles
         RETURNING id`, [u.phone, u.name, u.roles]);
      ids[u.phone] = r.rows[0].id;
    }
    const area = (await c.query(
      `INSERT INTO areas (name, city) VALUES ('Quận 9', 'TP. Hồ Chí Minh')
       ON CONFLICT (lower(name), lower(city)) DO UPDATE SET name = EXCLUDED.name RETURNING id`)).rows[0].id;
    const course = (await c.query(
      `INSERT INTO courses (name, address, area_id, latitude, longitude, holes, status, source)
       VALUES ('Sân Mẫu FlyGolf', '1 Đường Mẫu, Quận 9, TP. Hồ Chí Minh', $1, 10.8412, 106.8098, 18, 'published', 'directory')
       ON CONFLICT (lower(name), lower(address)) DO UPDATE SET name = EXCLUDED.name RETURNING id`, [area])).rows[0].id;
    for (const phone of ['+84900000002', '+84900000006']) {
      await c.query(
        `INSERT INTO course_permissions (course_id, user_id, role, granted_by)
         SELECT $1, $2, 'owner', $3
          WHERE NOT EXISTS (SELECT 1 FROM course_permissions WHERE course_id = $1 AND user_id = $2 AND revoked_at IS NULL)`,
        [course, ids[phone], ids['+84900000004']]);
    }
    await c.query('COMMIT');
    log(`Đã nạp ${DEV_USERS.length} tài khoản mẫu và sân "Sân Mẫu FlyGolf".`);
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    await c.end();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.env.DATABASE_URL) {
    console.error('Thiếu DATABASE_URL');
    process.exit(1);
  }
  seedDev(process.env.DATABASE_URL).catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
