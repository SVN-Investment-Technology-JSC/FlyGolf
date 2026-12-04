# Rà soát hợp đồng API T01 với SE1

- **Tài liệu rà soát:** `docs/api/openapi.yaml` (0.1.0-t01), `docs/api/conventions.md`, `docs/wireframes/`
- **Nhánh:** `docs/t01-wireframes-api-contract`
- **Điều kiện xong (EP0.5.T01):** hợp đồng API cho sân và Flight đã thống nhất.
- **Trạng thái:** chưa rà soát. SE2 đã soạn sẵn, chờ buổi rà soát với SE1.

## 1. Cần SE1 xác nhận để chốt (sân và Flight)

Đánh dấu `[x]` khi SE1 đồng ý; ghi thay đổi ở cột ghi chú.

| # | Nội dung | Đồng ý | Ghi chú |
|---|---|---|---|
| A1 | `GET /areas`, `GET /courses`, `GET /courses/{courseId}` và schema `CourseSummary`, `CourseDetail`, `AudienceConfig` | [x] | Đồng ý. |
| A2 | Giá/tình trạng luôn kèm `...UpdatedAt` + `...Source` (`DataSource`: partner, admin, directory, platform_default) | [x] | Đồng ý. |
| A3 | Sân chưa cấu hình đối tượng: API trả cấu hình mặc định với `source = platform_default` thay vì bỏ trống | [x] | Đồng ý. Phân loại: sân đã khai báo (đối tác hoặc admin nhập) trả cấu hình thật với `source = partner` hoặc `admin`; sân chưa khai báo trả mặc định nền tảng với `source = platform_default`. API luôn trả `AudienceConfig` đầy đủ, không trả mảng rỗng. |
| A4 | `GET /flights` mặc định chỉ `recruiting`/`ready`, giờ chơi tương lai, chưa quá hạn tuyển; lọc `date`, `courseId`, `hasOpenSlots` | [x] | Đồng ý, có chỉnh: mặc định ẩn Flight đã kín chỗ (`openSlots = 0`), tức `hasOpenSlots` mặc định là `true` (đã sửa trong `openapi.yaml`). Host và thành viên vẫn xem Flight của mình ở tab Chuyến; có người rút thì Flight tự hiện lại. |
| A5 | `FlightDetail` có `viewer` và `allowedActions[]` do server tính | [x] | Đồng ý. Không đưa `allowedActions` vào `FlightSummary`: thẻ trong danh sách chỉ cần `viewerRole` và `openSlots`, thêm vào sẽ làm danh sách nặng. |
| A6 | `FlightMember.phone` + `phoneHiddenReason` theo BR-10 | [x] | Đồng ý. |
| A7 | Các POST hành động trả lại `FlightDetail` đầy đủ (client không phải gọi GET lại) | [x] | Đồng ý. Mâu thuẫn cần sửa: `conventions.md` mục 10 xếp `join-requests` vào nhóm idempotent (gọi lại trả 200), nhưng `openapi.yaml` khai báo gọi lại trả 409 `ALREADY_REQUESTED` theo BR-03. Đề xuất giữ 409 để golfer thấy thông báo rõ, và bỏ `join-requests` khỏi danh sách idempotent ở mục 10 (chỉ giữ `accept`, `decline`, `confirm`…). |
| A8 | Mã lỗi 409: `FLIGHT_FULL`, `ALREADY_REQUESTED`, `HOST_CANNOT_JOIN`, `RECRUITMENT_CLOSED`, `INVALID_STATE`; 422 `OUT_OF_COURSE_LIMITS` có `details.fields` | [x] | Đồng ý, kèm các điều chỉnh: (1) Ghi nguyên tắc vào `conventions.md`: 409 = yêu cầu đúng nhưng trạng thái hiện tại không cho phép; 422 = dữ liệu gửi lên sai. (2) Thêm `COURSE_UNAVAILABLE` (409) cho tạo Flight ở sân `closed`, thay cho `INVALID_STATE`. (3) `INVALID_STATE` kèm `details.currentStatus` để client làm mới màn hình. (4) Giờ chơi quá sát hoặc đã qua, `capacity` nhỏ hơn số người đã duyệt: dùng `VALIDATION_FAILED` với `details.fields` (ví dụ `teeTime` + `TOO_SOON`, `capacity` + `MIN`), không thêm mã riêng. (5) Khi vừa đủ người vừa quá hạn: kiểm `RECRUITMENT_CLOSED` trước `FLIGHT_FULL`. (6) Đồng bộ tài liệu: thêm `HOST_CANNOT_JOIN` vào bảng 409 và `INTERNAL_ERROR` (500) vào bảng HTTP của `conventions.md`. (7) Người không thấy Flight (bị chặn) trả 404; người thấy nhưng không có quyền (thành viên bấm việc của Host) trả 403. |
| A9 | `memberId` trong path là `FlightMember.id`, không phải user ID | [x] | Đồng ý giữ `memberId` (`FlightMember.id`). Mỗi lần xin vào là một dòng riêng để giữ lịch sử xin, rút, xin lại. DB cần: khoá chính trên `id`; chỉ mục `(flight_id, status)`; chỉ mục duy nhất có điều kiện `UNIQUE (flight_id, user_id) WHERE status IN ('requested','accepted')` để giữ BR-03. |
| A10 | `POST /flights` nhận `Idempotency-Key` | [x] | Đồng ý. Key gắn theo user; cùng key mà nội dung khác thì trả 422; app tạo key khi mở form, giữ qua các lần thử lại, tạo key mới sau khi thành công. |
| A11 | `GET /me/trips?tab=` và quy tắc chia tab; `needsAction` | [x] | Đồng ý theo đề xuất: (1) `requested` mà đã qua giờ chơi xếp vào tab `cancelled` với nhãn "Hết hạn". (2) `reconfirm_change` chưa có endpoint xác nhận lại: thêm endpoint kèm trạng thái thành viên, hoặc bỏ giá trị này khỏi MVP. (3) Thứ tự ưu tiên khi nhiều cờ: `course_change_proposed`, `reconfirm_change`, `record_attendance`; mỗi Flight một cờ. (4) Client lấy `myMemberStatus = requested` để hiện "Đang chờ duyệt" (`myRole` chỉ có `host`, `member`). (5) Thêm tổng số `needsAction` vào response để làm huy hiệu, tránh gọi cả ba tab. |
| A12 | `POST /flights/{id}/attendance` gửi cả danh sách một lần; sửa được trong 7 ngày | [x] | Đồng ý theo đề xuất: (1) Danh sách phải đủ mọi thành viên `accepted` (cả Host), thiếu hoặc thừa trả 422 `VALIDATION_FAILED` kèm `details.fields`. (2) Mô tả endpoint bổ sung Flight `completed` được sửa trong 7 ngày kể từ lần ghi đầu; quá hạn trả 409 `INVALID_STATE`. (3) Gọi trước giờ chơi trả 409 `INVALID_STATE`. (4) MVP chỉ Host ghi nhận; đường cho sân (BR-12) làm sau, `attendanceRecordedBy` đã sẵn sàng. (5) Flight còn `recruiting` khi qua giờ chơi cần việc nền tự đóng hoặc huỷ (T16). |
| A13 | Chuyển trạng thái khi rút: `confirmed → recruiting` nếu dưới tối thiểu, báo sân | [x] | Đồng ý. Cần bổ sung đường `confirmed → recruiting` vào vòng đời trạng thái ở BRD và `conventions.md` mục 11 (hiện chỉ có `ready → recruiting`). |

