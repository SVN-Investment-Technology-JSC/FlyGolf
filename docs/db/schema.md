# Từ điển dữ liệu FlyGolf

> Tệp sinh tự động từ `apps/api/migrations/*.sql` bằng `pnpm --dir apps/api db:docs`. Không sửa tay: sửa migration rồi sinh lại.
> Sơ đồ quan hệ và sơ đồ trạng thái: [erd.md](erd.md). Nguồn nghiệp vụ: [hợp đồng API](../api/openapi.yaml), [đối chiếu API và schema](../api/schema-mapping.md).

Hệ quản trị: PostgreSQL 17. 26 bảng, chia 5 nhóm. Phần lớn trạng thái lưu dạng `text` và **không** có CHECK danh sách giá trị (Dataflow D13): bảng chuyển trạng thái hợp lệ nằm trong code. CHECK chỉ dùng cho các bất biến nghiệp vụ.

## Quy ước

- Khoá chính `uuid` (`gen_random_uuid()`).
- Thời điểm là `timestamptz`, lưu UTC; API trả theo `Asia/Ho_Chi_Minh`.
- Tiền là số nguyên VNĐ, tên cột kết thúc bằng `_vnd`; chỉ là giá tham khảo (BR-09, BR-11).
- `updated_at` do trigger `set_updated_at` tự cập nhật. `flights.row_version` tăng mỗi lần sửa (khoá lạc quan).
- Thu hồi quyền hoặc huỷ bằng cột thời điểm (`revoked_at`, `cancelled_at`), không xoá dòng.

## Mục lục

