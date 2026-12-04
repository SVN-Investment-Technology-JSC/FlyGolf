# Đối chiếu hợp đồng API với schema (SE1)

Chuẩn chung là `openapi.yaml` và `conventions.md` trong thư mục này. Schema ở `apps/api/migrations/0001_init.sql` được viết theo đó. Khi Dataflow v4.2 khác hợp đồng API thì theo hợp đồng API.

## 1. Đã đổi so với Dataflow v4.2

| Nội dung | Dataflow | Hợp đồng API (đang dùng) |
|---|---|---|
| Đối tượng | `le_ghep`, `nhom_du`, `doan` | `single_join`, `full_group`, `team` |
| Vai trò admin | `admin_quan_tri`, `admin_van_hanh` | `admin_manager`, `admin_operator` |
| Tình trạng sân | `open`, `limited`, `closed` | `active`, `limited`, `closed` |
| Nguồn xác nhận | `partner_portal`, `admin_manual` | `partner`, `admin_external` |
| Rút sau Confirmed (A13) | cờ `below_min_flag` | `confirmed → recruiting`, báo sân. Bỏ cột `below_min_flag` |
| Sửa điểm danh (A12) | giữ ghi nhận đầu | sửa được 7 ngày kể từ lần ghi đầu. `flights.completed_by/at` đổi tên thành `attendance_recorded_by/at` |
| Số người tối thiểu | `min_players >= 1` | `capacity` và `min_players` >= 2 |
| Khung giờ nhận yêu cầu | theo từng ngày (`published_slots`) | lặp theo thứ trong tuần (`course_time_windows`, `kind = intake`) |
| Xác minh đối tác | `partner_accounts.verify_status` theo người | `partner_claims.status` theo cặp (người, sân) |
| Số người đi cùng | `flights.companions_count` | không có trong API, bỏ. Khách không có tài khoản dùng `flight_members.guest_name` |
| Yêu cầu sân | `slots` jsonb, `player_count` | `requested_tee_time`; số người lấy từ Flight |
| Chính sách đối tượng | `segment_policies.ref_price` jsonb | `audience_configs.reference_price_per_person_vnd` (số nguyên VNĐ) kèm `source`, `updated_at` |
| Sân đã kết nối đối tác | cột `courses.is_partner_connected` | suy ra từ `course_permissions` còn hiệu lực (`partnerVerified`), không lưu để tránh lệch |

## 2. Quyết định thiết kế cho các mục hợp đồng còn mở

Các mục này là đề xuất của SE1, cần PO xác nhận. Đổi quyết định chỉ phải sửa một migration vì dự án chưa triển khai.

1. **Thu hồi xác nhận (`revoke`):** yêu cầu sân về `cancelled`, ghi thêm `revoked_by`, `revoked_at`, `revoke_reason`. Vì không còn là yêu cầu hoạt động nên Host gửi yêu cầu mới được. Không thêm trạng thái mới, nên enum `CourseRequestStatus` giữ nguyên.
2. **Một yêu cầu hoạt động cho mỗi Flight** (chỉ mục duy nhất theo `flight_id`), thay cho theo `(flight_id, schedule_version)`. Khớp với "gửi lại khi đã có trả 409 `INVALID_STATE`".
3. **Xác minh đối tác:** trạng thái nằm ở `partner_claims`. Duyệt thì tạo `course_permissions` (có `claim_id`) trong cùng transaction.
4. **Đơn `requested` còn chờ khi Flight chuyển `confirmed` (Q9):** tự `declined`, báo người xin, giống `close-recruitment`. Đây là logic ứng dụng, không cần cột mới.
5. **Host đồng ý chia sẻ số điện thoại (Q4):** `course_requests.host_phone_consent_at NOT NULL`, nên không gửi được yêu cầu nếu thiếu đồng ý.

## 3. Endpoint, bảng và điểm cần khoá

