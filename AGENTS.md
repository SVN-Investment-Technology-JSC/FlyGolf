# FlyGolf: hướng dẫn cho người và agent

FlyGolf MVP: golfer tìm sân, tạo hoặc xin vào Flight; đối tác sân xác nhận yêu cầu qua Portal; admin xác minh đối tác. Kỳ MVP từ 03/12/2026 đến 07/01/2027.

## Nguồn sự thật

1. BRD v4 thắng khi khác PRD v1.0. PRD có nhiều thứ ngoài MVP (thanh toán, chat, GPS, thuê gậy, xác minh giấy tờ): không làm.
2. Kế hoạch triển khai v4: phạm vi và thứ tự đầu việc (T01–T34).
3. Mockup `golf_app_mockup.html` chỉ dùng cho phong cách (màu, bo góc, bố cục thẻ). 15 trên 29 màn mockup nằm ngoài MVP.

## Repo

| Thư mục | Chủ | Nội dung |
|---|---|---|
| `apps/api` | SE1 | NestJS + PostgreSQL. Schema ở `migrations/*.sql` (SQL thuần, chạy bằng `pnpm --dir apps/api db:migrate`); nguồn chuẩn: hợp đồng API `docs/api`, bổ sung bởi `docs/Kiến trúc hệ thống` (Dataflow D7, D10); hai nguồn khác nhau thì theo `docs/api`. Tài liệu DB (`docs/db/schema.md`, `docs/db/erd.md`) sinh bằng `pnpm --dir apps/api db:docs`, sửa migration thì sinh lại |
| `apps/mobile` | SE2 | Flutter (bản ghim trong `.fvmrc`), app golfer và Host (`docs/decisions/0006-mobile-flutter.md`). Xem `apps/mobile/AGENTS.md` |
| `apps/web` | SE2 | Next.js 16: `/portal` (đối tác), `/admin`. Xem `apps/web/AGENTS.md` |
| `packages/tokens` | SE2 | Màu, chữ, bo góc, khoảng cách dùng chung; mobile dùng bản Dart sinh bằng `pnpm tokens:dart` |
| `packages/api-client` | SE2 | Type TypeScript cho web, sinh từ OpenAPI của SE1, không sửa tay. Mobile sinh model Dart riêng (`apps/mobile/lib/api/generated/`) |

Lệnh: `pnpm install`, `pnpm mobile`, `pnpm mobile:gen`, `pnpm mobile:test`, `pnpm web`, `pnpm typecheck`, `pnpm ui:check`. Mobile chạy bằng FVM (`fvm flutter …`); cài thư viện cho mobile bằng `fvm flutter pub add` trong `apps/mobile`.

## Quyết định thiết kế

Đây là các lựa chọn có chủ đích, không coi là lỗi và không đề xuất đổi khi chưa hỏi PO:

- **Màu chủ đạo** #0F7B4F. Mọi màu lấy từ `packages/tokens`, không viết mã màu trực tiếp trong màn hình. Ba màu đã được chỉnh để đạt tương phản WCAG AA (xem ghi chú trong tokens).
- **Font Inter** cho mọi bề mặt, vì có đủ dấu tiếng Việt. Web dùng subset `vietnamese`.
- **Chỉ chế độ sáng, chỉ VNĐ** (BRD v4 mục 2). Không thêm dark mode.
- **Hai ngôn ngữ vi và en, mặc định tiếng Việt** (`docs/decisions/0005-i18n-vi-en.md`). Không viết cứng chữ giao diện: chữ nằm trong file JSON, khoá lồng theo màn; lỗi API dịch theo `code`.
- **Chú thích trong code viết bằng tiếng Anh.** Chữ tiếng Việt chỉ nằm trong file chữ giao diện, câu lỗi API theo hợp đồng và tài liệu `docs/`. Mô tả cột trong `apps/api/migrations/*.sql` giữ tiếng Việt vì sinh ra `docs/db`.
- **Chữ lớn:** cỡ chữ trong tokens đã nhân khoảng 1,25 so với mockup. Không hạ dưới các cỡ trong `typography`.
- **Thẻ bo 16px, nút chính ở đáy màn,** cao 52, nằm trong tầm ngón cái.
- **Bắt buộc theo BRD:** nhãn "Cập nhật lúc" trên giá và tình trạng sân; tag trạng thái Flight và yêu cầu sân luôn có chữ, không chỉ dùng màu. Phải tách rõ "Đủ người" với "Sân đã xác nhận" (BR-06).
- **Không có luồng tiền** (BR-11): không thêm nút thanh toán, đặt cọc hay hoàn tiền.
- **Thanh tab golfer:** Khám phá, Flight, Chuyến, Thông báo, Hồ sơ. Tạo Flight đặt trong tab Flight và trong Chi tiết sân, không có tab riêng.
- **Icon:** dùng một bộ thống nhất (`ionicons` trên mobile), không dùng emoji làm icon.
- **Portal đối tác** thiết kế từ khổ điện thoại trước, vì đầu mối sân dùng trên điện thoại.
- **Không dùng style preset** (material-you, ios-native, monochrome, editorial) của unslop-anything.

## Definition of Done cho mỗi PR

- Người còn lại đã review và merge.
- Có test cho phân quyền, số chỗ, chuyển trạng thái nếu PR chạm tới.
- Chạy trên staging và trên điện thoại thật với dữ liệu từ API, không còn mock.
- Chữ giao diện và thông báo lỗi có ở cả `vi` và `en` (bản tiếng Việt có dấu), không viết cứng trong code.
- Có đủ các trạng thái đang tải, rỗng và lỗi.
- Nút thao tác quan trọng (duyệt, gửi yêu cầu, xác nhận) chống bấm lặp.
- `pnpm ui:check` không còn lỗi critical.
