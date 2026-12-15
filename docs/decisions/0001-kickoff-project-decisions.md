# 0001. Quyết định cấp dự án trong buổi khởi động 03/12

- **Nguồn:** Kế hoạch triển khai v4, mục 6 "Quyết định cần chốt ngày 03/12" (việc PO-1)
- **Người quyết định:** PO; SE1, SE2 tham gia ý kiến
- **Trạng thái chung:** D1–D4 đã chấp nhận (2026-12-04), kết hợp đề xuất của SE2 và kết quả rà soát của SE1 (`docs/api/review-notes.md`, commit b11689c); D5–D7 chờ thông tin từ PO
- **Ngày lập:** 2026-12-03 · Người lập: SE2

Bốn quyết định có dấu (*) chặn thiết kế dữ liệu, phải chốt trong buổi khởi động. Nếu PO chưa chốt, SE làm theo mặc định trong BRD v4 và có thể phải làm lại (BRD mục 7).

Khi chốt: điền mục **Kết quả**, đổi **Trạng thái** của từng quyết định thành `Đã chấp nhận` hoặc `Đã đổi`. Đã chấp nhận thì không sửa nội dung. Muốn đổi thì ghi quyết định mới ở file mới, rồi trỏ về đây.

## Tóm tắt

| # | Quyết định | Đề xuất | Ai chốt | Trạng thái |
|---|---|---|---|---|
| D1 | (*) MVP không thu tiền | Đồng ý | PO | Đã chấp nhận |
| D2 | (*) Kênh giao diện | App Expo cho golfer, web responsive cho đối tác và admin | PO, SE1, SE2 | Đã chấp nhận; phần app Expo thay bởi 0006 |
| D3 | (*) Sức chứa, tối thiểu, hạn tuyển mặc định | Giữ mặc định BRD; hạn tuyển 12 giờ trước giờ chơi, là cấu hình động | PO | Đã chấp nhận |
| D4 | (*) Quy tắc chia sẻ liên hệ | Theo BR-10; đối tác thấy số Host khi Host đồng ý | PO | Đã chấp nhận |
| D5 | Sân pilot và người xác nhận | Chờ PO | PO | Chờ thông tin |
| D6 | Ngưỡng chỉ số pilot | Chờ PO | PO | Chờ thông tin |
| D7 | Tên chính thức, trùng thương hiệu | Chờ PO | PO | Chờ thông tin |

---

## D1. (*) MVP không thu tiền

- **Trạng thái:** Đã chấp nhận (2026-12-04)

**Bối cảnh.** BRD v4 dời thanh toán, cọc, hoàn tiền, sổ cái, chi trả cho sân sang giai đoạn thương mại: chưa có pháp nhân nên chưa mở được merchant MoMo, giữ và chi hộ tiền có thể cần giấy phép, và luồng tiền chiếm khoảng một phần ba công sức trong 5 tuần. Quyết định này đổi hướng so với yêu cầu ban đầu (tiền chảy qua nền tảng).

**Đề xuất.** Đồng ý. MVP không thu, giữ, hoàn hay chi tiền (BR-11). Cọc nếu sân yêu cầu thì golfer và sân tự xử lý ngoài app.

**Phương án khác.** Thu tiền qua MoMo sandbox: chỉ chạy được thử nghiệm, không dùng được với pilot thật, và làm trễ M1, M2.

**Hệ quả.**
- App, Portal, Admin không có nút thanh toán, đặt cọc, hoàn tiền. Wireframe T01 và `docs/api/openapi.yaml` đã làm theo.
- Điều khoản (PO-7) phải nói rõ FlyGolf không giữ tiền, không bảo đảm hoàn tiền.
- PO-10 (luật sư, pháp nhân, merchant) chạy song song cho giai đoạn thương mại.

**Kết quả:** Đã chấp nhận đúng như đề xuất (2026-12-04). Hợp đồng API đã chốt không có trường thanh toán, đặt cọc, hoàn tiền.

