# Quy ước API FlyGolf (đề xuất T01)

Áp dụng cho mọi endpoint trong `openapi.yaml`. Mục gắn **[chờ EP0.4.T01.Sx]** là mặc định đề xuất, chốt ở buổi khởi động; đổi thì sửa ở đây và trong `openapi.yaml`.

## 1. Chung

- Tiền tố `/api/v1`. JSON, UTF-8, tên trường `camelCase`.
- ID dạng UUID, kiểu `string`.
- Enum viết `snake_case` tiếng Anh, client dịch sang nhãn tiếng Việt (nhãn ở `packages/tokens` `statusTag`).
- Trường không có giá trị trả `null`, không bỏ trường (để type sinh ra ổn định).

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
| 403 | Không có quyền | `FORBIDDEN` |
| 404 | Không tồn tại hoặc không được xem (không phân biệt, chống dò ID) | `NOT_FOUND` |
| 409 | Xung đột trạng thái nghiệp vụ | `FLIGHT_FULL`, `ALREADY_REQUESTED`, `RECRUITMENT_CLOSED`, `INVALID_STATE` |
| 422 | Kiểm tra dữ liệu không qua | `VALIDATION_FAILED`, `OUT_OF_COURSE_LIMITS` |
| 429 | Vượt giới hạn thao tác (NFR-03) | `RATE_LIMITED` |

## 7. Xác thực và quyền

- Header `Authorization: Bearer <token>` **[chờ EP0.4.T01.S2]** (web có thể dùng cookie httpOnly).
- Mọi quyền kiểm ở server (NFR-01). Endpoint đọc danh bạ sân và danh sách Flight cũng yêu cầu đăng nhập (MVP không có khách vãng lai).
- Vai trò tài khoản: `golfer`, `partner`, `admin_manager` (Quản trị), `admin_operator` (Vận hành) (FR-53).

## 8. Vai trò theo Flight và hành động cho phép

`GET /flights/{id}` trả:

- `viewer.role`: `host`, `member` (đã duyệt), `requested` (đang chờ duyệt), `none`.
- `allowedActions[]`: hành động người gọi được làm **lúc này**, server tính theo trạng thái và vai trò. Client chỉ hiện nút có trong danh sách, không tự suy luận quyền.

Giá trị `allowedActions`: `request_join`, `cancel_join_request`, `withdraw`, `accept_member`, `decline_member`, `edit`, `close_recruitment`, `cancel_flight`, `send_course_request`, `respond_course_proposal`, `record_attendance`.

## 9. Liên hệ (BR-10)

`FlightMember.phone` chỉ có giá trị khi cả hai điều kiện đúng: người xem là thành viên `accepted` (hoặc Host) của cùng Flight, và chủ số đã đồng ý chia sẻ. Các trường hợp khác trả `null` kèm `phoneHiddenReason`.

## 10. Thao tác chống lặp

- Các POST chuyển trạng thái (`accept`, `join-requests`, `course-request`, `confirm`…) **idempotent theo trạng thái**: gọi lại khi đã ở trạng thái đích trả 200 với dữ liệu hiện tại, không tạo bản ghi mới.
- `POST /flights` nhận header tuỳ chọn `Idempotency-Key` để chống tạo trùng khi mạng chập chờn.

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

Chuyển trạng thái Flight: `draft → recruiting → ready → confirmed → completed`; `cancelled` từ `recruiting`, `ready`, `confirmed`; `ready → recruiting` khi có người rút; `confirmed → ready` khi sân thu hồi xác nhận (BR-06).