- **Danh tính và đăng nhập**: [users](#users), [consents](#consents), [golfer_profiles](#golfer_profiles), [otp_challenges](#otp_challenges), [sessions](#sessions)
- **Sân**: [areas](#areas), [courses](#courses), [course_photos](#course_photos), [course_time_windows](#course_time_windows), [course_notices](#course_notices), [audience_configs](#audience_configs)
- **Đối tác**: [partner_claims](#partner_claims), [course_permissions](#course_permissions)
- **Flight**: [flights](#flights), [flight_members](#flight_members), [course_requests](#course_requests), [flight_purposes](#flight_purposes), [idempotency_keys](#idempotency_keys)
- **Kiểm duyệt, thông báo, hệ thống**: [reports](#reports), [blocks](#blocks), [notifications](#notifications), [push_devices](#push_devices), [deletion_requests](#deletion_requests), [system_settings](#system_settings), [events](#events), [audit_logs](#audit_logs)

---

## Danh tính và đăng nhập

### users

Mọi tài khoản (golfer, đối tác, admin). Đăng nhập bằng số điện thoại.

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | không | `gen_random_uuid()` | PK |
| `phone` | `text` | không |  | E.164, chuẩn hóa trước khi lưu, không đổi trong MVP |
| `email` | `text` | có |  |  |
| `display_name` | `text` | không |  | UserBrief.displayName, dùng cho mọi vai trò |
| `avatar_url` | `text` | có |  |  |
| `status` | `text` | không | `'active'::text` | active \| blocked \| deleted (ẩn danh hóa) |
| `is_test` | `boolean` | không | `false` | kế thừa xuống Flight và Event (D6) |
| `totp_secret` | `text` | có |  | mã hóa ở tầng ứng dụng; chỉ admin |
| `created_at` | `timestamp with time zone` | không | `now()` |  |
| `updated_at` | `timestamp with time zone` | không | `now()` |  |
| `roles` | `text[]` | không |  | golfer \| partner \| admin_manager \| admin_operator; nhiều giá trị, Quản trị và Vận hành loại trừ nhau (0002) |
| `totp_pending_secret` | `text` | có |  |  |

**Ràng buộc**

- `users_roles_not_empty`: `CHECK ((cardinality(roles) >= 1))`
- `users_roles_one_admin`: `CHECK ((NOT (roles @> ARRAY['admin_manager'::text, 'admin_operator'::text])))`
- `users_phone_key`: `UNIQUE (phone)`

**Chỉ mục**

- `users_email_key`: `UNIQUE USING btree (lower(email)) WHERE (email IS NOT NULL)`

**Trigger**: `users_set_updated_at`

### consents

Lịch sử đồng ý điều khoản và chia sẻ số điện thoại (BR-10). Mỗi lần đổi là một dòng mới.

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | không | `gen_random_uuid()` | PK |
| `user_id` | `uuid` | không |  | FK → users.id |
| `type` | `text` | không |  | terms_privacy \| phone_share |
| `version` | `text` | không |  |  |
| `accepted_at` | `timestamp with time zone` | không | `now()` |  |
| `revoked_at` | `timestamp with time zone` | có |  |  |

**Chỉ mục**

- `consents_current_idx`: `USING btree (user_id, type, accepted_at DESC)`

### golfer_profiles

Hồ sơ golfer: handicap tự khai, nhóm trình độ.

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `user_id` | `uuid` | không |  | PK, FK → users.id |
| `region` | `text` | có |  |  |
| `handicap` | `numeric(4,1)` | có |  | tự khai, không xác thực |
| `skill_group` | `text` | có |  | dùng để lọc và hiển thị cho người lạ |
| `language` | `text` | có |  | chừa cho WF-19 |
| `nationality` | `text` | có |  |  |
| `updated_at` | `timestamp with time zone` | không | `now()` |  |
| `area_id` | `uuid` | có |  | FK → areas.id |

**Chỉ mục**

- `golfer_profiles_area_idx`: `USING btree (area_id) WHERE (area_id IS NOT NULL)`

**Trigger**: `golfer_profiles_set_updated_at`

### otp_challenges

Mã OTP đã gửi (chỉ lưu băm), để giới hạn số lần thử và gửi.

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | không | `gen_random_uuid()` | PK |
| `user_id` | `uuid` | có |  | FK → users.id. trống khi số điện thoại chưa có tài khoản |
| `phone` | `text` | không |  |  |
| `code_hash` | `text` | không |  |  |
| `expires_at` | `timestamp with time zone` | không |  |  |
| `attempts` | `integer` | không | `0` |  |
| `sent_at` | `timestamp with time zone` | không | `now()` |  |
| `consumed_at` | `timestamp with time zone` | có |  |  |

**Ràng buộc**

- `otp_challenges_attempts_check`: `CHECK ((attempts >= 0))`

**Chỉ mục**

- `otp_challenges_phone_idx`: `USING btree (phone, sent_at DESC)`

### sessions

Phiên đăng nhập web và mobile. Refresh token và mã CSRF chỉ lưu băm; vai trò không nằm trong token nên đổi vai trò không đụng tới phiên.

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | không | `gen_random_uuid()` | PK |
| `user_id` | `uuid` | không |  | FK → users.id |
| `expires_at` | `timestamp with time zone` | không |  |  |
| `revoked_at` | `timestamp with time zone` | có |  | đăng xuất, tài khoản bị khóa hoặc bị thu hồi |
| `created_at` | `timestamp with time zone` | không | `now()` |  |
| `channel` | `text` | không |  | web \| mobile (0002) |
| `refresh_token_hash` | `text` | không |  | băm refresh token hiện hành, xoay mỗi lần làm mới (0002) |
| `csrf_token_hash` | `text` | có |  | băm mã CSRF, chỉ phiên web (0002) |
| `rotated_at` | `timestamp with time zone` | có |  | lần xoay refresh token gần nhất (0002) |
| `last_used_at` | `timestamp with time zone` | không | `now()` | lần làm mới gần nhất (0002) |
| `mfa_verified_at` | `timestamp with time zone` | có |  |  |

**Chỉ mục**

- `sessions_refresh_token_hash_key`: `UNIQUE USING btree (refresh_token_hash)`
- `sessions_user_idx`: `USING btree (user_id) WHERE (revoked_at IS NULL)`

---

## Sân

### areas

Khu vực của sân, dữ liệu cấu hình (GET /areas).

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | không | `gen_random_uuid()` | PK |
| `name` | `text` | không |  |  |
| `city` | `text` | không |  |  |
| `sort_order` | `integer` | không | `0` |  |
| `is_active` | `boolean` | không | `true` |  |

**Chỉ mục**

- `areas_name_city_key`: `UNIQUE USING btree (lower(name), lower(city))`

### courses

Danh bạ sân. `status` là công bố, `operating_status` là tình trạng hoạt động (hai trục riêng).

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | không | `gen_random_uuid()` | PK |
| `name` | `text` | không |  |  |
| `address` | `text` | không |  |  |
| `area_id` | `uuid` | có |  | FK → areas.id |
| `latitude` | `numeric(9,6)` | có |  |  |
| `longitude` | `numeric(9,6)` | có |  |  |
| `holes` | `integer` | có |  |  |
| `contact_phone` | `text` | có |  | số chính thức của sân, hiển thị công khai và để admin gọi xác minh |
| `contact_email` | `text` | có |  |  |
| `status` | `text` | không | `'draft'::text` | CoursePublishStatus: draft \| published \| hidden |
| `operating_status` | `text` | không | `'active'::text` | CourseOperatingStatus: active \| limited \| closed (FR-13) |
| `status_updated_at` | `timestamp with time zone` | không | `now()` |  |
| `status_source` | `text` | không | `'directory'::text` | DataSource (BR-09) |
| `status_note` | `text` | có |  | lý do đóng hoặc giới hạn |
| `source` | `text` | không |  | nguồn tạo sân: directory \| admin \| partner |
| `created_at` | `timestamp with time zone` | không | `now()` |  |
| `updated_at` | `timestamp with time zone` | không | `now()` |  |
| `updated_by` | `uuid` | có |  | FK → users.id |

**Ràng buộc**

- `courses_holes`: `CHECK (((holes IS NULL) OR (holes = ANY (ARRAY[9, 18, 27, 36]))))`
- `courses_lat_range`: `CHECK (((latitude IS NULL) OR ((latitude >= ('-90'::integer)::numeric) AND (latitude <= (90)::numeric))))`
- `courses_lng_range`: `CHECK (((longitude IS NULL) OR ((longitude >= ('-180'::integer)::numeric) AND (longitude <= (180)::numeric))))`
- `courses_published_complete`: `CHECK (((status = 'draft'::text) OR ((holes IS NOT NULL) AND (latitude IS NOT NULL) AND (longitude IS NOT NULL) AND (area_id IS NOT NULL))))`

**Chỉ mục**

- `courses_name_search_idx`: `USING gin (lower(f_unaccent(name)) gin_trgm_ops)`
- `courses_natural_key`: `UNIQUE USING btree (lower(name), lower(address))`
- `courses_status_area_idx`: `USING btree (status, area_id)`

**Trigger**: `courses_set_updated_at`

### course_photos

Ảnh sân; ảnh có `sort_order` nhỏ nhất là ảnh bìa.

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | không | `gen_random_uuid()` | PK |
| `course_id` | `uuid` | không |  | FK → courses.id |
| `url` | `text` | không |  |  |
| `sort_order` | `integer` | không | `0` |  |

**Chỉ mục**

- `course_photos_course_idx`: `USING btree (course_id, sort_order)`

### course_time_windows

Giờ hoạt động (`opening`) và khung giờ sân nhận yêu cầu (`intake`), lặp theo thứ trong tuần.

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | không | `gen_random_uuid()` | PK |
| `course_id` | `uuid` | không |  | FK → courses.id |
| `kind` | `text` | không |  | opening \| intake |
| `weekdays` | `smallint[]` | không |  | 1 = Thứ Hai … 7 = Chủ Nhật |
| `opens_at` | `time without time zone` | không |  |  |
| `closes_at` | `time without time zone` | không |  |  |

**Ràng buộc**

- `course_time_windows_kind`: `CHECK ((kind = ANY (ARRAY['opening'::text, 'intake'::text])))`
- `course_time_windows_time`: `CHECK ((opens_at < closes_at))`
- `course_time_windows_weekdays`: `CHECK (((cardinality(weekdays) >= 1) AND (weekdays <@ ARRAY[(1)::smallint, (2)::smallint, (3)::smallint, (4)::smallint, (5)::smallint, (6)::smallint, (7)::smallint])))`

**Chỉ mục**

- `course_time_windows_course_idx`: `USING btree (course_id, kind)`

### course_notices

Thông báo bảo trì của sân; `ends_at` trống nghĩa là chưa biết khi nào xong.

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | không | `gen_random_uuid()` | PK |
| `course_id` | `uuid` | không |  | FK → courses.id |
| `title` | `text` | không |  |  |
| `message` | `text` | không |  |  |
| `starts_at` | `timestamp with time zone` | không |  |  |
| `ends_at` | `timestamp with time zone` | có |  |  |

**Ràng buộc**

- `course_notices_range`: `CHECK (((ends_at IS NULL) OR (starts_at <= ends_at)))`

**Chỉ mục**

- `course_notices_course_idx`: `USING btree (course_id, starts_at)`

### audience_configs

Cấu hình theo đối tượng (số người, giá tham khảo, điều kiện, hạn huỷ). `course_id` trống là mặc định nền tảng.

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | không | `gen_random_uuid()` | PK |
| `course_id` | `uuid` | có |  | FK → courses.id |
| `audience` | `text` | không |  | single_join \| full_group \| team |
| `min_players` | `integer` | không |  |  |
| `max_players` | `integer` | không |  |  |
| `eligibility_text` | `text` | có |  |  |
| `reference_price_per_person_vnd` | `bigint` | có |  | giá tham khảo, số nguyên VNĐ (BR-09, BR-11) |
| `cancellation_policy_text` | `text` | có |  |  |
| `source` | `text` | không |  | partner \| admin \| directory \| platform_default |
| `extra` | `jsonb` | có |  | chỗ cho tham số mới (cọc, chiết khấu), D13 |
| `version` | `integer` | không | `1` |  |
| `updated_at` | `timestamp with time zone` | không | `now()` | AudienceConfig.updatedAt, gồm cả thời điểm cập nhật giá |
| `updated_by` | `uuid` | có |  | FK → users.id |

**Ràng buộc**

- `audience_configs_default`: `CHECK (((course_id IS NULL) = (source = 'platform_default'::text)))`
- `audience_configs_players`: `CHECK (((min_players >= 1) AND (min_players <= max_players)))`
- `audience_configs_price`: `CHECK (((reference_price_per_person_vnd IS NULL) OR (reference_price_per_person_vnd >= 0)))`

**Chỉ mục**

- `audience_configs_course_audience_key`: `UNIQUE USING btree (course_id, audience) WHERE (course_id IS NOT NULL)`
- `audience_configs_default_audience_key`: `UNIQUE USING btree (audience) WHERE (course_id IS NULL)`

**Trigger**: `audience_configs_set_updated_at`

**Dữ liệu khởi tạo**

```json
[
  {
    "audience": "full_group",
    "min_players": 2,
    "max_players": 4,
    "source": "platform_default"
  },
  {
    "audience": "single_join",
    "min_players": 2,
    "max_players": 4,
    "source": "platform_default"
  },
  {
    "audience": "team",
    "min_players": 8,
    "max_players": 24,
    "source": "platform_default"
  }
]
```

---

## Đối tác

### partner_claims

Yêu cầu nhận quyền quản lý một sân; admin xác minh bằng gọi số chính thức của sân.

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | không | `gen_random_uuid()` | PK |
| `applicant_id` | `uuid` | không |  | FK → users.id |
| `course_id` | `uuid` | không |  | FK → courses.id |
| `position_at_course` | `text` | không |  | vai trò người đăng ký tại sân |
| `message` | `text` | có |  |  |
| `status` | `text` | không | `'pending'::text` | PartnerVerificationStatus: pending \| verified \| rejected |
| `verification_note` | `text` | có |  |  |
| `reject_reason` | `text` | có |  | gửi cho người đăng ký |
| `decided_by` | `uuid` | có |  | FK → users.id |
| `decided_at` | `timestamp with time zone` | có |  |  |
| `created_at` | `timestamp with time zone` | không | `now()` |  |

**Ràng buộc**

- `partner_claims_decided`: `CHECK (((status = 'pending'::text) OR ((decided_by IS NOT NULL) AND (decided_at IS NOT NULL))))`
- `partner_claims_reject_reason`: `CHECK (((status <> 'rejected'::text) OR (reject_reason IS NOT NULL)))`

**Chỉ mục**

- `partner_claims_course_idx`: `USING btree (course_id)`
- `partner_claims_pending_key`: `UNIQUE USING btree (applicant_id, course_id) WHERE (status = 'pending'::text)`
- `partner_claims_status_idx`: `USING btree (status, created_at)`

### course_permissions

Quyền quản lý sân của đối tác; thu hồi bằng `revoked_at`. Sân có quyền hiệu lực là `partnerVerified`.

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | không | `gen_random_uuid()` | PK |
| `course_id` | `uuid` | không |  | FK → courses.id |
| `user_id` | `uuid` | không |  | FK → users.id |
| `role` | `text` | không |  | owner \| staff |
| `claim_id` | `uuid` | có |  | FK → partner_claims.id. yêu cầu đã được xác minh sinh ra quyền này |
| `granted_by` | `uuid` | không |  | FK → users.id |
| `granted_at` | `timestamp with time zone` | không | `now()` |  |
| `revoked_at` | `timestamp with time zone` | có |  | thu hồi bằng revoked_at, không xóa dòng |

**Chỉ mục**

- `course_permissions_active_key`: `UNIQUE USING btree (course_id, user_id) WHERE (revoked_at IS NULL)`
- `course_permissions_user_idx`: `USING btree (user_id) WHERE (revoked_at IS NULL)`

---

## Flight

### flights

Flight: nhóm chơi do Host tạo. Vòng đời `draft → recruiting → ready → confirmed → completed`, hoặc `cancelled`. Số chỗ đã chiếm = thành viên `accepted` + `companions_count`. Flight `confirmed` không nhận thêm người; tụt dưới tối thiểu thì bật `below_min_flag` và Host chọn mở tuyển lại hoặc huỷ.

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | không | `gen_random_uuid()` | PK |
| `host_id` | `uuid` | không |  | FK → users.id |
| `course_id` | `uuid` | không |  | FK → courses.id |
| `tee_time` | `timestamp with time zone` | không |  | chỉ đổi qua thao tác tăng schedule_version (BR-08) |
| `audience` | `text` | không |  | single_join \| full_group (team là P1) |
| `capacity` | `integer` | không |  | số chỗ tối đa kể cả Host (BR-02) |
| `min_players` | `integer` | không |  |  |
| `companions_count` | `integer` | không | `0` | người đi cùng do Host khai, không cần tài khoản; chiếm chỗ (WF-02B, BR-02) |
| `purpose` | `text` | không |  | FK → flight_purposes.code |
| `description` | `text` | có |  |  |
| `recruit_deadline` | `timestamp with time zone` | không |  |  |
| `status` | `text` | không | `'recruiting'::text` | draft \| recruiting \| ready \| confirmed \| completed \| cancelled |
| `recruiting_closed` | `boolean` | không | `false` | Host đã đóng tuyển |
| `below_min_flag` | `boolean` | không | `false` | Flight confirmed tụt dưới min_players: giữ confirmed, chờ Host chọn mở tuyển lại hoặc huỷ (WF-10) |
| `nobody_played_flag` | `boolean` | không | `false` | completed mà mọi người no_show: không tính vào chỉ số Chơi thực tế (BR-12) |
| `schedule_version` | `integer` | không | `1` |  |
| `cancel_reason` | `text` | có |  |  |
| `cancelled_by` | `uuid` | có |  | FK → users.id. trống nghĩa là hệ thống |
| `cancelled_at` | `timestamp with time zone` | có |  |  |
| `attendance_recorded_by` | `uuid` | có |  | FK → users.id. người ghi nhận lần đầu (BR-12) |
| `attendance_recorded_at` | `timestamp with time zone` | có |  | mốc lần ghi đầu: sửa được trong 7 ngày kể từ đây |
| `is_test` | `boolean` | không | `false` |  |
| `created_at` | `timestamp with time zone` | không | `now()` |  |
| `updated_at` | `timestamp with time zone` | không | `now()` |  |
| `row_version` | `integer` | không | `1` | khóa lạc quan khi sửa (D9) |

**Ràng buộc**

- `flights_below_min_confirmed`: `CHECK (((NOT below_min_flag) OR (status = 'confirmed'::text)))`
- `flights_cancel_fields`: `CHECK (((status <> 'cancelled'::text) OR ((cancel_reason IS NOT NULL) AND (cancelled_at IS NOT NULL))))`
- `flights_companions`: `CHECK (((companions_count >= 0) AND (companions_count < capacity)))`
- `flights_completed_fields`: `CHECK (((status <> 'completed'::text) OR ((attendance_recorded_by IS NOT NULL) AND (attendance_recorded_at IS NOT NULL))))`
- `flights_deadline_before_tee`: `CHECK ((recruit_deadline < tee_time))`
- `flights_description`: `CHECK (((description IS NULL) OR (char_length(description) <= 500)))`
- `flights_players`: `CHECK (((min_players >= 2) AND (min_players <= capacity)))`
- `flights_schedule_version`: `CHECK ((schedule_version >= 1))`

**Chỉ mục**

- `flights_course_tee_idx`: `USING btree (course_id, tee_time)`
- `flights_host_idx`: `USING btree (host_id)`
- `flights_list_idx`: `USING btree (tee_time) WHERE (status = ANY (ARRAY['recruiting'::text, 'ready'::text]))`
- `flights_recruit_deadline_idx`: `USING btree (recruit_deadline) WHERE (status = ANY (ARRAY['recruiting'::text, 'ready'::text]))`
- `flights_status_tee_idx`: `USING btree (status, tee_time)`

**Trigger**: `flights_touch`

### flight_members

Thành viên và đơn xin vào. Mỗi lần xin là một dòng riêng; chỉ một đơn hoạt động cho mỗi (Flight, người).

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | không | `gen_random_uuid()` | PK |
| `flight_id` | `uuid` | không |  | FK → flights.id |
| `user_id` | `uuid` | có |  | FK → users.id. trống để chừa WF-14 và khách WF-17 (D13) |
| `guest_name` | `text` | có |  |  |
| `guest_handicap` | `numeric(4,1)` | có |  |  |
| `status` | `text` | không |  | MemberStatus: requested \| accepted \| declined \| withdrawn \| attended \| no_show |
| `is_host` | `boolean` | không | `false` |  |
| `message` | `text` | có |  | lời nhắn khi xin vào, chỉ Host thấy |
| `withdraw_reason` | `text` | có |  |  |
| `confirmed_schedule_version` | `integer` | có |  | trống = chưa xác nhận lại |
| `requested_at` | `timestamp with time zone` | không | `now()` |  |
| `decided_at` | `timestamp with time zone` | có |  |  |
| `decided_by` | `uuid` | có |  | FK → users.id |
| `attendance_by` | `uuid` | có |  | FK → users.id |
| `attendance_at` | `timestamp with time zone` | có |  |  |

**Ràng buộc**

- `flight_members_attendance`: `CHECK (((status <> ALL (ARRAY['attended'::text, 'no_show'::text])) OR ((attendance_by IS NOT NULL) AND (attendance_at IS NOT NULL))))`
- `flight_members_host_not_requested`: `CHECK ((NOT (is_host AND (status = 'requested'::text))))`
- `flight_members_identity`: `CHECK (((user_id IS NOT NULL) OR (guest_name IS NOT NULL)))`
- `flight_members_message`: `CHECK (((message IS NULL) OR (char_length(message) <= 300)))`
- `flight_members_withdraw_reason`: `CHECK (((withdraw_reason IS NULL) OR (char_length(withdraw_reason) <= 300)))`

**Chỉ mục**

- `flight_members_active_key`: `UNIQUE USING btree (flight_id, user_id) WHERE (status = ANY (ARRAY['requested'::text, 'accepted'::text]))`
- `flight_members_flight_status_idx`: `USING btree (flight_id, status)`
- `flight_members_one_host_key`: `UNIQUE USING btree (flight_id) WHERE is_host`
- `flight_members_user_status_idx`: `USING btree (user_id, status)`

### course_requests

Yêu cầu sân (Request-to-book) Host gửi cho sân. Mỗi Flight chỉ một yêu cầu hoạt động.

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | không | `gen_random_uuid()` | PK |
| `flight_id` | `uuid` | không |  | FK → flights.id |
| `course_id` | `uuid` | không |  | FK → courses.id |
| `schedule_version` | `integer` | không |  | phiên bản lịch lúc gửi; đổi giờ hoặc sân thì yêu cầu cũ bị huỷ (BR-08) |
| `requested_tee_time` | `timestamp with time zone` | không |  |  |
| `player_count` | `integer` | không |  | số người gồm cả người đi cùng, chốt lúc gửi (số hiện tại lấy từ Flight) |
| `proposed_tee_time` | `timestamp with time zone` | có |  | chỉ có khi change_requested |
| `note` | `text` | có |  | ghi chú của Host cho sân |
| `partner_note` | `text` | có |  |  |
| `reject_reason` | `text` | có |  |  |
| `status` | `text` | không | `'pending'::text` | CourseRequestStatus: pending \| confirmed \| rejected \| change_requested \| cancelled |
| `confirmed_via` | `text` | có |  | partner \| admin_external (BR-07, FR-41) |
| `host_phone_consent_at` | `timestamp with time zone` | không |  | Host đồng ý để sân thấy số điện thoại khi gửi yêu cầu (Q4, BR-10) |
| `responded_by` | `uuid` | có |  | FK → users.id |
| `responded_at` | `timestamp with time zone` | có |  |  |
| `revoked_by` | `uuid` | có |  | FK → users.id. thu hồi xác nhận (sân, hoặc Host khi mở tuyển lại): yêu cầu về cancelled |
| `revoked_at` | `timestamp with time zone` | có |  |  |
| `revoke_reason` | `text` | có |  |  |
| `reply_due_at` | `timestamp with time zone` | không |  | hạn sân trả lời (24 giờ, đề xuất) |
| `created_at` | `timestamp with time zone` | không | `now()` |  |
| `updated_at` | `timestamp with time zone` | không | `now()` |  |
| `slots` | `jsonb` | có |  |  |
| `maintenance_notice_id` | `uuid` | có |  | FK → course_notices.id |

**Ràng buộc**

- `course_requests_confirmed`: `CHECK (((status <> 'confirmed'::text) OR (confirmed_via IS NOT NULL)))`
- `course_requests_note`: `CHECK (((note IS NULL) OR (char_length(note) <= 300)))`
- `course_requests_players`: `CHECK ((player_count >= 1))`
- `course_requests_proposed`: `CHECK (((status <> 'change_requested'::text) OR (proposed_tee_time IS NOT NULL)))`
- `course_requests_rejected`: `CHECK (((status <> 'rejected'::text) OR (reject_reason IS NOT NULL)))`
- `course_requests_response`: `CHECK (((status = ANY (ARRAY['pending'::text, 'cancelled'::text])) OR ((responded_by IS NOT NULL) AND (responded_at IS NOT NULL))))`
- `course_requests_revoked`: `CHECK ((((revoked_at IS NULL) = (revoke_reason IS NULL)) AND ((revoked_at IS NULL) = (revoked_by IS NULL))))`

**Chỉ mục**

- `course_requests_active_key`: `UNIQUE USING btree (flight_id) WHERE (status = ANY (ARRAY['pending'::text, 'change_requested'::text, 'confirmed'::text]))`
- `course_requests_course_status_idx`: `USING btree (course_id, status, created_at)`
- `course_requests_flight_idx`: `USING btree (flight_id, created_at DESC)`
- `course_requests_reply_due_idx`: `USING btree (reply_due_at) WHERE (status = 'pending'::text)`

**Trigger**: `course_requests_set_updated_at`

### flight_purposes

Danh mục mục đích chơi, dữ liệu cấu hình (GET /flight-purposes).

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `code` | `text` | không |  | PK |
| `label` | `text` | không |  | nhãn tiếng Việt do API trả |
| `sort_order` | `integer` | không | `0` |  |
| `is_active` | `boolean` | không | `true` |  |

**Ràng buộc**

- `flight_purposes_code`: `CHECK ((code ~ '^[a-z][a-z0-9_]*$'::text))`

**Dữ liệu khởi tạo**

```json
[
  {
    "code": "social",
    "label": "Giao lưu"
  },
  {
    "code": "practice",
    "label": "Luyện tập"
  },
  {
    "code": "competitive",
    "label": "Thi đấu vui"
  }
]
```

### idempotency_keys

Khoá chống tạo trùng cho POST /flights, gắn theo người gọi, giữ 24 giờ.

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `user_id` | `uuid` | không |  | PK, FK → users.id |
| `key` | `text` | không |  | PK |
| `request_hash` | `text` | không |  |  |
| `flight_id` | `uuid` | có |  | FK → flights.id. trống khi yêu cầu đầu còn đang xử lý |
| `created_at` | `timestamp with time zone` | không | `now()` |  |
| `expires_at` | `timestamp with time zone` | không | `(now() + '24:00:00'::interval)` |  |

**Ràng buộc**

- `idempotency_keys_key_len`: `CHECK (((char_length(key) >= 1) AND (char_length(key) <= 64)))`

**Chỉ mục**

- `idempotency_keys_expires_idx`: `USING btree (expires_at)`

---

## Kiểm duyệt, thông báo, hệ thống

### reports

Báo cáo vi phạm người dùng hoặc Flight.

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | không | `gen_random_uuid()` | PK |
| `reporter_id` | `uuid` | không |  | FK → users.id. ẩn với bên bị báo cáo (kiểm tra ở tầng đọc) |
| `target_type` | `text` | không |  | user \| flight |
| `target_id` | `uuid` | không |  |  |
| `reason` | `text` | không |  |  |
| `status` | `text` | không | `'open'::text` | open \| handled \| dismissed |
| `handled_by` | `uuid` | có |  | FK → users.id |
| `handled_at` | `timestamp with time zone` | có |  |  |
| `created_at` | `timestamp with time zone` | không | `now()` |  |

**Chỉ mục**

- `reports_status_idx`: `USING btree (status, created_at)`
- `reports_target_idx`: `USING btree (target_type, target_id)`

### blocks

Chặn người dùng, có hiệu lực hai chiều khi hiển thị (BR-14).

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `blocker_id` | `uuid` | không |  | PK, FK → users.id |
| `blocked_id` | `uuid` | không |  | PK, FK → users.id |
| `created_at` | `timestamp with time zone` | không | `now()` |  |

**Ràng buộc**

- `blocks_not_self`: `CHECK ((blocker_id <> blocked_id))`

**Chỉ mục**

- `blocks_blocked_idx`: `USING btree (blocked_id)`

### notifications

Thông báo gửi cho người dùng; `dedupe_key` chống gửi trùng khi việc nền chạy lại.

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | không | `gen_random_uuid()` | PK |
| `user_id` | `uuid` | không |  | FK → users.id |
| `type` | `text` | không |  | theo danh mục sự kiện (D4) |
| `payload` | `jsonb` | không | `'{}'::jsonb` |  |
| `channel` | `text` | không |  | push \| sms \| email \| in_app |
| `dedupe_key` | `text` | có |  |  |
| `sent_at` | `timestamp with time zone` | có |  |  |
| `read_at` | `timestamp with time zone` | có |  |  |
| `created_at` | `timestamp with time zone` | không | `now()` |  |

**Chỉ mục**

- `notifications_dedupe_key`: `UNIQUE USING btree (user_id, dedupe_key) WHERE (dedupe_key IS NOT NULL)`
- `notifications_user_idx`: `USING btree (user_id, created_at DESC)`

### push_devices

Token thiết bị FCM (iOS/Android) để gửi thông báo đẩy; thu hồi bằng `revoked_at` khi đăng xuất hoặc token hết hạn.

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | không | `gen_random_uuid()` | PK |
| `user_id` | `uuid` | không |  | FK → users.id |
| `token` | `text` | không |  |  |
| `platform` | `text` | không |  |  |
| `created_at` | `timestamp with time zone` | không | `now()` |  |
| `updated_at` | `timestamp with time zone` | không | `now()` |  |
| `revoked_at` | `timestamp with time zone` | có |  |  |

**Ràng buộc**

- `push_devices_platform_check`: `CHECK ((platform = ANY (ARRAY['ios'::text, 'android'::text])))`

**Chỉ mục**

- `push_devices_token_key`: `UNIQUE USING btree (token)`
- `push_devices_user_active_idx`: `USING btree (user_id) WHERE (revoked_at IS NULL)`

**Trigger**: `push_devices_set_updated_at`

### deletion_requests

Yêu cầu xoá tài khoản, hạn xử lý đúng 7 ngày (NFR-02).

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | không | `gen_random_uuid()` | PK |
| `user_id` | `uuid` | không |  | FK → users.id |
| `received_at` | `timestamp with time zone` | không | `now()` |  |
| `due_at` | `timestamp with time zone` | không |  | received_at + 7 ngày (NFR-02) |
| `handled_by` | `uuid` | có |  | FK → users.id |
| `result` | `text` | có |  | anonymized \| rejected |

**Ràng buộc**

- `deletion_requests_due`: `CHECK ((due_at = (received_at + '7 days'::interval)))`

**Chỉ mục**

- `deletion_requests_pending_idx`: `USING btree (due_at) WHERE (result IS NULL)`

### system_settings

Cấu hình hệ thống dạng khoá/giá trị (GET /settings/flight-rules).

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `key` | `text` | không |  | PK |
| `value` | `jsonb` | không |  |  |
| `updated_at` | `timestamp with time zone` | không | `now()` |  |
| `updated_by` | `uuid` | có |  | FK → users.id |

**Trigger**: `system_settings_set_updated_at`

**Dữ liệu khởi tạo**

```json
[
  {
    "key": "flight.default_recruit_deadline_hours_before",
    "value": 12
  },
  {
    "key": "flight.important_change_minutes",
    "value": 60
  },
  {
    "key": "flight.min_lead_time_hours",
    "value": 2
  }
]
```

### events

Hộp thư sự kiện (outbox) cho việc nền và thông báo.

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | không | `gen_random_uuid()` | PK |
| `type` | `text` | không |  | thực_thể.hành_động; đã phát thì không đổi tên |
| `entity_type` | `text` | không |  |  |
| `entity_id` | `uuid` | không |  |  |
| `actor_id` | `uuid` | có |  |  |
| `actor_role` | `text` | có |  |  |
| `payload` | `jsonb` | không | `'{}'::jsonb` | dùng user_id, không ghi số điện thoại (D12) |
| `occurred_at` | `timestamp with time zone` | không | `now()` |  |
| `processed_at` | `timestamp with time zone` | có |  |  |
| `is_test` | `boolean` | không | `false` |  |

**Chỉ mục**

- `events_type_idx`: `USING btree (type, occurred_at)`
- `events_unprocessed_idx`: `USING btree (occurred_at) WHERE (processed_at IS NULL)`

### audit_logs

Nhật ký chỉ ghi thêm, không sửa không xoá (FR-52).

| Cột | Kiểu | Null | Mặc định | Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | không | `gen_random_uuid()` | PK |
| `actor_id` | `uuid` | có |  |  |
| `action` | `text` | không |  |  |
| `target_type` | `text` | không |  |  |
| `target_id` | `uuid` | không |  |  |
| `note` | `text` | có |  | AuditEntry.note |
| `before` | `jsonb` | có |  |  |
| `after` | `jsonb` | có |  |  |
| `at` | `timestamp with time zone` | không | `now()` |  |

**Chỉ mục**

- `audit_logs_target_idx`: `USING btree (target_type, target_id, at)`

**Trigger**: `audit_logs_no_truncate`, `audit_logs_no_update`
