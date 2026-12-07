# Đề nghị sửa hợp đồng API (SE1 gửi SE2, T01)

Nguồn: đối chiếu schema với BRD v4.1, Workflow 4.1, Dataflow 4.2 và nhận xét rà soát độc lập (04/12/2026). `openapi.yaml` là hợp đồng chung nên SE1 không tự sửa; các mục dưới đây cần thống nhất rồi sửa trong cùng PR với code.
Schema (`0001_init.sql`) đã sẵn sàng cho tất cả mục.

## Quyết định của PO (04/12/2026)

Rút sau Confirmed (A13): sân đang giữ giờ cho nhóm thì không tuyển; mở tuyển thì không giữ giờ nữa; quyền quyết định thuộc Host. Thay thế dòng A13 trong `review-notes.md` và đường `confirmed → recruiting` khi rút trong `conventions.md` mục 11.

## Cần sửa

| # | Chỗ sửa | Nội dung |
|---|---|---|
| 1 | `conventions.md` mục 11, `POST …/withdraw` | Rút sau `confirmed`: Flight giữ `confirmed`; dưới `minPlayers` thì bật `belowMinimum`, báo Host và sân. Bỏ `confirmed → recruiting` tự động |
| 2 | Endpoint mới `POST /flights/{id}/reopen-recruitment` | Host, Flight `confirmed`. Về `recruiting`, huỷ yêu cầu sân đang `confirmed`, báo sân và thành viên. Thêm `reopen_recruitment` vào `FlightAction`. Muốn bỏ giờ thì dùng `cancel` hiện có |
| 3 | `FlightSummary`, `FlightDetail` | Thêm `companionsCount` và `belowMinimum` (boolean). Định nghĩa `openSlots = capacity − acceptedCount − companionsCount`; `acceptedCount` chỉ đếm thành viên, `occupiedCount` (= `acceptedCount + companionsCount`) dùng cho ngưỡng đủ người |
| 4 | `CreateFlightInput`, `UpdateFlightInput` | Thêm `companionsCount` (≥ 0, < `capacity`), chỉ nhận với `audience = full_group` (WF-02B). Nhóm đủ người không mở tuyển công khai |
| 5 | `POST /flights/{id}/reconfirm` mới | Thành viên xác nhận lại sau đổi lịch quan trọng, body `{ scheduleVersion }`; lệch phiên bản thì 409 `INVALID_STATE`. `FlightDetail` thêm `scheduleVersion`; `FlightMember` thêm `confirmedScheduleVersion`. Thêm `reconfirm_change` vào `FlightAction`. Ngưỡng "lệch quá 60 phút" là cấu hình `flight.important_change_minutes`, thêm vào `GET /settings/flight-rules` |
| 6 | `PATCH /flights/{id}` | Nhận `rowVersion` đã đọc (hoặc `If-Match`); `FlightDetail` trả `rowVersion`. Không khớp: 409, thêm mã lỗi `STALE_VERSION` vào `ErrorCode` (Dataflow D9) |
| 7 | `POST …/course-request` | Body thêm `hostPhoneConsent: true` (bắt buộc, Q4); server ghi thời điểm. `CourseRequestBrief` và `PartnerCourseRequest` thêm `playerCount` (số người lúc gửi). Portal hiện số lúc gửi và số hiện tại |
| 8 | `POST …/attendance` | (a) Chỉ Flight `confirmed` (Workflow: Confirmed → Completed), bỏ `ready`. (b) Khi sửa trong 7 ngày, danh sách gồm mọi thành viên `accepted`, `attended`, `no_show`. (c) `FlightDetail` thêm `nobodyPlayed`: mọi người `no_show` vẫn `completed`, không tính chỉ số Chơi thực tế |
| 9 | Endpoint đối tác nhận quyền | `POST /partner-claims` (FR-30) cho đối tác nộp yêu cầu |
| 10 | Endpoint admin | Ghi nhận xác nhận ngoài app cho yêu cầu sân của sân chưa có đối tác (FR-41, `confirmedVia = admin_external`) |
| 11 | `POST …/close-recruitment` | BRD v4.1 BR-05: ghi điều kiện Host chỉ đóng tuyển khi đã đủ tối thiểu (SE2 xác nhận lại với BRD) |
| 12 | `review-notes.md` đầu trang | Còn ghi "chưa rà soát" dù A1–A13 đã đánh dấu; ghi ngày, người dự, kết quả |

## Giữ nguyên, có ghi chú

- `Audience` là enum cố định ở API cho MVP; DB không CHECK danh sách đối tượng nên thêm đối tượng bằng cấu hình sau này không cần đổi bảng (FR-32, BR-13).
- Chỉ Host ghi nhận điểm danh ở MVP (A12.4); BR-12 cho phép cả sân, DB đã lưu `attendance_by` nên mở rộng sau không đổi schema.
