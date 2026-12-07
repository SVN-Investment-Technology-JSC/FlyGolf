# Đối chiếu hợp đồng API với schema (SE1)

Chuẩn chung là `openapi.yaml` và `conventions.md` trong thư mục này. Schema ở `apps/api/migrations/0001_init.sql` được viết theo đó. Khi Dataflow v4.2 khác hợp đồng API thì theo hợp đồng API, **trừ** những chỗ hợp đồng còn thiếu so với BRD v4.1 (số người đi cùng, rút sau Confirmed, xác nhận lại lịch): các chỗ đó theo BRD và Workflow, và đề nghị sửa hợp đồng ở [change-requests.md](change-requests.md).

## 1. Đã đổi so với Dataflow v4.2

| Nội dung | Dataflow | Hợp đồng API (đang dùng) |
|---|---|---|
| Đối tượng | `le_ghep`, `nhom_du`, `doan` | `single_join`, `full_group`, `team` |
| Vai trò admin | `admin_quan_tri`, `admin_van_hanh` | `admin_manager`, `admin_operator` |
| Vai trò tài khoản | Một vai trò mỗi người (`users.role`) | Nhiều vai trò: `users.roles text[]`, API trả `roles[]` (PO 07/12/2026; migration `0002`) |
| Tình trạng sân | `open`, `limited`, `closed` | `active`, `limited`, `closed` |
| Nguồn xác nhận | `partner_portal`, `admin_manual` | `partner`, `admin_external` |
| Rút sau Confirmed (A13) | cờ `below_min_flag` | **PO chốt 04/12/2026:** giữ `confirmed` + cờ `below_min_flag`, không nhận thêm người; Host quyết định mở tuyển lại (nhả giờ sân, `confirmed → recruiting`) hoặc huỷ. Hợp đồng API (`confirmed → recruiting` ngay khi rút) cần sửa theo |
| Sửa điểm danh (A12) | giữ ghi nhận đầu | sửa được 7 ngày kể từ lần ghi đầu. `flights.completed_by/at` đổi tên thành `attendance_recorded_by/at` |
| Số người tối thiểu | `min_players >= 1` | `capacity` và `min_players` >= 2 |
| Khung giờ nhận yêu cầu | theo từng ngày (`published_slots`) | lặp theo thứ trong tuần (`course_time_windows`, `kind = intake`) |
| Xác minh đối tác | `partner_accounts.verify_status` theo người | `partner_claims.status` theo cặp (người, sân) |
| Số người đi cùng | `flights.companions_count` | giữ `companions_count` (WF-02B, BR-02); API cần thêm `companionsCount`. `guest_name` ở thành viên chừa cho WF-14 |
| Yêu cầu sân | `slots` jsonb, `player_count` | `requested_tee_time`; giữ `player_count` (số người lúc gửi, gồm người đi cùng), bỏ `slots` |
| Chính sách đối tượng | `segment_policies.ref_price` jsonb | `audience_configs.reference_price_per_person_vnd` (số nguyên VNĐ) kèm `source`, `updated_at` |
| Sân đã kết nối đối tác | cột `courses.is_partner_connected` | suy ra từ `course_permissions` còn hiệu lực (`partnerVerified`), không lưu để tránh lệch |

## 2. Quyết định thiết kế cho các mục hợp đồng còn mở

Các mục này là đề xuất của SE1, cần PO xác nhận. Đổi quyết định chỉ phải sửa một migration vì dự án chưa triển khai.

