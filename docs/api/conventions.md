# Quy ước API FlyGolf (đề xuất T01)

Áp dụng cho mọi endpoint trong `openapi.yaml`. Mục gắn **[chờ EP0.4.T01.Sx]** là mặc định đề xuất, chốt ở buổi khởi động; đổi thì sửa ở đây và trong `openapi.yaml`.

## 1. Chung

- Tiền tố `/api/v1`. JSON, UTF-8, tên trường `camelCase`.
- ID dạng UUID, kiểu `string`.
- Enum viết `snake_case` tiếng Anh, client dịch sang nhãn tiếng Việt (nhãn ở `packages/tokens` `statusTag`).
- Trường không có giá trị trả `null`, không bỏ trường (để type sinh ra ổn định).
- Giá trị cần bổ sung về sau (ví dụ mục đích chơi `purpose`) là **danh mục cấu hình**, không viết cứng thành enum: lấy qua endpoint danh mục (`GET /flight-purposes`), nhãn tiếng Việt do API trả.

## 2. Thời gian **[chờ EP0.4.T01.S5]**

- Thời điểm: ISO 8601 có offset, ví dụ `2026-12-20T06:30:00+07:00`. Server lưu UTC, trả theo `Asia/Ho_Chi_Minh`.
- Ngày không có giờ (bộ lọc, ngày chơi): `YYYY-MM-DD`, hiểu theo `Asia/Ho_Chi_Minh`.
- Giờ trong ngày (giờ hoạt động): `HH:mm`.

## 3. Tiền **[chờ EP0.4.T01.S5]**

- Số nguyên VNĐ, tên trường kết thúc bằng `Vnd`, ví dụ `referencePricePerPersonVnd: 2500000`.
- Chỉ là **giá tham khảo** (BR-09). Không có trường giao dịch, cọc, phí hay hoàn tiền (BR-11).

## 4. Nguồn và thời điểm cập nhật (BR-09)

Mọi dữ liệu giá và tình trạng sân đi kèm:

- `...UpdatedAt`: thời điểm cập nhật (app hiện "Cập nhật lúc").
- `...Source`: `partner` (đối tác sân cập nhật), `admin` (FlyGolf nhập), `directory` (danh bạ nhập bằng script), `platform_default` (sân chưa cấu hình, dùng mặc định nền tảng; app ghi "Mặc định của FlyGolf").

## 5. Phân trang và lọc **[chờ EP0.4.T01.S5]**

- Query `page` (từ 1) và `pageSize` (mặc định 20, tối đa 50).
- Response: `{ "items": [...], "page": 1, "pageSize": 20, "total": 57 }`.
- Lọc bằng query string; bỏ trống nghĩa là không lọc.

## 6. Lỗi **[chờ EP0.4.T01.S3]**

```json
{ "code": "FLIGHT_FULL", "message": "Flight đã đủ người.", "details": null }
```

- `code`: mã ổn định, client dùng để chọn thông báo và hành động. Danh sách ở `components.schemas.ErrorCode`.
- `message`: tiếng Việt có dấu, dùng khi client chưa biết `code`.
- `details`: tuỳ chọn. Với `VALIDATION_FAILED` là `{ "fields": [{ "field": "capacity", "code": "MAX", "message": "Tối đa 4 người" }] }`.

| HTTP | Khi nào | Ví dụ `code` |
|---|---|---|
| 400 | Sai định dạng request | `BAD_REQUEST` |
| 401 | Chưa đăng nhập, token hết hạn | `UNAUTHENTICATED` |
| 403 | Không có quyền; sai `X-CSRF-Token` khi dùng cookie | `FORBIDDEN` |
| 404 | Không tồn tại hoặc không được xem (không phân biệt, chống dò ID) | `NOT_FOUND` |
| 409 | Xung đột trạng thái nghiệp vụ | `FLIGHT_FULL`, `ALREADY_REQUESTED`, `HOST_CANNOT_JOIN`, `RECRUITMENT_CLOSED`, `COURSE_UNAVAILABLE`, `INVALID_STATE`, `STALE_VERSION` |
| 422 | Kiểm tra dữ liệu không qua | `VALIDATION_FAILED`, `OUT_OF_COURSE_LIMITS` |
| 429 | Vượt giới hạn thao tác (NFR-03) | `RATE_LIMITED` |
| 500 | Lỗi hệ thống | `INTERNAL_ERROR` |

