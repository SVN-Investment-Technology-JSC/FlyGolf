// Load sample data into the business tables (except users — uses the 6 existing users from seed-dev.mjs).
// Usage: DATABASE_URL=postgresql://flygolf:flygolf_local@localhost:55432/flygolf node apps/api/scripts/seed-sample.mjs
import pg from 'pg';

const DATABASE_URL = process.env.DATABASE_URL ?? 'postgresql://flygolf:flygolf_local@localhost:55432/flygolf';

async function main() {
  if (process.env.NODE_ENV === 'production') throw new Error('Không chạy dữ liệu mẫu ở production.');
  const c = new pg.Client({ connectionString: DATABASE_URL });
  await c.connect();

  try {
    await c.query('BEGIN');

    // Fetch the 6 existing sample users (from seed-dev.mjs)
    const usersRes = await c.query(`SELECT id, phone FROM users ORDER BY phone ASC`);
    if (usersRes.rows.length < 6) {
      throw new Error('Cần chạy `pnpm dev:seed` trước để có 6 tài khoản mẫu.');
    }
    const u = Object.fromEntries(usersRes.rows.map((r) => [r.phone, r.id]));
    const u1 = u['+84900000001'] ?? usersRes.rows[0].id;
    const u2 = u['+84900000002'] ?? usersRes.rows[1].id;
    const u3 = u['+84900000003'] ?? usersRes.rows[2].id;
    const u4 = u['+84900000004'] ?? usersRes.rows[3].id;
    const u5 = u['+84900000005'] ?? usersRes.rows[4].id;
    const u6 = u['+84900000006'] ?? usersRes.rows[5].id;

    // 1. Areas (6 areas)
    const areaDefs = [
      { name: 'Quận 9', city: 'TP. Hồ Chí Minh', order: 1 },
      { name: 'Gò Vấp', city: 'TP. Hồ Chí Minh', order: 2 },
      { name: 'Long Biên', city: 'Hà Nội', order: 3 },
      { name: 'Cầu Giấy', city: 'Hà Nội', order: 4 },
      { name: 'Hòa Vang', city: 'Đà Nẵng', order: 5 },
      { name: 'Bắc Đảo', city: 'Phú Quốc', order: 6 },
    ];
    const areaIds = {};
    for (const a of areaDefs) {
      const r = await c.query(
        `INSERT INTO areas (name, city, sort_order) VALUES ($1, $2, $3)
         ON CONFLICT (lower(name), lower(city)) DO UPDATE SET sort_order = EXCLUDED.sort_order
         RETURNING id`,
        [a.name, a.city, a.order],
      );
      areaIds[a.name] = r.rows[0].id;
    }

    // 2. Courses (6 courses)
    const courseDefs = [
      {
        name: 'Sân Mẫu FlyGolf',
        address: '1 Đường Mẫu, Quận 9, TP. Hồ Chí Minh',
        area: 'Quận 9',
        lat: 10.8412,
        lng: 106.8098,
        holes: 18,
        phone: '02838990001',
        status: 'published',
        op: 'active',
        src: 'directory',
      },
      {
        name: 'Sân Golf Tân Sơn Nhất',
        address: '6 Tân Sơn, Phường 12, Gò Vấp',
        area: 'Gò Vấp',
        lat: 10.8231,
        lng: 106.6522,
        holes: 36,
        phone: '02839876666',
        status: 'published',
        op: 'active',
        src: 'partner',
      },
      {
        name: 'Sân Golf Long Biên',
        address: 'Khu Trung Đoàn 918, Phúc Đồng, Long Biên',
        area: 'Long Biên',
        lat: 21.0365,
        lng: 105.9012,
        holes: 27,
        phone: '02433232999',
        status: 'published',
        op: 'limited',
        src: 'partner',
      },
      {
        name: 'Sân Tập Golf Cầu Giấy',
        address: '68 Dương Đình Nghệ, Cầu Giấy',
        area: 'Cầu Giấy',
        lat: 21.0211,
        lng: 105.7885,
        holes: 9,
        phone: '02437778888',
        status: 'published',
        op: 'active',
        src: 'admin',
      },
      {
        name: 'Sân Golf Bà Nà Hills',
        address: 'An Sơn, Hòa Ninh, Hòa Vang',
        area: 'Hòa Vang',
        lat: 15.9977,
        lng: 108.0554,
        holes: 18,
        phone: '02363924888',
        status: 'published',
        op: 'closed',
        src: 'admin',
      },
      {
        name: 'Sân Golf Vinpearl Phú Quốc',
        address: 'Bãi Dài, Gành Dầu, Phú Quốc',
        area: 'Bắc Đảo',
        lat: 10.3365,
        lng: 103.8576,
        holes: 18,
        phone: '02973550550',
        status: 'draft',
        op: 'active',
        src: 'directory',
      },
    ];
    const courseIds = {};
    for (const cs of courseDefs) {
      const r = await c.query(
        `INSERT INTO courses (name, address, area_id, latitude, longitude, holes, contact_phone, status, operating_status, status_source, source)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $10)
         ON CONFLICT (lower(name), lower(address)) DO UPDATE
           SET area_id = EXCLUDED.area_id, holes = EXCLUDED.holes, contact_phone = EXCLUDED.contact_phone,
               operating_status = EXCLUDED.operating_status, status = EXCLUDED.status
         RETURNING id`,
        [cs.name, cs.address, areaIds[cs.area], cs.lat, cs.lng, cs.holes, cs.phone, cs.status, cs.op, cs.src],
      );
      courseIds[cs.name] = r.rows[0].id;
    }

    const c1 = courseIds['Sân Mẫu FlyGolf'];
    const c2 = courseIds['Sân Golf Tân Sơn Nhất'];
    const c3 = courseIds['Sân Golf Long Biên'];
    const c4 = courseIds['Sân Tập Golf Cầu Giấy'];
    const c5 = courseIds['Sân Golf Bà Nà Hills'];
    const c6 = courseIds['Sân Golf Vinpearl Phú Quốc'];

    // 3. Course Photos (6 photos)
    const photoCnt = Number((await c.query(`SELECT count(*) FROM course_photos`)).rows[0].count);
    if (photoCnt < 6) {
      await c.query(
        `INSERT INTO course_photos (course_id, url, sort_order) VALUES
         ($1, 'https://picsum.photos/seed/flygolf1/800/450', 1),
         ($2, 'https://picsum.photos/seed/tsn1/800/450', 1),
         ($2, 'https://picsum.photos/seed/tsn2/800/450', 2),
         ($3, 'https://picsum.photos/seed/lb1/800/450', 1),
         ($4, 'https://picsum.photos/seed/cg1/800/450', 1),
         ($5, 'https://picsum.photos/seed/bnh1/800/450', 1)`,
        [c1, c2, c3, c4, c5],
      );
    }

    // 4. Course Time Windows (6 time windows)
    const winCnt = Number((await c.query(`SELECT count(*) FROM course_time_windows`)).rows[0].count);
    if (winCnt < 6) {
      await c.query(
        `INSERT INTO course_time_windows (course_id, kind, weekdays, opens_at, closes_at) VALUES
         ($1, 'opening', ARRAY[1,2,3,4,5,6,7]::smallint[], '05:30', '18:30'),
         ($1, 'intake', ARRAY[1,2,3,4,5]::smallint[], '08:00', '17:00'),
         ($2, 'opening', ARRAY[1,2,3,4,5,6,7]::smallint[], '05:00', '21:00'),
         ($2, 'intake', ARRAY[1,2,3,4,5,6]::smallint[], '07:30', '18:00'),
         ($3, 'opening', ARRAY[1,2,3,4,5,6,7]::smallint[], '05:30', '19:00'),
         ($4, 'opening', ARRAY[1,2,3,4,5,6,7]::smallint[], '06:00', '21:30')`,
        [c1, c2, c3, c4],
      );
    }

    // 5. Course Notices (5 maintenance notices)
    const noticeCnt = Number((await c.query(`SELECT count(*) FROM course_notices`)).rows[0].count);
    if (noticeCnt < 5) {
      await c.query(
        `INSERT INTO course_notices (course_id, title, message, starts_at, ends_at) VALUES
         ($1, 'Bảo trì green hố 7', 'Đang xới cát bảo dưỡng green hố 7 trong ngày.', now() - interval '2 hours', now() + interval '1 day'),
         ($2, 'Giải đấu cuối tuần', 'Sân A-B phục vụ giải doanh nghiệp sáng thứ Bảy.', now() + interval '2 days', now() + interval '3 days'),
         ($3, 'Bảo dưỡng 9 hố C', 'Đóng 9 hố C để thay cỏ, 18 hố A-B hoạt động bình thường.', now() - interval '1 day', now() + interval '4 days'),
         ($4, 'Nâng cấp đèn chiếu sáng', 'Tắt đèn khu tập tầng 2 từ 19h.', now() + interval '1 day', now() + interval '2 days'),
         ($5, 'Tạm đóng do mưa bão', 'Tạm ngưng đón khách kiểm tra an toàn đường xe điện.', now() - interval '3 hours', NULL)`,
        [c1, c2, c3, c4, c5],
      );
    }

    // 6. Audience Configs (6 more per-course rows)
    const acDefs = [
      [c1, 'single_join', 2, 4, 'Handicap <= 36', 2200000, 'Hủy trước 12 giờ', 'partner'],
      [c1, 'full_group', 3, 4, 'Nhóm đủ 3-4 người', 2000000, 'Hủy trước 24 giờ', 'partner'],
      [c2, 'single_join', 2, 4, 'Mọi trình độ', 2800000, 'Hủy trước 24 giờ', 'partner'],
      [c2, 'full_group', 4, 4, 'Nhóm 4 người cố định', 2650000, 'Hủy trước 24 giờ', 'partner'],
      [c3, 'single_join', 2, 4, 'Có chứng chỉ chơi sân', 2400000, 'Hủy trước 12 giờ', 'admin'],
      [c5, 'single_join', 2, 4, 'Ưu tiên khách có handicap', 3200000, 'Hủy trước 48 giờ', 'admin'],
    ];
    for (const [cid, aud, minP, maxP, elig, price, cancel, src] of acDefs) {
      await c.query(
        `INSERT INTO audience_configs (course_id, audience, min_players, max_players, eligibility_text, reference_price_per_person_vnd, cancellation_policy_text, source)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (course_id, audience) WHERE course_id IS NOT NULL DO NOTHING`,
        [cid, aud, minP, maxP, elig, price, cancel, src],
      );
    }

    // 7. Golfer Profiles (6 profiles for the 6 existing users)
    const gpDefs = [
      [u1, 'TP. Hồ Chí Minh', 18.5, 'intermediate', 'vi', 'VN'],
      [u2, 'TP. Hồ Chí Minh', 12.0, 'advanced', 'vi', 'VN'],
      [u3, 'Hà Nội', 24.0, 'beginner', 'vi', 'VN'],
      [u4, 'Hà Nội', 15.2, 'intermediate', 'vi', 'VN'],
      [u5, 'Đà Nẵng', 28.0, 'beginner', 'vi', 'VN'],
      [u6, 'TP. Hồ Chí Minh', 9.4, 'advanced', 'vi', 'VN'],
    ];
    for (const [uid, region, hcp, skill, lang, nat] of gpDefs) {
      await c.query(
        `INSERT INTO golfer_profiles (user_id, region, handicap, skill_group, language, nationality)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (user_id) DO NOTHING`,
        [uid, region, hcp, skill, lang, nat],
      );
    }

    // 8. Consents (6 consents)
    const consentCnt = Number((await c.query(`SELECT count(*) FROM consents`)).rows[0].count);
    if (consentCnt < 6) {
      await c.query(
        `INSERT INTO consents (user_id, type, version) VALUES
         ($1, 'terms_privacy', '1'),
         ($1, 'phone_share', '1'),
         ($2, 'terms_privacy', '1'),
         ($3, 'terms_privacy', '1'),
         ($4, 'terms_privacy', '1'),
         ($4, 'phone_share', '1')`,
        [u1, u2, u3, u6],
      );
    }

    // 9. Partner Claims (5 partner verification requests)
    const claimCnt = Number((await c.query(`SELECT count(*) FROM partner_claims`)).rows[0].count);
    if (claimCnt < 5) {
      await c.query(
        `INSERT INTO partner_claims (applicant_id, course_id, position_at_course, message, status, verification_note, reject_reason, decided_by, decided_at) VALUES
         ($1, $4, 'Quản lý đặt giờ', 'Xin quyền xác nhận tee time cho sân Tân Sơn Nhất', 'verified', 'Đã gọi số lễ tân xác nhận', NULL, $3, now() - interval '2 days'),
         ($2, $5, 'Nhân viên kinh doanh', 'Phụ trách nhận lịch nhóm lẻ', 'pending', NULL, NULL, NULL, NULL),
         ($2, $6, 'Điều hành sân', 'Xin quyền quản lý lịch sân Cầu Giấy', 'rejected', NULL, 'Số điện thoại sân chưa xác nhận nhân sự này', $3, now() - interval '1 day'),
         ($1, $7, 'Phó quản lý', 'Quản lý thông báo bảo trì', 'pending', NULL, NULL, NULL, NULL),
         ($2, $8, 'Trưởng bộ phận booking', 'Xin quyền đối tác khu vực Đà Nẵng', 'pending', NULL, NULL, NULL, NULL)`,
        [u2, u3, u4, c2, c3, c4, c5, c6],
      );
    }

    // 10. Course Permissions (5 per-course permissions)
    const permDefs = [
      [c1, u2, 'owner'],
      [c1, u6, 'owner'],
      [c2, u2, 'owner'],
      [c3, u6, 'staff'],
      [c4, u2, 'staff'],
    ];
    for (const [cid, uid, role] of permDefs) {
      await c.query(
        `INSERT INTO course_permissions (course_id, user_id, role, granted_by)
         SELECT $1, $2, $3, $4
          WHERE NOT EXISTS (SELECT 1 FROM course_permissions WHERE course_id = $1 AND user_id = $2 AND revoked_at IS NULL)`,
        [cid, uid, role, u4],
      );
    }

    // 11. Flights (6 Flights covering every status)
    let flightIds = (await c.query(`SELECT id FROM flights ORDER BY created_at ASC LIMIT 6`)).rows.map((r) => r.id);
    if (flightIds.length < 6) {
      const fRes = await c.query(
        `INSERT INTO flights (host_id, course_id, tee_time, audience, capacity, min_players, companions_count, purpose, description, recruit_deadline, status, cancel_reason, cancelled_by, cancelled_at, attendance_recorded_by, attendance_recorded_at) VALUES
         ($1, $3, now() + interval '3 days', 'single_join', 4, 2, 0, 'social', 'Tìm thêm 2-3 bạn chơi sáng cuối tuần', now() + interval '2 days', 'recruiting', NULL, NULL, NULL, NULL, NULL),
         ($2, $4, now() + interval '4 days', 'single_join', 4, 2, 1, 'practice', 'Luyện tập 18 hố sáng sớm', now() + interval '3 days', 'ready', NULL, NULL, NULL, NULL, NULL),
         ($1, $3, now() + interval '5 days', 'full_group', 4, 3, 0, 'competitive', 'Nhóm 4 người giao hữu', now() + interval '4 days', 'confirmed', NULL, NULL, NULL, NULL, NULL),
         ($2, $5, now() - interval '2 days', 'single_join', 4, 2, 0, 'social', 'Flight đã chơi xong', now() - interval '3 days', 'completed', NULL, NULL, NULL, $2, now() - interval '1 day'),
         ($1, $4, now() + interval '6 days', 'single_join', 4, 2, 0, 'social', 'Hủy do thay đổi lịch công tác', now() + interval '5 days', 'cancelled', 'Bận việc đột xuất', $1, now(), NULL, NULL),
         ($2, $3, now() + interval '7 days', 'single_join', 4, 2, 0, 'practice', 'Bản nháp chưa đăng tuyển', now() + interval '6 days', 'draft', NULL, NULL, NULL, NULL, NULL)
         RETURNING id`,
        [u1, u6, c1, c2, c3],
      );
      flightIds = fRes.rows.map((r) => r.id);
    }
    const [f1, f2, f3, f4, f5, f6] = flightIds;

    // 12. Flight Members (8 members)
    const fmCnt = Number((await c.query(`SELECT count(*) FROM flight_members`)).rows[0].count);
    if (fmCnt < 6) {
      await c.query(
        `INSERT INTO flight_members (flight_id, user_id, status, is_host, message, decided_at, decided_by, attendance_by, attendance_at) VALUES
         ($1, $5, 'accepted', true, NULL, now(), $5, NULL, NULL),
         ($1, $6, 'requested', false, 'Cho mình ghép cùng nhé, hcp 24', NULL, NULL, NULL, NULL),
         ($2, $7, 'accepted', true, NULL, now(), $7, NULL, NULL),
         ($2, $5, 'accepted', false, 'Mình tham gia luyện tập', now(), $7, NULL, NULL),
         ($3, $5, 'accepted', true, NULL, now(), $5, NULL, NULL),
         ($3, $6, 'accepted', false, NULL, now(), $5, NULL, NULL),
         ($4, $7, 'attended', true, NULL, now() - interval '3 days', $7, $7, now() - interval '1 day'),
         ($4, $5, 'no_show', false, NULL, now() - interval '3 days', $7, $7, now() - interval '1 day')`,
        [f1, f2, f3, f4, u1, u3, u6],
      );
    }

    // 13. Course Requests (5 course requests)
    const crCnt = Number((await c.query(`SELECT count(*) FROM course_requests`)).rows[0].count);
    if (crCnt < 5) {
      await c.query(
        `INSERT INTO course_requests (flight_id, course_id, schedule_version, requested_tee_time, player_count, proposed_tee_time, note, partner_note, reject_reason, status, confirmed_via, host_phone_consent_at, responded_by, responded_at, revoked_by, revoked_at, revoke_reason, reply_due_at) VALUES
         ($1, $6, 1, now() + interval '3 days', 2, NULL, 'Nhờ sân giữ giúp 1 flight sáng', NULL, NULL, 'pending', NULL, now(), NULL, NULL, NULL, NULL, NULL, now() + interval '24 hours'),
         ($2, $7, 1, now() + interval '4 days', 3, now() + interval '4 days 1 hour', 'Đặt tee 06:30', '06:30 hết chỗ, chuyển sang 07:30 được không?', NULL, 'change_requested', NULL, now(), $9, now(), NULL, NULL, NULL, now() + interval '24 hours'),
         ($3, $6, 1, now() + interval '5 days', 4, NULL, 'Nhóm 4 người', 'Đã giữ tee 07:00 cho nhóm', NULL, 'confirmed', 'partner', now(), $9, now(), NULL, NULL, NULL, now() + interval '24 hours'),
         ($4, $8, 1, now() - interval '2 days', 2, NULL, 'Đặt gấp', NULL, 'Sân kín lịch giải đấu', 'rejected', NULL, now() - interval '3 days', $9, now() - interval '3 days', NULL, NULL, NULL, now() - interval '2 days'),
         ($5, $7, 1, now() + interval '6 days', 2, NULL, 'Xin giữ chỗ', NULL, NULL, 'cancelled', NULL, now(), NULL, NULL, NULL, NULL, NULL, now() + interval '24 hours')`,
        [f1, f2, f3, f4, f5, c1, c2, c3, u2],
      );
    }

    // 14. Reports (5 reports)
    const repCnt = Number((await c.query(`SELECT count(*) FROM reports`)).rows[0].count);
    if (repCnt < 5) {
      await c.query(
        `INSERT INTO reports (reporter_id, target_type, target_id, reason, status, handled_by, handled_at) VALUES
         ($1, 'user', $2, 'Không đến sân không báo trước', 'open', NULL, NULL),
         ($2, 'flight', $5, 'Giờ chơi ghi chưa rõ ràng', 'handled', $3, now()),
         ($1, 'flight', $6, 'Nghi ngờ thông tin giả', 'dismissed', $3, now()),
         ($4, 'user', $2, 'Spam lời mời', 'open', NULL, NULL),
         ($2, 'user', $1, 'Hành vi thiếu lịch sự', 'dismissed', $3, now())`,
        [u1, u3, u4, u6, f1, f2],
      );
    }

    // 15. Blocks (5 block pairs)
    const blockDefs = [
      [u1, u3],
      [u3, u5],
      [u5, u1],
      [u2, u5],
      [u6, u5],
    ];
    for (const [b1, b2] of blockDefs) {
      await c.query(
        `INSERT INTO blocks (blocker_id, blocked_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
        [b1, b2],
      );
    }

    // 16. Notifications (6 notifications)
    const notiCnt = Number((await c.query(`SELECT count(*) FROM notifications`)).rows[0].count);
    if (notiCnt < 6) {
      await c.query(
        `INSERT INTO notifications (user_id, type, payload, channel) VALUES
         ($1, 'flight.join_requested', '{"flightId":"sample"}'::jsonb, 'in_app'),
         ($1, 'course_request.confirmed', '{"courseName":"Sân Mẫu FlyGolf"}'::jsonb, 'push'),
         ($2, 'course_request.created', '{"playerCount":2}'::jsonb, 'in_app'),
         ($3, 'flight.member_accepted', '{"flightId":"sample"}'::jsonb, 'push'),
         ($4, 'partner_claim.submitted', '{"courseName":"Sân Golf Long Biên"}'::jsonb, 'in_app'),
         ($5, 'report.opened', '{"targetType":"user"}'::jsonb, 'in_app')`,
        [u1, u2, u3, u4, u5],
      );
    }

    // 17. Events (6 outbox events)
    const evtCnt = Number((await c.query(`SELECT count(*) FROM events`)).rows[0].count);
    if (evtCnt < 6) {
      await c.query(
        `INSERT INTO events (type, entity_type, entity_id, actor_id, actor_role, is_test) VALUES
         ('flight.created', 'flight', $1, $4, 'golfer', true),
         ('flight.member_requested', 'flight', $1, $5, 'golfer', true),
         ('course_request.created', 'course_request', $2, $4, 'golfer', true),
         ('course_request.confirmed', 'course_request', $3, $6, 'partner', true),
         ('course.status_updated', 'course', $7, $6, 'partner', true),
         ('partner_claim.verified', 'partner_claim', $8, $9, 'admin_manager', true)`,
        [f1, f2, f3, u1, u3, u2, c1, c2, u4],
      );
    }

    // 18. Audit Logs (6 records — append-only table)
    const auditCnt = Number((await c.query(`SELECT count(*) FROM audit_logs`)).rows[0].count);
    if (auditCnt < 6) {
      await c.query(
        `INSERT INTO audit_logs (actor_id, action, target_type, target_id, note) VALUES
         ($1, 'partner_claim.verified', 'partner_claim', $4, 'Đã gọi xác minh qua số lễ tân'),
         ($1, 'course_permission.granted', 'course', $4, 'Cấp quyền owner cho đối tác'),
         ($2, 'course.status_updated', 'course', $5, 'Chuyển trạng thái limited để bảo trì'),
         ($2, 'course.audience_config_updated', 'course', $4, 'Cập nhật giá lẻ ghép 2.200.000đ'),
         ($3, 'course_request.confirmed', 'course_request', $6, 'Xác nhận tee 07:00'),
         ($1, 'report.handled', 'report', $7, 'Đã nhắc nhở người chơi')`,
        [u4, u2, u6, c1, c3, f3, f1],
      );
    }

    await c.query('COMMIT');
    console.log('Đã nạp dữ liệu mẫu cho các bảng nghiệp vụ thành công.');
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    await c.end();
  }
}

main().catch((e) => {
  console.error('Lỗi seed-sample:', e.message);
  process.exit(1);
});
