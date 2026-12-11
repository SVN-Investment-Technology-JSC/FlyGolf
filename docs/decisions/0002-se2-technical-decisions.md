# 0002. Quyết định kỹ thuật của SE2 trong buổi khởi động 03/12

- **Nguồn:** Kế hoạch triển khai của SE2, mục "Những điểm SE2 cần chốt ở T01"; tracker `EP0.4.T01` (S1–S9)
- **Người quyết định:** SE2 và SE1; mục có ghi PO thì cần PO
- **Trạng thái chung:** Đã chấp nhận (2026-12-04), đúng như đề xuất
- **Ngày lập:** 2026-12-03 · Người lập: SE2
- **Liên quan:** `0001-kickoff-project-decisions.md`, `docs/api/conventions.md`, `docs/api/review-notes.md`

Khi chốt: điền mục **Kết quả**, đổi **Trạng thái** của từng quyết định, ghi số quyết định (ví dụ `0002-S3`) vào `note` của sub-task tương ứng trong tracker. Đã chấp nhận thì không sửa nội dung; muốn đổi thì ghi ở file mới và trỏ về đây.

S8 và S9 là phân công và lịch, không phải quyết định kỹ thuật lâu dài. Ghi ở đây cho đủ danh sách `EP0.4.T01`; kết quả chính thức vẫn theo tracker và kế hoạch.

## Tóm tắt

| Tracker | Quyết định | Đề xuất | Ai chốt | Trạng thái |
|---|---|---|---|---|
| S1 | Kênh giao diện cho golfer | App Expo | SE1, SE2, PO | Đã đổi: thay bởi 0006 (2026-12-10) |
| S2 | Lưu token | Mobile `expo-secure-store`; web cookie httpOnly | SE1, SE2 | Đã chấp nhận; phần mobile thay bởi 0006 |
| S3 | Định dạng lỗi API | Mã lỗi + `message` tiếng Việt dự phòng | SE1, SE2 | Đã chấp nhận |
| S4 | Endpoint push token | `POST/DELETE /me/devices`; SE1 T16, SE2 T18 | SE1, SE2 | Đã chấp nhận; token và dịch vụ gửi thay bởi 0006 |
| S5 | Phân trang, lọc, múi giờ, tiền | Theo `docs/api/conventions.md` | SE1, SE2 | Đã chấp nhận |
| S6 | Ảnh sân trên Portal | MVP không cho tải lên | SE2, SE1, PO | Đã chấp nhận |
| S7 | Thanh tab golfer | 5 tab như hiện tại | SE2, PO | Đã chấp nhận |
| S8 | Dời T23 sang 11/12 | Đồng ý | SE1, SE2 | Đã chấp nhận |
| S9 | Giao 3 việc chưa ai nhận | FR-24 tách T11/T18; báo cáo, chặn T18; 2FA T21 | SE1, SE2, PO | Đã chấp nhận |

---

## S1. Kênh giao diện cho golfer

- **Trạng thái:** Đã chấp nhận (2026-12-04) · trùng quyết định D2 của `0001`. Đã đổi, thay bởi 0006 (2026-12-10): app golfer viết bằng Flutter

**Đề xuất.** App Expo (SDK 58, expo-router) cho golfer. Không làm PWA trước.

**Lý do.** Khung app đã chạy trên iOS Simulator (`EP0.1.S12`); push (FR-54) cần app native; pilot dùng TestFlight và APK.

**Hệ quả.**
- Cần development build có `expo-notifications` (Expo Go không nhận push từ xa trên Android). Làm trong khoảng chờ 11/12 (`EP1.7`).
- Rủi ro: Android emulator chưa xong (`EP0.1.S5`, `S6`); Apple Developer phụ thuộc PO-2.

**Kết quả:** Đã chấp nhận đúng như đề xuất (2026-12-04).

---

## S2. Lưu token đăng nhập

- **Trạng thái:** Đã chấp nhận (2026-12-04). Phần mobile thay bởi 0006 (2026-12-10): lưu bằng `flutter_secure_storage`; cách gửi token không đổi