Quy tắc áp dụng:

- **409 và 422:** 409 là yêu cầu đúng nhưng trạng thái hiện tại không cho phép (đủ người, quá hạn, sân đóng). 422 là dữ liệu gửi lên sai (số người vượt giới hạn, giờ chơi quá sát, `capacity` nhỏ hơn số người đã duyệt).
- **403 và 404:** người không thấy được tài nguyên (bị chặn, không liên quan) nhận 404. Người thấy được nhưng không có quyền thao tác (thành viên bấm việc của Host) nhận 403.
- **`INVALID_STATE`** kèm `details.currentStatus` (trạng thái hiện tại) để client làm mới màn hình.
- **Giờ chơi quá sát:** `VALIDATION_FAILED` với `details.fields` (`field: teeTime`, `code: TOO_SOON`). `capacity` nhỏ hơn số người đã duyệt: `field: capacity`, `code: MIN`. Không thêm mã lỗi riêng.
- **Thứ tự kiểm khi nhiều lỗi cùng đúng:** `RECRUITMENT_CLOSED` trước `FLIGHT_FULL`.

## 7. Xác thực và quyền

Chi tiết quyết định: `docs/decisions/0003-se1-phien-dang-nhap-web.md`.

- **Mobile:** `Authorization: Bearer <access token>`; refresh token lưu trong kho bảo mật của máy (Keychain trên iOS, Keystore trên Android; app Flutter dùng `flutter_secure_storage`, 0006). Access khoảng 30 phút, refresh khoảng 30 ngày, xoay vòng (dùng lại token cũ trả 401).
- **Web (Portal, Admin):** cookie do API đặt, web không tự đặt. Bốn cookie, đều `SameSite=Lax`: `fg_session` (access, httpOnly), `fg_refresh` (httpOnly, `Path=/api/v1/auth`), `fg_csrf` và `fg_session_exp` (JS đọc được). `Secure` theo biến `AUTH_COOKIE_SECURE`, mặc định bật ở production.
- **CSRF (web):** `POST /auth/refresh` và `POST /auth/logout` bắt buộc header `X-CSRF-Token` bằng giá trị cookie `fg_csrf`; thiếu hoặc sai trả 403 `FORBIDDEN`. Request dùng Bearer được miễn. Các POST đổi dữ liệu khác dựa vào `SameSite=Lax` và API kiểm `Origin`.
- **Phiên:** `GET /me` không tự làm mới. Nhận 401 thì gọi `POST /auth/refresh`; thất bại mới chuyển về đăng nhập. Đăng xuất `POST /auth/logout` trả 204, idempotent, xóa cả bốn cookie.
- Có cả Bearer và cookie thì ưu tiên Bearer.
- Mọi quyền kiểm ở server (NFR-01). Endpoint đọc danh bạ sân và danh sách Flight cũng yêu cầu đăng nhập (MVP không có khách vãng lai).
- **Vai trò tài khoản:** `golfer`, `partner`, `admin_manager` (Quản trị), `admin_operator` (Vận hành) (FR-53). Một tài khoản có thể có **nhiều vai trò** (ví dụ `golfer` và `partner`); Quản trị và Vận hành loại trừ nhau. `GET /me` trả `roles[]`. Vai trò đọc từ DB ở mỗi request, không nằm trong token: thêm hay bớt vai trò có hiệu lực ngay, không cần đăng nhập lại hay làm mới token.
- **Khu vực web theo vai trò:** `/portal/*` cho `partner` (gọi `/partner/*`); `/admin/*` cho `admin_manager` và `admin_operator` (gọi `/admin/*`). `golfer` không vào web. `partner` chưa được cấp quyền sân nào vẫn vào `/portal` để gửi yêu cầu nhận quyền. Quyền từng sân do API kiểm bằng quyền sân còn hiệu lực: sai vai trò hoặc sân không được cấp trả 403.