1. **Thu hồi xác nhận (`revoke`):** yêu cầu sân về `cancelled`, ghi thêm `revoked_by`, `revoked_at`, `revoke_reason`. Vì không còn là yêu cầu hoạt động nên Host gửi yêu cầu mới được. Không thêm trạng thái mới, nên enum `CourseRequestStatus` giữ nguyên.
2. **Một yêu cầu hoạt động cho mỗi Flight** (chỉ mục duy nhất theo `flight_id`), thay cho theo `(flight_id, schedule_version)`. Khớp với "gửi lại khi đã có trả 409 `INVALID_STATE`".
3. **Xác minh đối tác:** trạng thái nằm ở `partner_claims`. Duyệt thì tạo `course_permissions` (có `claim_id`) trong cùng transaction.
4. **Rút sau Confirmed (PO chốt 04/12/2026):** sân đang giữ giờ cho nhóm thì không tuyển; mở tuyển thì không giữ giờ nữa; quyền quyết định thuộc Host. Cụ thể:
   - Thành viên rút làm `accepted + companions_count` dưới `min_players`: Flight vẫn `confirmed`, `below_min_flag = true`, báo Host và báo sân. Còn đủ thì không đổi gì.
   - Flight `confirmed` không nhận thêm người (`join-requests` trả 409 `RECRUITMENT_CLOSED`), kể cả khi cờ bật.
   - Host **mở tuyển lại** (thao tác mới `reopen_recruitment`): Flight `confirmed → recruiting`, tắt `below_min_flag`, yêu cầu sân `confirmed → cancelled` (ghi `revoked_by` là Host), báo sân. Host muốn giữ giờ thì không làm gì; muốn bỏ thì **huỷ Flight** (kéo theo huỷ yêu cầu sân).
   - CHECK `flights_below_min_confirmed` bắt buộc tắt cờ khi rời `confirmed`.
5. **Đơn `requested` còn chờ khi Flight chuyển `confirmed` (Q9):** tự `declined`, báo người xin, giống `close-recruitment`. Đây là logic ứng dụng, không cần cột mới.
6. **Host đồng ý chia sẻ số điện thoại (Q4):** `course_requests.host_phone_consent_at NOT NULL`, nên không gửi được yêu cầu nếu thiếu đồng ý.

## 3. Endpoint, bảng và điểm cần khoá