**Đề xuất.**
- **Mobile:** access token ngắn (khoảng 30 phút) và refresh token xoay vòng (khoảng 30 ngày), lưu bằng `expo-secure-store`. Gửi qua header `Authorization: Bearer`.
- **Web (Portal, Admin):** API đặt cookie `httpOnly`, `Secure`, `SameSite=Lax`. JavaScript trên trang không đọc được token.
- **Staging:** Next.js chuyển tiếp `/api/*` sang API (rewrites) để web và API coi như cùng nguồn, tránh lỗi cookie khác tên miền.

**Phương án khác.**
- Token trong `localStorage` trên web: đơn giản nhưng lộ token khi có lỗi XSS. Không chọn.
- Header Bearer cho cả web: phải tự lưu token trên trình duyệt, cùng vấn đề trên.

**Hệ quả.**
- Production cần web và API cùng tên miền gốc (ví dụ `portal.<miền>` và `api.<miền>`), phụ thuộc `EP0.2.S5` (host Portal, tên miền).
- SE1: T06 hỗ trợ cả hai kiểu (header cho mobile, cookie cho web). SE2: T05, T07.
- Admin đăng nhập 2 lớp (NFR-04) xem S9.

**Kết quả:** Đã chấp nhận đúng như đề xuất (2026-12-04).

---

## S3. Định dạng lỗi API

- **Trạng thái:** Đã chấp nhận (2026-12-04)

**Đề xuất.** Response lỗi dạng `{ code, message, details }`:
- `code`: mã ổn định (ví dụ `FLIGHT_FULL`), client dùng để chọn thông báo và hành động.
- `message`: tiếng Việt có dấu từ server, client hiện khi chưa biết `code`.
- `details.fields[]`: lỗi theo từng trường khi `VALIDATION_FAILED`, `OUT_OF_COURSE_LIMITS`.
- 404 dùng chung cho "không tồn tại" và "không được xem", chống dò ID (NFR-01).

**Phương án khác.** Chỉ chuỗi tiếng Việt từ server: client không phân biệt được lỗi để xử lý (ví dụ tải lại khi Flight đầy).

**Hệ quả.** Danh sách mã ở `components.schemas.ErrorCode` trong `docs/api/openapi.yaml`; quy ước ở `docs/api/conventions.md` mục 6. Thêm mã mới phải cập nhật cả hai.

**Kết quả:** Đã chấp nhận đúng như đề xuất (2026-12-04). Bổ sung khi SE1 rà hợp đồng: quy tắc 409/422, 403/404, `INVALID_STATE` kèm `details.currentStatus` (`docs/api/conventions.md` mục 6, commit b11689c).

---

## S4. Endpoint đăng ký push token

- **Trạng thái:** Đã chấp nhận (2026-12-04). Token và dịch vụ gửi thay bởi 0006 (2026-12-10): token FCM, server gửi qua FCM; hai endpoint giữ, SE1 sửa hợp đồng ở T16

**Bối cảnh.** Kế hoạch chung chưa có đầu việc cho đăng ký push token.

**Đề xuất.**
- `POST /me/devices` với `{ expoPushToken, platform: ios | android }`: gọi lại cùng token thì cập nhật, không tạo trùng.
- `DELETE /me/devices/{expoPushToken}`: gọi khi đăng xuất.
- Gửi qua Expo Push Service.
- **SE1 làm trong T16** (thông báo, hạn trưa 21/12); **SE2 gọi trong T18** (đăng ký sau khi đăng nhập và người dùng cho phép thông báo).

**Hệ quả.** Thêm 2 endpoint vào hợp đồng API khi SE1 đồng ý. Cần development build (S1).

**Kết quả:** Đã chấp nhận đúng như đề xuất (2026-12-04).

---

## S5. Quy ước phân trang, lọc, múi giờ, tiền tệ

- **Trạng thái:** Đã chấp nhận (2026-12-04)

**Đề xuất** (chi tiết ở `docs/api/conventions.md`):
- Phân trang `page` (từ 1), `pageSize` (mặc định 20, tối đa 50); response `{ items, page, pageSize, total }`.
- Lọc bằng query string; bỏ trống là không lọc.
- Thời điểm ISO 8601 có offset `+07:00`; server lưu UTC, hiển thị theo `Asia/Ho_Chi_Minh`. Ngày `YYYY-MM-DD`, giờ trong ngày `HH:mm`.
- Tiền: số nguyên VNĐ, tên trường đuôi `Vnd`; chỉ là giá tham khảo (BR-09, BR-11). Client hiển thị `2.500.000 ₫`.

