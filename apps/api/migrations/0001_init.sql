-- FlyGolf T04: schema khởi tạo cho MVP.
-- Nguồn chuẩn: hợp đồng API docs/api (openapi.yaml, conventions.md, review-notes.md) do SE1 và SE2 thống nhất.
-- Nguồn bổ sung: docs/Kiến trúc hệ thống (Dataflow v4.2: D2, D7, D9, D10, D13; Workflow v4.1).
-- Khi Dataflow và hợp đồng API khác nhau thì theo hợp đồng API (ví dụ rút sau Confirmed, sửa điểm danh 7 ngày).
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
  display_name text NOT NULL,                      -- UserBrief.displayName, dùng cho mọi vai trò
  avatar_url  text,
  role        text NOT NULL,                       -- golfer | partner | admin_manager | admin_operator (FR-53)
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

-- ---------------------------------------------------------------- Course (D7.2, API: Courses)

-- Khu vực là dữ liệu cấu hình (NFR-12), API: GET /areas.
CREATE TABLE areas (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text NOT NULL,
  city       text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_active  boolean NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX areas_name_city_key ON areas (lower(name), lower(city));

CREATE TABLE courses (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name                 text NOT NULL,
  address              text NOT NULL,
  area_id              uuid REFERENCES areas (id),
  latitude             numeric(9, 6),
  longitude            numeric(9, 6),
  holes                integer,
  contact_phone        text,                       -- số chính thức của sân, hiển thị công khai và để admin gọi xác minh
  contact_email        text,
  status               text NOT NULL DEFAULT 'draft',   -- CoursePublishStatus: draft | published | hidden
  operating_status     text NOT NULL DEFAULT 'active',  -- CourseOperatingStatus: active | limited | closed (FR-13)
  status_updated_at    timestamptz NOT NULL DEFAULT now(),
  status_source        text NOT NULL DEFAULT 'directory', -- DataSource (BR-09)
  status_note          text,                       -- lý do đóng hoặc giới hạn
  source               text NOT NULL,              -- nguồn tạo sân: directory | admin | partner
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now(),
  updated_by           uuid REFERENCES users (id),
  CONSTRAINT courses_lat_range CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
  CONSTRAINT courses_lng_range CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180),
  CONSTRAINT courses_holes CHECK (holes IS NULL OR holes IN (9, 18, 27, 36)),
  -- API coi holes, latitude, longitude là bắt buộc; bản nháp từ script danh bạ được phép thiếu, công bố thì phải đủ.
  CONSTRAINT courses_published_complete CHECK (
    status = 'draft' OR (holes IS NOT NULL AND latitude IS NOT NULL AND longitude IS NOT NULL AND area_id IS NOT NULL)
  )
);
CREATE INDEX courses_status_area_idx ON courses (status, area_id);
CREATE INDEX courses_name_search_idx ON courses USING gin (lower(f_unaccent(name)) gin_trgm_ops);
-- Khóa tự nhiên cho script nhập danh bạ chạy lại được (D12).
CREATE UNIQUE INDEX courses_natural_key ON courses (lower(name), lower(address));
CREATE TRIGGER courses_set_updated_at BEFORE UPDATE ON courses
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Ảnh đầu tiên theo sort_order là ảnh bìa (CourseSummary.coverPhotoUrl).
CREATE TABLE course_photos (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id  uuid NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
  url        text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0
);
CREATE INDEX course_photos_course_idx ON course_photos (course_id, sort_order);

-- Giờ hoạt động và khung giờ nhận yêu cầu có cùng dạng (OpeningHours): lặp theo thứ trong tuần.
-- Khung nhận yêu cầu không phải tee sheet và không phải tồn kho.
CREATE TABLE course_time_windows (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
  kind      text NOT NULL,                         -- opening | intake
  weekdays  smallint[] NOT NULL,                   -- 1 = Thứ Hai … 7 = Chủ Nhật
  opens_at  time NOT NULL,
  closes_at time NOT NULL,
  CONSTRAINT course_time_windows_kind CHECK (kind IN ('opening', 'intake')),
  CONSTRAINT course_time_windows_weekdays CHECK (
    cardinality(weekdays) >= 1 AND weekdays <@ ARRAY[1, 2, 3, 4, 5, 6, 7]::smallint[]
  ),
  CONSTRAINT course_time_windows_time CHECK (opens_at < closes_at)
);
CREATE INDEX course_time_windows_course_idx ON course_time_windows (course_id, kind);