| Endpoint | Bảng chính | Lưu ý |
|---|---|---|
| `GET /areas`, `/courses`, `/courses/{id}` | `areas`, `courses`, `course_photos`, `course_time_windows`, `course_notices`, `audience_configs` | Chỉ `status = published`. Tìm tên bằng `lower(f_unaccent(name))`. Thiếu cấu hình đối tượng thì trả dòng mặc định `course_id IS NULL` (`source = platform_default`). `priceFromVnd` = giá thấp nhất trong các `audience_configs` của sân |
| `GET /flight-purposes`, `GET /settings/flight-rules` | `flight_purposes`, `system_settings` | Khoá `flight.min_lead_time_hours`, `flight.default_recruit_deadline_hours_before` |
| `GET /flights` | `flights`, `flight_members`, `blocks` | Chỉ mục `flights_list_idx`. `openSlots` = `capacity` − số thành viên `accepted` − `companions_count`. Lọc chặn hai chiều (BR-14) |
| `POST /flights` | `flights`, `flight_members`, `idempotency_keys` | Một transaction: kiểm key, tạo Flight, thêm Host (`is_host`, `accepted`). Hash nội dung request lưu ở `request_hash` |
| `POST …/join-requests` | `flight_members` | `FOR UPDATE` trên dòng Flight. Thứ tự lỗi: `RECRUITMENT_CLOSED` trước `FLIGHT_FULL`. Trùng đơn hoạt động bị chỉ mục `flight_members_active_key` chặn, bắt `23505` đổi thành `ALREADY_REQUESTED` |
| `POST …/members/{id}/accept` | `flight_members`, `flights` | `FOR UPDATE` trên Flight rồi đếm `accepted` để không vượt `capacity` (BR-04, NFR-08). Đủ `min_players` thì `ready`; đã có xác nhận sân thì `confirmed` |
| `POST …/withdraw` | `flight_members`, `flights` | Dưới `min_players`: `ready → recruiting`; `confirmed` giữ nguyên và bật `below_min_flag`, báo Host và sân |
| `POST …/reopen-recruitment` (đề nghị thêm) | `flights`, `course_requests` | Host, chỉ khi `confirmed`. Cùng transaction: Flight về `recruiting`, tắt cờ, huỷ yêu cầu sân, báo sân |
| `POST …/attendance` | `flight_members`, `flights`, `audit_logs` | Chỉ Flight `confirmed` (Workflow: Confirmed → Completed). Lần đầu đặt `attendance_recorded_at`; gọi lại chỉ trong 7 ngày kể từ mốc này, danh sách phải gồm mọi thành viên `accepted`, `attended`, `no_show`. Mọi người `no_show` thì đặt `nobody_played_flag` |
| `PATCH /flights/{id}` | `flights` | Khoá lạc quan: client gửi `rowVersion` đã đọc, `UPDATE … WHERE row_version = $n`, không khớp thì 409. Đổi sân, ngày hoặc giờ lệch quá `flight.important_change_minutes` thì tăng `schedule_version`, huỷ yêu cầu sân, xoá `confirmed_schedule_version` của thành viên (về NULL) |
| `/me/trips`, `POST …/reconfirm` (đề nghị thêm) | `flights`, `flight_members` | `needsAction = reconfirm_change` khi `confirmed_schedule_version IS DISTINCT FROM schedule_version`. **Không dùng `<`**: NULL (chưa xác nhận) cho kết quả NULL và bị bỏ sót. Số người tính vào tối thiểu chỉ gồm người đã xác nhận phiên bản hiện tại. Thao tác xác nhận lại gửi kèm `scheduleVersion`, lệch phiên bản thì 409 |
| `/flights/{id}/course-request*`, `/partner/course-requests*` | `course_requests`, `course_permissions` | Đối tác chỉ thấy sân có quyền hiệu lực (BR-07). Ghi `audit_logs` khi xác nhận, từ chối, thu hồi |
| `/admin/partner-claims*` | `partner_claims`, `course_permissions`, `audit_logs` | `auditLog` của claim lấy theo `target_type = 'partner_claim'`; cột `note` có sẵn |

## 4. Hợp đồng chưa có endpoint, schema đã sẵn

Cần bổ sung vào `openapi.yaml` ở các task sau:

- ~~Đăng nhập OTP, phiên, thu hồi phiên~~: đã có từ T06 (`/auth/otp/request`, `/auth/otp/verify`, `/auth/refresh`, `/auth/logout`, `/me`) trên `otp_challenges`, `sessions`, `users.roles`. Xem `docs/decisions/0003-se1-phien-dang-nhap-web.md`.
- Hồ sơ golfer, đồng ý điều khoản và chia sẻ số điện thoại: `golfer_profiles`, `consents`. `phoneHiddenReason` suy ra từ `consents` (loại `phone_share`).
- Gửi yêu cầu nhận quyền sân của đối tác (`POST /partner-claims`): `partner_claims`.
- Admin tạo và sửa sân, nhập danh bạ, cấu hình đối tượng (Q8, T12): `courses`, `audience_configs`.
- Đối tác cập nhật giá, tình trạng, khung giờ nhận yêu cầu: các bảng sân ở trên.
- Báo cáo, chặn, thông báo, yêu cầu xoá tài khoản: `reports`, `blocks`, `notifications`, `deletion_requests`.
- Admin ghi nhận xác nhận ngoài app (FR-41, `confirmed_via = admin_external`).
- Xác nhận lại sau khi đổi giờ (`reconfirm_change`, A11), mở tuyển lại sau Confirmed, và cách Host thêm người vào nhóm đủ người (Q2). Xem [change-requests.md](change-requests.md).
- Việc nền: đóng hoặc huỷ Flight qua giờ chơi (A12.5), nhắc sân trả lời quá `reply_due_at`, xoá `idempotency_keys` hết hạn.