**Hệ quả.** Đã dùng nhất quán trong `docs/api/openapi.yaml`.

**Kết quả:** Đã chấp nhận đúng như đề xuất (2026-12-04). SE1 xác nhận trong `docs/api/review-notes.md` Q7 (commit b11689c).

---

## S6. Ảnh sân trên Portal

- **Trạng thái:** Đã chấp nhận (2026-12-04)

**Đề xuất.** MVP không cho đối tác tải ảnh lên. Ảnh sân vào qua script danh bạ (T23) hoặc admin nhập. Tải ảnh lên làm sau pilot nếu cần.

**Lý do.** T15 chỉ có 1,5 ngày. Tải ảnh lên kéo theo chỗ lưu trữ, giới hạn dung lượng, nén ảnh, kiểm duyệt nội dung; ngân sách lưu trữ ảnh (PO-5) chưa có.

**Phương án khác (nếu PO vẫn muốn có).** Tối đa 5 ảnh mỗi sân, mỗi ảnh tối đa 5 MB (JPEG, PNG, WebP), thu nhỏ còn cạnh dài 1600px; lưu kho kiểu S3 (ví dụ Cloudflare R2) qua link tải lên ký sẵn. Ước thêm khoảng 0,5 ngày cho SE1 và 0,5 ngày cho SE2.

**Hệ quả.** Bảng tính danh bạ của PO (PO-6) cần thêm cột link ảnh.

**Kết quả:** Đã chấp nhận đúng như đề xuất (2026-12-04).

---

## S7. Thanh tab golfer

- **Trạng thái:** Đã chấp nhận (2026-12-04)

**Đề xuất.** 5 tab: Khám phá, Flight, Chuyến, Thông báo, Hồ sơ. Tạo Flight đặt trong tab Flight và trong Chi tiết sân, không có tab riêng.

**Lý do.** Khớp `AGENTS.md` và code hiện có (`apps/mobile/src/app/(tabs)/_layout.tsx`); wireframe T01 dùng thanh tab này.

**Kết quả:** Đã chấp nhận đúng như đề xuất (2026-12-04).

---

## S8. Dời T23 (script danh bạ sân) sang 11/12

- **Trạng thái:** Đã chấp nhận (2026-12-04)

**Đề xuất.** Làm T23 trong khoảng chờ 11/12 – sáng 14/12, cùng development build có `expo-notifications`, sinh `packages/api-client` và mock API Flight.

**Lý do.** T23 chỉ phụ thuộc API sân T08 (xong 10/12). Khoảng chờ này SE2 đang chờ API Flight T10.

**Hệ quả.** Bảng tính thật của PO (PO-6) tới 16/12, nên 11/12 chạy với file mẫu; 23/12 chạy dữ liệu thật trên môi trường pilot như kế hoạch.

**Kết quả:** Đã chấp nhận đúng như đề xuất (2026-12-04).

---

## S9. Giao người làm 3 việc chưa ai nhận

- **Trạng thái:** Đã chấp nhận (2026-12-04)

| Việc | Đề xuất | Thêm công (SE2) |
|---|---|---|
| Sửa và đóng tuyển Flight (FR-24) | Đóng tuyển và huỷ trong **T11** (luồng M1 cần). Sửa Flight (đổi giờ, sân; thành viên xác nhận lại theo BR-08) trong **T18** | khoảng 0,5 ngày |
| Báo cáo và chặn, giao diện golfer (FR-51) | **T18**: nút "Báo cáo / Chặn" ở thành viên trong Chi tiết Flight và ở hồ sơ. Hàng chờ xử lý trong T21 | khoảng 0,5 ngày |
| Màn 2FA admin (NFR-04) | **T21**: lớp thứ hai là mã TOTP 6 số từ ứng dụng xác thực. Phía server thuộc T22 của SE1 | khoảng 0,25 ngày |

**Hệ quả.** Tổng thêm khoảng 1–1,25 ngày công, lấy từ 3 ngày dự phòng của SE2. Giữ T11 nhẹ để không làm M1 (16/12) trễ.

**Kết quả:** Đã chấp nhận đúng như đề xuất (2026-12-04).