---

## D2. (*) Kênh giao diện

- **Trạng thái:** Đã chấp nhận (2026-12-04). Phần "App Expo" thay bởi 0006 (2026-12-10): app golfer viết bằng Flutter; web responsive cho đối tác, admin giữ nguyên

**Bối cảnh.** Kế hoạch v4 chọn app Expo cho golfer và web Next.js responsive cho đối tác, admin; phương án dự phòng là PWA cho golfer nếu đội chưa có template Expo.

**Đề xuất.** App Expo (iOS, Android) cho golfer; web responsive cho Portal đối tác và Admin. Không làm PWA trước.

**Lý do.**
- Khung monorepo đã có `apps/mobile` (Expo SDK 58) chạy được trên iOS Simulator, và `apps/web` (Next.js 16).
- Thông báo đẩy (FR-54) cần app native.
- Pilot không bắt buộc lên App Store, Google Play: dùng TestFlight và APK.

**Phương án khác.** PWA trước: một codebase web, nhưng push trên iOS hạn chế và phải làm lại app sau MVP.

**Hệ quả.**
- Tài khoản Apple Developer (PO-2) cần trước 16/12; chưa có thì demo và pilot trên Android APK và web.
- Cần Android emulator và máy Android thật (`EP0.1.S5`, `S6`, `S10`).
- Chi tiết kỹ thuật ở quyết định S1 của file `0002-se2-technical-decisions.md`.

**Kết quả:** Đã chấp nhận đúng như đề xuất (2026-12-04). Chi tiết kỹ thuật chốt cùng quyết định `0002-S1`.

---

## D3. (*) Sức chứa, số người tối thiểu và hạn tuyển mặc định

- **Trạng thái:** Đã chấp nhận (2026-12-04)

**Bối cảnh.** BRD mục 4 có bảng tham số theo đối tượng, giá trị là mặc định khởi đầu, PO chốt tại buổi khởi động. Sân chưa cấu hình thì dùng mặc định nền tảng (BR-13). BRD chưa có hạn tuyển mặc định.

**Đề xuất.**

| Tham số | Lẻ ghép flight | Nhóm đủ người | Đoàn (P1) |
|---|---|---|---|
| Số người | Tối đa 4 kể cả Host, tối thiểu 2 | 2–4 | Theo cấu hình sân |
| Hạn tuyển mặc định | 12 giờ trước giờ chơi | Không áp dụng (không tuyển) | Theo cấu hình sân |
| Giờ chơi sớm nhất khi tạo | Sau thời điểm tạo ít nhất 2 giờ | Như lẻ | Như lẻ |

**Lý do.** Giữ đúng số của BRD để không đổi thiết kế dữ liệu. Hạn tuyển 12 giờ cho sân đủ thời gian xác nhận trước giờ chơi buổi sáng sớm.

**Hệ quả.**
- Các số là dữ liệu cấu hình, đổi không cần sửa code (BR-13, NFR-12).
- Form Tạo Flight (wireframe S5) và `AudienceConfig` trong hợp đồng API đang dùng các số này.
- Câu hỏi đi kèm cho PO: Flight "Nhóm đủ người" thêm thành viên bằng cách nào khi MVP chưa có mời bằng link? Đề xuất: vẫn cho xin vào, chỉ ẩn khỏi danh sách công khai (`docs/api/review-notes.md` Q2).