-- MaintenanceNotice: thời điểm có giờ, kết thúc có thể chưa biết.
CREATE TABLE course_notices (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
  title     text NOT NULL,
  message   text NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at   timestamptz,
  CONSTRAINT course_notices_range CHECK (ends_at IS NULL OR starts_at <= ends_at)
);
CREATE INDEX course_notices_course_idx ON course_notices (course_id, starts_at);

-- AudienceConfig. course_id trống = mặc định nền tảng (BR-13, source = platform_default):
-- API luôn trả cấu hình đầy đủ, đọc theo sân rồi mới tới mặc định.
CREATE TABLE audience_configs (
  id                               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id                        uuid REFERENCES courses (id) ON DELETE CASCADE,
  audience                         text NOT NULL,   -- single_join | full_group | team
  min_players                      integer NOT NULL,
  max_players                      integer NOT NULL,
  eligibility_text                 text,
  reference_price_per_person_vnd   bigint,          -- giá tham khảo, số nguyên VNĐ (BR-09, BR-11)
  cancellation_policy_text         text,
  source                           text NOT NULL,   -- partner | admin | directory | platform_default
  extra                            jsonb,           -- chỗ cho tham số mới (cọc, chiết khấu), D13
  version                          integer NOT NULL DEFAULT 1,
  updated_at                       timestamptz NOT NULL DEFAULT now(),  -- AudienceConfig.updatedAt, gồm cả thời điểm cập nhật giá
  updated_by                       uuid REFERENCES users (id),
  CONSTRAINT audience_configs_players CHECK (min_players >= 1 AND min_players <= max_players),
  CONSTRAINT audience_configs_price CHECK (reference_price_per_person_vnd IS NULL OR reference_price_per_person_vnd >= 0),
  CONSTRAINT audience_configs_default CHECK ((course_id IS NULL) = (source = 'platform_default'))
);
CREATE UNIQUE INDEX audience_configs_course_audience_key
  ON audience_configs (course_id, audience) WHERE course_id IS NOT NULL;
CREATE UNIQUE INDEX audience_configs_default_audience_key
  ON audience_configs (audience) WHERE course_id IS NULL;
CREATE TRIGGER audience_configs_set_updated_at BEFORE UPDATE ON audience_configs
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------- Danh mục và cấu hình hệ thống

-- GET /flight-purposes: danh mục cấu hình, thêm mục đích mới không cần sửa code (conventions mục 1).
CREATE TABLE flight_purposes (
  code       text PRIMARY KEY,
  label      text NOT NULL,                        -- nhãn tiếng Việt do API trả
  sort_order integer NOT NULL DEFAULT 0,
  is_active  boolean NOT NULL DEFAULT true,
  CONSTRAINT flight_purposes_code CHECK (code ~ '^[a-z][a-z0-9_]*$')
);

-- GET /settings/flight-rules (conventions mục 12): giá trị cấu hình động, không viết cứng trong code.
CREATE TABLE system_settings (
  key        text PRIMARY KEY,
  value      jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES users (id)
);
CREATE TRIGGER system_settings_set_updated_at BEFORE UPDATE ON system_settings
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------- Partner (D7.3, API: PartnerAdmin)