## 8. Vai trò theo Flight và hành động cho phép

`GET /flights/{id}` trả:

- `viewer.role`: `host`, `member` (đã duyệt), `requested` (đang chờ duyệt), `none`.
- `allowedActions[]`: hành động người gọi được làm **lúc này**, server tính theo trạng thái và vai trò. Client chỉ hiện nút có trong danh sách, không tự suy luận quyền.

Giá trị `allowedActions`: `request_join`, `cancel_join_request`, `withdraw`, `accept_member`, `decline_member`, `edit`, `close_recruitment`, `cancel_flight`, `send_course_request`, `respond_course_proposal`, `record_attendance`.

## 9. Liên hệ (BR-10)

`FlightMember.phone` chỉ có giá trị khi cả hai điều kiện đúng: người xem là thành viên `accepted` (hoặc Host) của cùng Flight, và chủ số đã đồng ý chia sẻ. Các trường hợp khác trả `null` kèm `phoneHiddenReason`.

## 10. Thao tác chống lặp

- Các POST chuyển trạng thái (`accept`, `decline`, `confirm`…) **idempotent theo trạng thái**: gọi lại khi đã ở trạng thái đích trả 200 với dữ liệu hiện tại, không tạo bản ghi mới.
- Ngoại lệ có chủ đích: `join-requests` gọi lại trả 409 `ALREADY_REQUESTED` (BR-03); `course-request` gửi lại khi đã có yêu cầu hoạt động trả 409 `INVALID_STATE`. Cả hai để người dùng thấy thông báo rõ.
- `POST /flights` nhận header tuỳ chọn `Idempotency-Key` để chống tạo trùng khi mạng chập chờn. Key gắn theo người gọi; cùng key mà nội dung khác trả 422. App tạo key khi mở form, giữ qua các lần thử lại, tạo key mới sau khi thành công.

## 11. Enum trạng thái (BRD v4 mục 4)

| Đối tượng | Giá trị |
|---|---|
| `FlightStatus` | `draft`, `recruiting`, `ready`, `confirmed`, `completed`, `cancelled` |
| `MemberStatus` | `requested`, `accepted`, `declined`, `withdrawn`, `attended`, `no_show` |
| `CourseRequestStatus` | `pending`, `confirmed`, `rejected`, `change_requested`, `cancelled` |
| `CoursePublishStatus` | `draft`, `published`, `hidden` (golfer chỉ thấy `published`) |
| `CourseOperatingStatus` | `active`, `limited`, `closed` |
| `PartnerVerificationStatus` | `pending`, `verified`, `rejected` |
| `Audience` | `single_join` (lẻ ghép flight), `full_group` (nhóm đủ người), `team` (đoàn, P1) |

Chuyển trạng thái Flight: `draft → recruiting → ready → confirmed → completed`; `cancelled` từ `recruiting`, `ready`, `confirmed`; `ready → recruiting` khi có người rút làm dưới `minPlayers`; rút khi `confirmed` làm dưới `minPlayers` thì giữ `confirmed` và bật cờ `belowMinimum` (Host mở tuyển lại qua `reopen-recruitment`: `confirmed → recruiting`, nhả giờ sân, báo sân và thành viên); còn đủ `minPlayers` thì giữ nguyên trạng thái; `confirmed → ready` khi sân thu hồi xác nhận mà còn đủ người, ngược lại `confirmed → recruiting` (BR-06).

## 12. Giá trị cấu hình động

Không viết cứng trong code; client đọc qua API:

| Giá trị | Mặc định | Lấy ở |
|---|---|---|
| `minLeadTimeHours`: giờ chơi tối thiểu sau hiện tại | 2 | `GET /settings/flight-rules` |
| `defaultRecruitDeadlineHoursBefore`: hạn tuyển mặc định, lùi từ giờ chơi | 12 | `GET /settings/flight-rules` |
| Danh mục mục đích chơi (`purpose`) | `social`, `practice`, `competitive` | `GET /flight-purposes` |
