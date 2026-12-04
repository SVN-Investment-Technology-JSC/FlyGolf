-- FlyGolf T04: schema khởi tạo cho MVP.
-- Nguồn: docs/Kiến trúc hệ thống (Dataflow v4.2: D2, D7, D9, D10, D13; Workflow v4.1).
-- Quy ước:
--   * Khóa chính UUID; thời điểm dùng timestamptz (lưu UTC, hiển thị theo giờ Việt Nam).
--   * Trạng thái lưu dạng text, KHÔNG dùng enum của DB và KHÔNG CHECK danh sách giá trị (D13):
--     bảng chuyển hợp lệ nằm trong code, thêm trạng thái sau không cần sửa bảng.
--   * Chỉ CHECK những ràng buộc bất biến của D10 và các cột "Điều kiện" của D7.
--   * Thực thể ngoài lịch v4 (Deposit, Achievement, GroupRoster, MatchIntent, DiscountRule) chưa tạo.

CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

-- unaccent() chỉ STABLE nên không dùng trực tiếp trong chỉ mục; bọc lại thành IMMUTABLE.
CREATE FUNCTION f_unaccent(text) RETURNS text
  LANGUAGE sql IMMUTABLE PARALLEL SAFE STRICT
  AS $$ SELECT public.unaccent('public.unaccent', $1) $$;

CREATE FUNCTION set_updated_at() RETURNS trigger
  LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END $$;

-- ---------------------------------------------------------------- Identity (D7.1)

CREATE TABLE users (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone       text NOT NULL,                       -- E.164, chuẩn hóa trước khi lưu, không đổi trong MVP
  email       text,
  role        text NOT NULL,                       -- golfer | partner | admin_quan_tri | admin_van_hanh
  status      text NOT NULL DEFAULT 'active',      -- active | blocked | deleted (ẩn danh hóa)
  is_test     boolean NOT NULL DEFAULT false,      -- kế thừa xuống Flight và Event (D6)
  totp_secret text,                                -- mã hóa ở tầng ứng dụng; chỉ admin
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT users_phone_key UNIQUE (phone)
);
CREATE UNIQUE INDEX users_email_key ON users (lower(email)) WHERE email IS NOT NULL;
CREATE TRIGGER users_set_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Mỗi lần đổi là một dòng mới, không ghi đè; hiện hành = dòng mới nhất theo type.
CREATE TABLE consents (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users (id),
  type        text NOT NULL,                       -- terms_privacy | phone_share
  version     text NOT NULL,
  accepted_at timestamptz NOT NULL DEFAULT now(),
  revoked_at  timestamptz
);
CREATE INDEX consents_current_idx ON consents (user_id, type, accepted_at DESC);