-- Yêu cầu nhận quyền quản lý một sân có sẵn (PartnerClaim). Trạng thái xác minh nằm ở đây theo cặp (người, sân),
-- thay cho partner_accounts: một người có thể xin nhiều sân và mỗi sân được duyệt riêng.
-- Xác minh bằng gọi số chính thức của sân, không thu giấy tờ tuỳ thân (FR-30).
CREATE TABLE partner_claims (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  applicant_id        uuid NOT NULL REFERENCES users (id),
  course_id           uuid NOT NULL REFERENCES courses (id),
  position_at_course  text NOT NULL,               -- vai trò người đăng ký tại sân
  message             text,
  status              text NOT NULL DEFAULT 'pending',   -- PartnerVerificationStatus: pending | verified | rejected
  verification_note   text,
  reject_reason       text,                        -- gửi cho người đăng ký
  decided_by          uuid REFERENCES users (id),
  decided_at          timestamptz,
  created_at          timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT partner_claims_decided CHECK (
    status = 'pending' OR (decided_by IS NOT NULL AND decided_at IS NOT NULL)
  ),
  CONSTRAINT partner_claims_reject_reason CHECK (status <> 'rejected' OR reject_reason IS NOT NULL)
);
-- Mỗi (người, sân) chỉ một yêu cầu đang chờ; bị từ chối thì được gửi lại.
CREATE UNIQUE INDEX partner_claims_pending_key
  ON partner_claims (applicant_id, course_id) WHERE status = 'pending';
CREATE INDEX partner_claims_status_idx ON partner_claims (status, created_at);
CREATE INDEX partner_claims_course_idx ON partner_claims (course_id);

CREATE TABLE course_permissions (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id  uuid NOT NULL REFERENCES courses (id),
  user_id    uuid NOT NULL REFERENCES users (id),
  role       text NOT NULL,                        -- owner | staff
  claim_id   uuid REFERENCES partner_claims (id),  -- yêu cầu đã được xác minh sinh ra quyền này
  granted_by uuid NOT NULL REFERENCES users (id),
  granted_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz                           -- thu hồi bằng revoked_at, không xóa dòng
);
-- partnerVerified (FR-14) = sân có ít nhất một quyền còn hiệu lực.
CREATE UNIQUE INDEX course_permissions_active_key
  ON course_permissions (course_id, user_id) WHERE revoked_at IS NULL;
CREATE INDEX course_permissions_user_idx ON course_permissions (user_id) WHERE revoked_at IS NULL;

-- ---------------------------------------------------------------- Flight (D7.4, D7.5)