| Endpoint | Bảng chính | Lưu ý |
|---|---|---|
| `GET /areas`, `/courses`, `/courses/{id}` | `areas`, `courses`, `course_photos`, `course_time_windows`, `course_notices`, `audience_configs` | Chỉ `status = published`. Tìm tên bằng `lower(f_unaccent(name))`. Thiếu cấu hình đối tượng thì trả dòng mặc định `course_id IS NULL` (`source = platform_default`). `priceFromVnd` = giá thấp nhất trong các `audience_configs` của sân |
| `GET /flight-purposes`, `GET /settings/flight-rules` | `flight_purposes`, `system_settings` | Khoá `flight.min_lead_time_hours`, `flight.default_recruit_deadline_hours_before` |
| `GET /flights` | `flights`, `flight_members`, `blocks` | Chỉ mục `flights_list_idx`. `openSlots` = `capacity` trừ số thành viên `accepted`. Lọc chặn hai chiều (BR-14) |
| `POST /flights` | `flights`, `flight_members`, `idempotency_keys` | Một transaction: kiểm key, tạo Flight, thêm Host (`is_host`, `accepted`). Hash nội dung request lưu ở `request_hash` |
| `POST …/join-requests` | `flight_members` | `FOR UPDATE` trên dòng Flight. Thứ tự lỗi: `RECRUITMENT_CLOSED` trước `FLIGHT_FULL`. Trùng đơn hoạt động bị chỉ mục `flight_members_active_key` chặn, bắt `23505` đổi thành `ALREADY_REQUESTED` |
| `POST …/members/{id}/accept` | `flight_members`, `flights` | `FOR UPDATE` trên Flight rồi đếm `accepted` để không vượt `capacity` (BR-04, NFR-08). Đủ `min_players` thì `ready`; đã có xác nhận sân thì `confirmed` |
| `POST …/withdraw` | `flight_members`, `flights` | Dưới `min_players`: `ready → recruiting` hoặc `confirmed → recruiting` kèm báo sân |
| `POST …/attendance` | `flight_members`, `flights`, `audit_logs` | Lần đầu đặt `attendance_recorded_at`; gọi lại chỉ trong 7 ngày kể từ mốc này |
| `PATCH /flights/{id}` | `flights` | Khoá lạc quan bằng `row_version`. Đổi giờ hoặc sân thì tăng `schedule_version`, huỷ yêu cầu sân, xoá `confirmed_schedule_version` của thành viên |
| `/me/trips` | `flights`, `flight_members` | `needsAction` tính khi đọc; `reconfirm_change` khi `confirmed_schedule_version` nhỏ hơn `schedule_version` |
| `/flights/{id}/course-request*`, `/partner/course-requests*` | `course_requests`, `course_permissions` | Đối tác chỉ thấy sân có quyền hiệu lực (BR-07). Ghi `audit_logs` khi xác nhận, từ chối, thu hồi |
| `/admin/partner-claims*` | `partner_claims`, `course_permissions`, `audit_logs` | `auditLog` của claim lấy theo `target_type = 'partner_claim'`; cột `note` có sẵn |

## 4. Hợp đồng chưa có endpoint, schema đã sẵn

Cần bổ sung vào `openapi.yaml` ở các task sau:

- Đăng nhập OTP, phiên, thu hồi phiên: `otp_challenges`, `sessions`.
- Hồ sơ golfer, đồng ý điều khoản và chia sẻ số điện thoại: `golfer_profiles`, `consents`. `phoneHiddenReason` suy ra từ `consents` (loại `phone_share`).
- Gửi yêu cầu nhận quyền sân của đối tác (`POST /partner-claims`): `partner_claims`.
- Admin tạo và sửa sân, nhập danh bạ, cấu hình đối tượng (Q8, T12): `courses`, `audience_configs`.
- Đối tác cập nhật giá, tình trạng, khung giờ nhận yêu cầu: các bảng sân ở trên.
- Báo cáo, chặn, thông báo, yêu cầu xoá tài khoản: `reports`, `blocks`, `notifications`, `deletion_requests`.
- Xác nhận lại sau khi đổi giờ (`reconfirm_change`, A11) và cách Host thêm người vào nhóm đủ người (Q2).
- Việc nền: đóng hoặc huỷ Flight qua giờ chơi (A12.5), nhắc sân trả lời quá `reply_due_at`, xoá `idempotency_keys` hết hạn.