CREATE TABLE golfer_profiles (
  user_id      uuid PRIMARY KEY REFERENCES users (id),
  display_name text NOT NULL,
  avatar_url   text,
  region       text,
  handicap     numeric(4, 1),                      -- tự khai, không xác thực
  skill_group  text,                               -- dùng để lọc và hiển thị cho người lạ
  language     text,                               -- chừa cho WF-19
  nationality  text,
  updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER golfer_profiles_set_updated_at BEFORE UPDATE ON golfer_profiles
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Chỉ lưu băm. Giới hạn số lần thử và số lần gửi (NFR-01) tính trên attempts và sent_at.
CREATE TABLE otp_challenges (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid REFERENCES users (id),          -- trống khi số điện thoại chưa có tài khoản
  phone       text NOT NULL,
  code_hash   text NOT NULL,
  expires_at  timestamptz NOT NULL,
  attempts    integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  sent_at     timestamptz NOT NULL DEFAULT now(),
  consumed_at timestamptz
);
CREATE INDEX otp_challenges_phone_idx ON otp_challenges (phone, sent_at DESC);

CREATE TABLE sessions (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES users (id),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,                          -- đổi vai trò thì thu hồi phiên
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sessions_user_idx ON sessions (user_id) WHERE revoked_at IS NULL;

-- ---------------------------------------------------------------- Course (D7.2)

CREATE TABLE courses (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name                 text NOT NULL,
  address              text NOT NULL,
  region               text,                       -- thêm so với D7.2 để phục vụ chỉ mục (status, region) của D10
  lat                  numeric(9, 6),
  lng                  numeric(9, 6),
  holes                integer CHECK (holes IN (9, 18, 27, 36)),
  contact_phone        text,                       -- liên hệ của sân, hiển thị công khai
  contact_email        text,
  opening_hours        jsonb,                      -- giờ hoạt động chung, khác PublishedSlot
  status               text NOT NULL DEFAULT 'draft',   -- draft | published | hidden
  operating_state      text NOT NULL DEFAULT 'open',    -- open | limited | closed (trục riêng, không thay status)
  source               text NOT NULL,
  is_partner_connected boolean NOT NULL DEFAULT false,  -- true khi có CoursePermission hợp lệ (FR-14)
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now(),   -- hiển thị "cập nhật lúc" (BR-09)
  updated_by           uuid REFERENCES users (id),
  CONSTRAINT courses_lat_range CHECK (lat IS NULL OR lat BETWEEN -90 AND 90),
  CONSTRAINT courses_lng_range CHECK (lng IS NULL OR lng BETWEEN -180 AND 180)
);
CREATE INDEX courses_status_region_idx ON courses (status, region);
CREATE INDEX courses_name_search_idx ON courses USING gin (lower(f_unaccent(name)) gin_trgm_ops);
-- Khóa tự nhiên cho script nhập danh bạ chạy lại được (D12).
CREATE UNIQUE INDEX courses_natural_key ON courses (lower(name), lower(address));
CREATE TRIGGER courses_set_updated_at BEFORE UPDATE ON courses
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE course_notices (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES courses (id),
  kind      text NOT NULL,                         -- maintenance | limited | closed
  from_date date NOT NULL,
  to_date   date NOT NULL,
  body      text NOT NULL,
  CONSTRAINT course_notices_dates CHECK (from_date <= to_date)
);
CREATE INDEX course_notices_course_idx ON course_notices (course_id, from_date, to_date);

-- course_id trống = mặc định nền tảng (BR-13): đọc theo sân rồi mới tới mặc định.
CREATE TABLE segment_policies (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id          uuid REFERENCES courses (id),
  segment            text NOT NULL,                -- le_ghep | nhom_du | doan
  min_players        integer NOT NULL,
  max_players        integer NOT NULL,
  conditions         text,
  ref_price          jsonb,                        -- giá tham khảo kèm nguồn và thời điểm
  cancel_policy_text text,
  extra              jsonb,                        -- chỗ cho tham số mới (cọc, chiết khấu), D13
  version            integer NOT NULL DEFAULT 1,   -- tăng mỗi lần sửa
  updated_at         timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT segment_policies_players CHECK (min_players >= 1 AND min_players <= max_players)
);
CREATE UNIQUE INDEX segment_policies_course_segment_key
  ON segment_policies (course_id, segment) WHERE course_id IS NOT NULL;
CREATE UNIQUE INDEX segment_policies_default_segment_key
  ON segment_policies (segment) WHERE course_id IS NULL;
CREATE TRIGGER segment_policies_set_updated_at BEFORE UPDATE ON segment_policies
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Khung giờ tiếp nhận yêu cầu, không phải tồn kho.
CREATE TABLE published_slots (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES courses (id),
  date      date NOT NULL,
  time_from time NOT NULL,
  time_to   time NOT NULL,
  note      text,
  CONSTRAINT published_slots_time CHECK (time_from < time_to)
);
CREATE INDEX published_slots_course_date_idx ON published_slots (course_id, date);

-- ---------------------------------------------------------------- Partner (D7.3)

CREATE TABLE partner_accounts (
  user_id       uuid PRIMARY KEY REFERENCES users (id),
  org_name      text NOT NULL,
  verify_status text NOT NULL DEFAULT 'pending',   -- pending | verified | rejected
  verified_by   uuid REFERENCES users (id),
  verified_at   timestamptz,
  note          text,
  CONSTRAINT partner_accounts_verified_fields CHECK (
    verify_status = 'pending' OR (verified_by IS NOT NULL AND verified_at IS NOT NULL)
  )
);

CREATE TABLE course_permissions (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id  uuid NOT NULL REFERENCES courses (id),
  user_id    uuid NOT NULL REFERENCES users (id),
  role       text NOT NULL,                        -- owner | staff
  granted_by uuid NOT NULL REFERENCES users (id),
  granted_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz                           -- thu hồi bằng revoked_at, không xóa dòng
);
CREATE UNIQUE INDEX course_permissions_active_key
  ON course_permissions (course_id, user_id) WHERE revoked_at IS NULL;
CREATE INDEX course_permissions_user_idx ON course_permissions (user_id) WHERE revoked_at IS NULL;

-- ---------------------------------------------------------------- Flight (D7.4, D7.5)

CREATE TABLE flights (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id             uuid NOT NULL REFERENCES users (id),
  course_id           uuid NOT NULL REFERENCES courses (id),
  tee_time            timestamptz NOT NULL,        -- chỉ đổi qua thao tác tăng schedule_version
  segment             text NOT NULL,               -- le_ghep | nhom_du | doan
  capacity            integer NOT NULL,
  min_players         integer NOT NULL,
  companions_count    integer NOT NULL DEFAULT 0,  -- tính vào chỗ đã chiếm (BR-02)
  play_purpose        text,
  skill_level         text,
  description         text,
  recruit_deadline    timestamptz NOT NULL,
  status              text NOT NULL DEFAULT 'draft',  -- draft | recruiting | ready | confirmed | completed | cancelled
  recruiting_closed   boolean NOT NULL DEFAULT false,
  below_min_flag      boolean NOT NULL DEFAULT false,
  nobody_played_flag  boolean NOT NULL DEFAULT false,
  schedule_version    integer NOT NULL DEFAULT 1,
  cancel_reason       text,
  cancelled_by        uuid REFERENCES users (id),  -- trống nghĩa là hệ thống
  completed_by        uuid REFERENCES users (id),
  completed_at        timestamptz,
  is_test             boolean NOT NULL DEFAULT false,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  row_version         integer NOT NULL DEFAULT 1,  -- khóa lạc quan khi sửa (D9)
  CONSTRAINT flights_players CHECK (min_players >= 1 AND min_players <= capacity),
  CONSTRAINT flights_companions CHECK (companions_count >= 0 AND companions_count < capacity),
  CONSTRAINT flights_schedule_version CHECK (schedule_version >= 1),
  CONSTRAINT flights_cancel_reason CHECK (status <> 'cancelled' OR cancel_reason IS NOT NULL),
  CONSTRAINT flights_completed_fields CHECK (
    status <> 'completed' OR (completed_by IS NOT NULL AND completed_at IS NOT NULL)
  )
);
CREATE INDEX flights_status_tee_idx ON flights (status, tee_time);
CREATE INDEX flights_course_tee_idx ON flights (course_id, tee_time);
CREATE INDEX flights_host_idx ON flights (host_id);
CREATE INDEX flights_recruit_deadline_idx ON flights (recruit_deadline)
  WHERE status IN ('recruiting', 'ready');
-- row_version tăng mỗi lần sửa; ứng dụng so sánh row_version khi UPDATE.
CREATE FUNCTION flights_touch() RETURNS trigger
  LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  NEW.row_version = OLD.row_version + 1;
  RETURN NEW;
END $$;
CREATE TRIGGER flights_touch BEFORE UPDATE ON flights
  FOR EACH ROW EXECUTE FUNCTION flights_touch();

CREATE TABLE flight_members (
  id                         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  flight_id                  uuid NOT NULL REFERENCES flights (id),
  user_id                    uuid REFERENCES users (id),   -- trống để chừa WF-14 và khách WF-17 (D13)
  guest_name                 text,
  guest_handicap             numeric(4, 1),
  status                     text NOT NULL,                -- requested | accepted | declined | withdrawn | attended | no_show
  is_host                    boolean NOT NULL DEFAULT false,
  confirmed_schedule_version integer,                      -- trống = chưa xác nhận lại
  requested_at               timestamptz NOT NULL DEFAULT now(),
  decided_at                 timestamptz,
  decided_by                 uuid REFERENCES users (id),
  attendance_by              uuid REFERENCES users (id),
  attendance_at              timestamptz,
  CONSTRAINT flight_members_attendance CHECK (
    status NOT IN ('attended', 'no_show') OR (attendance_by IS NOT NULL AND attendance_at IS NOT NULL)
  ),
  CONSTRAINT flight_members_host_not_requested CHECK (NOT (is_host AND status = 'requested')),
  CONSTRAINT flight_members_identity CHECK (user_id IS NOT NULL OR guest_name IS NOT NULL)
);
-- BR-03: một đơn hoạt động cho mỗi (flight, người).
CREATE UNIQUE INDEX flight_members_active_key
  ON flight_members (flight_id, user_id) WHERE status IN ('requested', 'accepted');
CREATE INDEX flight_members_user_status_idx ON flight_members (user_id, status);
CREATE INDEX flight_members_flight_status_idx ON flight_members (flight_id, status);

-- ---------------------------------------------------------------- CourseRequest (D7.6)

CREATE TABLE course_requests (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  flight_id        uuid NOT NULL REFERENCES flights (id),
  course_id        uuid NOT NULL REFERENCES courses (id),
  schedule_version integer NOT NULL,
  slots            jsonb NOT NULL,                 -- danh sách tee time; MVP lẻ chỉ một phần tử (D13)
  desired_time     timestamptz NOT NULL,
  proposed_time    timestamptz,                    -- chỉ có khi change_requested
  player_count     integer NOT NULL CHECK (player_count >= 1),
  note             text,
  status           text NOT NULL DEFAULT 'pending',  -- pending | confirmed | rejected | change_requested | cancelled
  confirm_source   text,                           -- partner_portal | admin_manual (BR-07)
  responded_by     uuid REFERENCES users (id),
  responded_at     timestamptz,
  reply_due_at     timestamptz NOT NULL,           -- hạn sân trả lời (24 giờ, đề xuất)
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT course_requests_slots CHECK (jsonb_typeof(slots) = 'array' AND jsonb_array_length(slots) >= 1),
  CONSTRAINT course_requests_confirm_source CHECK (
    status <> 'confirmed' OR confirm_source IS NOT NULL
  ),
  CONSTRAINT course_requests_response CHECK (
    status IN ('pending', 'cancelled') OR (responded_by IS NOT NULL AND responded_at IS NOT NULL)
  )
);
-- Một yêu cầu hoạt động cho mỗi (flight, phiên bản lịch).
-- "Còn hoạt động" gồm cả awaiting_deposit khi làm WF-13 (D7.6).
CREATE UNIQUE INDEX course_requests_active_key
  ON course_requests (flight_id, schedule_version)
  WHERE status IN ('pending', 'change_requested', 'confirmed', 'awaiting_deposit');
CREATE INDEX course_requests_course_status_idx ON course_requests (course_id, status);
CREATE INDEX course_requests_reply_due_idx ON course_requests (reply_due_at) WHERE status = 'pending';
CREATE TRIGGER course_requests_set_updated_at BEFORE UPDATE ON course_requests
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------- Moderation, thông báo, xóa tài khoản (D7.7)

CREATE TABLE reports (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES users (id), -- ẩn với bên bị báo cáo (kiểm tra ở tầng đọc)
  target_type text NOT NULL,                       -- user | flight
  target_id   uuid NOT NULL,
  reason      text NOT NULL,
  status      text NOT NULL DEFAULT 'open',        -- open | handled | dismissed
  handled_by  uuid REFERENCES users (id),
  handled_at  timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX reports_status_idx ON reports (status, created_at);
CREATE INDEX reports_target_idx ON reports (target_type, target_id);

CREATE TABLE blocks (
  blocker_id uuid NOT NULL REFERENCES users (id),
  blocked_id uuid NOT NULL REFERENCES users (id),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CONSTRAINT blocks_not_self CHECK (blocker_id <> blocked_id)
);
CREATE INDEX blocks_blocked_idx ON blocks (blocked_id);  -- có hiệu lực hai chiều khi hiển thị (BR-14)

CREATE TABLE notifications (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES users (id),
  type       text NOT NULL,                        -- theo danh mục sự kiện (D4)
  payload    jsonb NOT NULL DEFAULT '{}'::jsonb,
  channel    text NOT NULL,                        -- push | sms | email | in_app
  dedupe_key text,
  sent_at    timestamptz,
  read_at    timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
-- Không gửi trùng khi việc nền chạy lại (NFR-09).
CREATE UNIQUE INDEX notifications_dedupe_key ON notifications (user_id, dedupe_key) WHERE dedupe_key IS NOT NULL;
CREATE INDEX notifications_user_idx ON notifications (user_id, created_at DESC);

CREATE TABLE deletion_requests (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users (id),
  received_at timestamptz NOT NULL DEFAULT now(),
  due_at      timestamptz NOT NULL,                -- received_at + 7 ngày (NFR-02)
  handled_by  uuid REFERENCES users (id),
  result      text,                                -- anonymized | rejected
  CONSTRAINT deletion_requests_due CHECK (due_at = received_at + interval '7 days')
);
CREATE INDEX deletion_requests_pending_idx ON deletion_requests (due_at) WHERE result IS NULL;

-- ---------------------------------------------------------------- Outbox và audit (D7.7, D11)

CREATE TABLE events (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type         text NOT NULL,                      -- thực_thể.hành_động; đã phát thì không đổi tên
  entity_type  text NOT NULL,
  entity_id    uuid NOT NULL,
  actor_id     uuid,
  actor_role   text,
  payload      jsonb NOT NULL DEFAULT '{}'::jsonb, -- dùng user_id, không ghi số điện thoại (D12)
  occurred_at  timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  is_test      boolean NOT NULL DEFAULT false
);
CREATE INDEX events_unprocessed_idx ON events (occurred_at) WHERE processed_at IS NULL;
CREATE INDEX events_type_idx ON events (type, occurred_at);

CREATE TABLE audit_logs (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id    uuid,
  action      text NOT NULL,
  target_type text NOT NULL,
  target_id   uuid NOT NULL,
  before      jsonb,
  after       jsonb,
  at          timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_logs_target_idx ON audit_logs (target_type, target_id, at);

-- FR-52: AuditLog không sửa, không xóa. Chặn bằng trigger để đúng cả khi tài khoản ứng dụng
-- có quyền bảng; nên bổ sung REVOKE UPDATE, DELETE ở bước cấp quyền khi triển khai.
CREATE FUNCTION audit_logs_immutable() RETURNS trigger
  LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs là bảng chỉ ghi thêm (FR-52)' USING ERRCODE = 'integrity_constraint_violation';
END $$;
CREATE TRIGGER audit_logs_no_update BEFORE UPDATE OR DELETE ON audit_logs
  FOR EACH ROW EXECUTE FUNCTION audit_logs_immutable();
CREATE TRIGGER audit_logs_no_truncate BEFORE TRUNCATE ON audit_logs
  FOR EACH STATEMENT EXECUTE FUNCTION audit_logs_immutable();

-- ---------------------------------------------------------------- Dữ liệu mặc định

-- Chính sách mặc định nền tảng (BR-13): Workflow ghi mặc định 2–4 người cho Lẻ ghép và Nhóm đủ người.
-- Đối tượng Đoàn chưa có số liệu trong tài liệu nên không tự đặt; thêm khi PO chốt.
INSERT INTO segment_policies (course_id, segment, min_players, max_players) VALUES
  (NULL, 'le_ghep', 2, 4),
  (NULL, 'nhom_du', 2, 4);