CREATE TABLE flights (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id                 uuid NOT NULL REFERENCES users (id),
  course_id               uuid NOT NULL REFERENCES courses (id),
  tee_time                timestamptz NOT NULL,    -- chỉ đổi qua thao tác tăng schedule_version (BR-08)
  audience                text NOT NULL,           -- single_join | full_group (team là P1)
  capacity                integer NOT NULL,        -- số chỗ tối đa kể cả Host (BR-02)
  min_players             integer NOT NULL,
  companions_count        integer NOT NULL DEFAULT 0,  -- người đi cùng do Host khai, không cần tài khoản; chiếm chỗ (WF-02B, BR-02)
  purpose                 text NOT NULL REFERENCES flight_purposes (code),
  description             text,
  recruit_deadline        timestamptz NOT NULL,
  status                  text NOT NULL DEFAULT 'recruiting',  -- draft | recruiting | ready | confirmed | completed | cancelled
  recruiting_closed       boolean NOT NULL DEFAULT false,      -- Host đã đóng tuyển
  below_min_flag          boolean NOT NULL DEFAULT false,      -- Flight confirmed tụt dưới min_players: giữ confirmed, chờ Host chọn mở tuyển lại hoặc huỷ (WF-10)
  nobody_played_flag      boolean NOT NULL DEFAULT false,      -- completed mà mọi người no_show: không tính vào chỉ số Chơi thực tế (BR-12)
  schedule_version        integer NOT NULL DEFAULT 1,
  cancel_reason           text,
  cancelled_by            uuid REFERENCES users (id),          -- trống nghĩa là hệ thống
  cancelled_at            timestamptz,
  attendance_recorded_by  uuid REFERENCES users (id),          -- người ghi nhận lần đầu (BR-12)
  attendance_recorded_at  timestamptz,                         -- mốc lần ghi đầu: sửa được trong 7 ngày kể từ đây
  is_test                 boolean NOT NULL DEFAULT false,
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now(),
  row_version             integer NOT NULL DEFAULT 1,  -- khóa lạc quan khi sửa (D9)
  CONSTRAINT flights_players CHECK (min_players >= 2 AND min_players <= capacity),
  CONSTRAINT flights_companions CHECK (companions_count >= 0 AND companions_count < capacity),  -- Host chiếm một chỗ
  CONSTRAINT flights_below_min_confirmed CHECK (NOT below_min_flag OR status = 'confirmed'),    -- mở tuyển lại hoặc huỷ thì phải tắt cờ
  CONSTRAINT flights_description CHECK (description IS NULL OR char_length(description) <= 500),
  CONSTRAINT flights_deadline_before_tee CHECK (recruit_deadline < tee_time),
  CONSTRAINT flights_schedule_version CHECK (schedule_version >= 1),
  CONSTRAINT flights_cancel_fields CHECK (
    status <> 'cancelled' OR (cancel_reason IS NOT NULL AND cancelled_at IS NOT NULL)
  ),
  CONSTRAINT flights_completed_fields CHECK (
    status <> 'completed' OR (attendance_recorded_by IS NOT NULL AND attendance_recorded_at IS NOT NULL)
  )
);
CREATE INDEX flights_status_tee_idx ON flights (status, tee_time);
CREATE INDEX flights_course_tee_idx ON flights (course_id, tee_time);
CREATE INDEX flights_host_idx ON flights (host_id);
CREATE INDEX flights_list_idx ON flights (tee_time) WHERE status IN ('recruiting', 'ready');  -- GET /flights mặc định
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
  status                     text NOT NULL,                -- MemberStatus: requested | accepted | declined | withdrawn | attended | no_show
  is_host                    boolean NOT NULL DEFAULT false,
  message                    text,                         -- lời nhắn khi xin vào, chỉ Host thấy
  withdraw_reason            text,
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
  CONSTRAINT flight_members_identity CHECK (user_id IS NOT NULL OR guest_name IS NOT NULL),
  CONSTRAINT flight_members_message CHECK (message IS NULL OR char_length(message) <= 300),
  CONSTRAINT flight_members_withdraw_reason CHECK (withdraw_reason IS NULL OR char_length(withdraw_reason) <= 300)
);
-- Mỗi Flight đúng một Host (BR-01).
CREATE UNIQUE INDEX flight_members_one_host_key ON flight_members (flight_id) WHERE is_host;
-- BR-03 (A9): mỗi lần xin vào là một dòng riêng để giữ lịch sử; chỉ một đơn hoạt động cho mỗi (flight, người).
CREATE UNIQUE INDEX flight_members_active_key
  ON flight_members (flight_id, user_id) WHERE status IN ('requested', 'accepted');
CREATE INDEX flight_members_user_status_idx ON flight_members (user_id, status);
CREATE INDEX flight_members_flight_status_idx ON flight_members (flight_id, status);

-- ---------------------------------------------------------------- CourseRequest (D7.6, API: CourseRequests)