## 2. Câu hỏi mở (SE1 và PO)

| # | Câu hỏi | Ai trả lời | Đề xuất của SE2 | Kết quả |
|---|---|---|---|---|
| Q1 | Code-first (NestJS sinh Swagger) hay giữ `openapi.yaml` làm nguồn? | SE1 | Code-first; file này là yêu cầu, CI so khớp Swagger với file | Chốt: giữ `openapi.yaml` làm nguồn thống nhất. Code NestJS (Swagger sinh ra) phải khớp file, CI so khớp; lệch thì sửa file trong cùng PR. |
| Q2 | "Nhóm đủ người": Host thêm thành viên bằng cách nào khi MVP chưa có mời bằng link? | PO, SE1 | Vẫn cho xin vào, chỉ ẩn khỏi danh sách công khai | Hiện chỉ làm phương án "người chơi cùng gần đây" để Host chọn vào nhóm đủ người; kết bạn làm sau, cần chừa đường mở rộng. Lưu ý: BRD v4 xếp "đặt lại với bạn chơi cũ" và mời bằng link vào Sau MVP, cần PO xác nhận đưa vào phạm vi và cập nhật BRD. Chưa có endpoint trong `openapi.yaml`: cách Host thêm người (thêm thẳng hay mời) và việc đồng ý chia sẻ liên hệ (BR-10) chưa chốt. |
| Q3 | Mục đích chơi: enum `social`, `practice`, `competitive` hay chữ tự do? | PO | Enum 3 giá trị | Giá trị khởi đầu `social`, `practice`, `competitive`, nhưng quản lý dạng danh mục (dữ liệu cấu hình) để bổ sung sau, không viết cứng. Cần đổi `FlightPurpose` từ enum cứng sang mã tham chiếu danh mục và thêm endpoint lấy danh mục. Đã sửa `openapi.yaml`: thêm `GET /flight-purposes`, `FlightPurpose` thành mã tham chiếu danh mục. |
| Q4 | Đối tác có thấy số điện thoại Host không, có cần Host đồng ý khi gửi yêu cầu sân không? | PO | Có, kèm ô đồng ý khi gửi | Có: đối tác thấy số Host, Host đồng ý khi gửi yêu cầu sân. |
| Q5 | Vai trò Vận hành có được xác minh đối tác không? | PO | Có | Có. |
| Q6 | Giờ chơi tối thiểu sau hiện tại (đề xuất 2 giờ) và hạn tuyển mặc định (12 giờ trước) | PO | Như đề xuất | Giá trị mặc định 2 giờ và 12 giờ nhưng là cấu hình động, không viết cứng. Đã sửa `openapi.yaml`: thêm `GET /settings/flight-rules`. Việc hệ thống tự gửi yêu cầu sân hoặc tự khóa Flight nằm ngoài dự án hiện tại, bổ sung sau. |
| Q7 | Định dạng lỗi, phân trang, múi giờ, tiền, cách lưu token | Cả đội | Theo `conventions.md` (chờ `EP0.4.T01.S2`, `S3`, `S5`) | Theo `conventions.md`. |
| Q8 | Admin có được tự tạo sân không, hay chỉ chủ sân khai báo? | PO | Giữ luồng BRD: admin nhập danh bạ, đối tác nhận quyền trên sân có sẵn | Admin được tạo sân. Giữ nguyên luồng BRD: admin nhập sân (FR-50), đối tác gửi yêu cầu nhận quyền trên sân có sẵn, sân chưa khai báo dùng `platform_default`. Hợp đồng này chưa có endpoint tạo sân của admin; chốt cùng nhóm Admin ở T12. |
| Q9 | Flight `confirmed` còn chỗ có nhận thêm người không? | PO | Không | Không nhận thêm. Flight `confirmed` chỉ nhận người lại khi có người rút và Flight chuyển trạng thái (xuống `recruiting`). `join-requests` trên Flight `confirmed` trả 409 `RECRUITMENT_CLOSED` (mã lỗi do SE2 đề xuất, chờ SE1 xác nhận). Còn mở: các yêu cầu `requested` đang chờ khi Flight chuyển `confirmed` xử lý thế nào. |

## 3. Phần phác thảo (không chặn hôm nay)

- Yêu cầu sân (`/flights/{id}/course-request*`, `/partner/course-requests*`): chốt ở T14.
- Xác minh đối tác (`/admin/partner-claims*`): chốt ở T12.

## 4. Biên bản

_Ghi sau buổi rà soát: ngày giờ, người tham dự, các mục đã chốt, thay đổi cần sửa._