**Kết quả:** Đã chấp nhận (2026-12-04), kết hợp đề xuất SE2 và rà soát của SE1 (Q6, Q2, Q9, A3 trong `docs/api/review-notes.md`):
- Số người theo bảng đề xuất. Sân chưa khai báo dùng mặc định nền tảng, API trả `AudienceConfig` đầy đủ với `source = platform_default`.
- Giờ chơi tối thiểu 2 giờ sau thời điểm tạo và hạn tuyển 12 giờ trước giờ chơi là **giá trị cấu hình động**, không viết cứng; client đọc qua `GET /settings/flight-rules` (`conventions.md` mục 12).
- Flight `confirmed` không nhận thêm người dù còn chỗ; chỉ nhận lại khi có người rút làm Flight xuống `recruiting`.
- Nhóm đủ người: Host chọn từ "người chơi cùng gần đây"; kết bạn làm sau. BRD v4 xếp việc này vào Sau MVP, cần PO xác nhận phạm vi; endpoint chưa có trong hợp đồng.
- Hệ thống tự gửi yêu cầu sân hoặc tự khoá Flight nằm ngoài dự án hiện tại.

---

## D4. (*) Quy tắc chia sẻ liên hệ

- **Trạng thái:** Đã chấp nhận (2026-12-04)

**Bối cảnh.** BR-10: số điện thoại chỉ hiện cho thành viên Accepted của cùng Flight và chỉ khi người đó đã đồng ý chia sẻ. BRD chưa nói đối tác sân có thấy số của Host khi nhận yêu cầu sân không.

**Đề xuất.**
1. Giữ BR-10 cho golfer với golfer. Đồng ý chia sẻ lưu có phiên bản và thời điểm (FR-03).
2. Thêm: khi Host gửi yêu cầu sân, có ô đồng ý cho sân xem số điện thoại để liên hệ xác nhận. Không đồng ý thì sân chỉ liên hệ qua FlyGolf.

**Hệ quả.**
- Hợp đồng API: `FlightMember.phone` trả `null` kèm `phoneHiddenReason` khi không đủ điều kiện; `PartnerCourseRequest.host.phone` theo quy tắc 2.
- SE1: T13 (chia sẻ liên hệ), T14 (yêu cầu sân). SE2: T11, T17.

**Kết quả:** Đã chấp nhận (2026-12-04), kết hợp đề xuất SE2 và rà soát của SE1 (Q4, A6):
- Golfer với golfer theo BR-10: `FlightMember.phone` trả `null` kèm `phoneHiddenReason` khi không đủ điều kiện.
- Đối tác sân thấy số điện thoại Host; Host đồng ý ngay khi gửi yêu cầu sân.

---

## D5. Sân pilot và người có quyền xác nhận yêu cầu

- **Trạng thái:** Chờ thông tin từ PO (PO-4, hạn 11/12)

**SE cần nhận:** tên sân (1–2 sân), đầu mối có quyền xác nhận, số điện thoại chính thức của sân để admin gọi xác minh.

**Nếu trễ:** admin ghi nhận xác nhận thay sân (FR-41); pilot chỉ kiểm chứng kỹ thuật, không kết luận về thị trường.

**Kết quả:** _chưa chốt_

---

## D6. Ngưỡng chỉ số pilot

- **Trạng thái:** Chờ thông tin từ PO

**Bối cảnh.** BRD mục 8 có mục tiêu đề xuất (1–2 sân, 20–30 golfer, 5–10 Flight, ghép thành công ≥ 50%, 3–5 Flight Completed), chờ PO chốt.

**Đề xuất của SE.** Không đề xuất con số. SE đo theo sự kiện funnel (T20) và màn tổng quan (T28, P1); thiếu T28 thì xuất số liệu bằng truy vấn tay.

**Kết quả:** _chưa chốt_

---

## D7. Tên chính thức của sản phẩm, kiểm tra trùng thương hiệu

- **Trạng thái:** Chờ thông tin từ PO

**Hệ quả nếu đổi tên khỏi "FlyGolf":** tên app (`app.json`), tên hiển thị trên web, tên miền Portal (`EP0.2.S5`), bundle ID. Nên chốt trước khi build bản cài nội bộ (T24, 23–24/12); đổi bundle ID sau khi đã phát TestFlight sẽ phải cài lại.

**Kết quả:** _chưa chốt_