CREATE TABLE course_requests (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  flight_id               uuid NOT NULL REFERENCES flights (id),
  course_id               uuid NOT NULL REFERENCES courses (id),
  schedule_version        integer NOT NULL,        -- phiên bản lịch lúc gửi; đổi giờ hoặc sân thì yêu cầu cũ bị huỷ (BR-08)
  requested_tee_time      timestamptz NOT NULL,
  player_count            integer NOT NULL,        -- số người gồm cả người đi cùng, chốt lúc gửi (số hiện tại lấy từ Flight)
  proposed_tee_time       timestamptz,             -- chỉ có khi change_requested
  note                    text,                    -- ghi chú của Host cho sân
  partner_note            text,
  reject_reason           text,
  status                  text NOT NULL DEFAULT 'pending',  -- CourseRequestStatus: pending | confirmed | rejected | change_requested | cancelled
  confirmed_via           text,                    -- partner | admin_external (BR-07, FR-41)
  host_phone_consent_at   timestamptz NOT NULL,    -- Host đồng ý để sân thấy số điện thoại khi gửi yêu cầu (Q4, BR-10)
  responded_by            uuid REFERENCES users (id),
  responded_at            timestamptz,
  revoked_by              uuid REFERENCES users (id),   -- thu hồi xác nhận (sân, hoặc Host khi mở tuyển lại): yêu cầu về cancelled
  revoked_at              timestamptz,
  revoke_reason           text,
  reply_due_at            timestamptz NOT NULL,    -- hạn sân trả lời (24 giờ, đề xuất)
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT course_requests_confirmed CHECK (status <> 'confirmed' OR confirmed_via IS NOT NULL),
  CONSTRAINT course_requests_response CHECK (
    status IN ('pending', 'cancelled') OR (responded_by IS NOT NULL AND responded_at IS NOT NULL)
  ),
  CONSTRAINT course_requests_rejected CHECK (status <> 'rejected' OR reject_reason IS NOT NULL),
  CONSTRAINT course_requests_proposed CHECK (status <> 'change_requested' OR proposed_tee_time IS NOT NULL),
  CONSTRAINT course_requests_revoked CHECK (
    (revoked_at IS NULL) = (revoke_reason IS NULL) AND (revoked_at IS NULL) = (revoked_by IS NULL)
  ),
  CONSTRAINT course_requests_players CHECK (player_count >= 1),
  CONSTRAINT course_requests_note CHECK (note IS NULL OR char_length(note) <= 300)
);
-- Mỗi Flight chỉ một yêu cầu đang hoạt động (API: sendCourseRequest trả 409 INVALID_STATE khi gửi lại).
CREATE UNIQUE INDEX course_requests_active_key
  ON course_requests (flight_id) WHERE status IN ('pending', 'change_requested', 'confirmed');
CREATE INDEX course_requests_flight_idx ON course_requests (flight_id, created_at DESC);
CREATE INDEX course_requests_course_status_idx ON course_requests (course_id, status, created_at);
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
  note        text,                                -- AuditEntry.note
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

-- ---------------------------------------------------------------- Chống thao tác lặp (conventions mục 10)

-- POST /flights với header Idempotency-Key: key gắn theo người gọi, giữ 24 giờ.
-- Cùng key, cùng nội dung (request_hash) trả lại Flight đã tạo; khác nội dung trả 422.
CREATE TABLE idempotency_keys (
  user_id      uuid NOT NULL REFERENCES users (id),
  key          text NOT NULL,
  request_hash text NOT NULL,
  flight_id    uuid REFERENCES flights (id),       -- trống khi yêu cầu đầu còn đang xử lý
  created_at   timestamptz NOT NULL DEFAULT now(),
  expires_at   timestamptz NOT NULL DEFAULT now() + interval '24 hours',
  PRIMARY KEY (user_id, key),
  CONSTRAINT idempotency_keys_key_len CHECK (char_length(key) BETWEEN 1 AND 64)
);
CREATE INDEX idempotency_keys_expires_idx ON idempotency_keys (expires_at);

-- ---------------------------------------------------------------- Dữ liệu mặc định

-- Cấu hình mặc định nền tảng (BR-13): Workflow ghi mặc định 2–4 người cho Lẻ ghép và Nhóm đủ người.
-- Đối tượng Đoàn (team) là P1 và chưa có số liệu nên không tự đặt; thêm khi PO chốt.
INSERT INTO audience_configs (course_id, audience, min_players, max_players, source) VALUES
  (NULL, 'single_join', 2, 4, 'platform_default'),
  (NULL, 'full_group', 2, 4, 'platform_default');

-- Mục đích chơi khởi đầu (Q3); bổ sung mục mới bằng INSERT, không cần sửa code.
INSERT INTO flight_purposes (code, label, sort_order) VALUES
  ('social', 'Giao lưu', 1),
  ('practice', 'Luyện tập', 2),
  ('competitive', 'Thi đấu vui', 3);

-- Quy tắc thời gian khi tạo Flight (Q6): 2 giờ và 12 giờ là mặc định, đổi được không cần phát hành lại.
INSERT INTO system_settings (key, value) VALUES
  ('flight.min_lead_time_hours', '2'),
  ('flight.default_recruit_deadline_hours_before', '12'),
  ('flight.important_change_minutes', '60');   -- đổi giờ lệch quá ngưỡng này (hoặc đổi sân, ngày) thì tăng schedule_version (BR-08)
