# 0006. App mobile golfer chuyển từ Expo sang Flutter

- **Người lập:** SE2 · **Ngày lập:** 2026-12-10
- **Trạng thái:** Đã chấp thuận ngày 10/12/2026 (PO, SE1, SE2)
- **Người duyệt:** PO, SE1, SE2 (cùng nhóm người đã chốt 0001-D2)
- **Thay cho:** 0001-D2 (phần "App Expo"), 0002-S1, 0002-S2 (phần mobile), 0002-S4 (phần token và dịch vụ gửi); 0005 mục 1 và 3 (phần thư viện mobile)
- **Tracker:** `EP1.11` · nhánh `refactor/mobile-expo-to-flutter`
- **Phạm vi:** `apps/mobile`, CI, tài liệu. Web, API, DB, thiết kế không đổi

## Bối cảnh

- Kickoff 03/12 chọn app Expo (SDK 58, `expo-router`) cho golfer (0001-D2, 0002-S1).
- Đến 10/12 app Expo đã có: đăng nhập OTP, tạo tài khoản, hồ sơ lần đầu, thanh 5 tab, đa ngôn ngữ vi/en (T07, EP1.10, PR #30). Khoảng 4.400 dòng TypeScript, 37 unit test.
- Ngày 10/12 đội quyết định viết app mobile bằng Flutter. Lúc đó các màn chính (T09 trở đi) chưa làm, nên chuyển bây giờ tốn ít hơn chuyển sau.

## Các lựa chọn đã xét

| Lựa chọn | Được | Mất |
|---|---|---|
| Giữ Expo | Không tốn thời gian chuyển; một ngôn ngữ (TypeScript) cho mobile, web, API; type API và tokens dùng chung trực tiếp; có EAS Update (OTA) | — |
| **Flutter (chọn)** | Giao diện tự vẽ, giống nhau trên iOS và Android; một bộ code cho hai nền tảng; theo định hướng công nghệ của đội | Khoảng 7–8 ngày làm lại; tokens và model API phải sinh sang Dart; mất EAS Update; push đổi sang FCM |

## Quyết định

1. `apps/mobile` là app Flutter (Dart), ghim bản Flutter bằng FVM (`.fvmrc` ở gốc repo).
2. Thư viện:

   | Việc | Thư viện |
   |---|---|
   | Điều hướng | `go_router` (redirect theo trạng thái phiên) |
   | Trạng thái | `flutter_riverpod` |
   | Gọi API | `dio` (Bearer, refresh dùng chung một lần) |
   | Lưu token, ngôn ngữ | `flutter_secure_storage` (Keychain, Keystore) |
   | Đa ngôn ngữ | `slang` đọc `vi.json`, `en.json`, giữ cú pháp `{{x}}` |
   | Model API | `swagger_parser` sinh từ `docs/api/openapi.yaml` |
   | Icon | `ionicons` (cùng bộ với bản Expo) |
   | Font | Inter đóng gói trong app |

3. Một nguồn cho mobile và web:
   - Màu, chữ, bo góc, khoảng cách: vẫn ở `packages/tokens`. Script `pnpm tokens:dart` sinh `apps/mobile/lib/theme/tokens.g.dart`.
   - Hợp đồng API: `docs/api/openapi.yaml`. Web sinh TypeScript (`packages/api-client`), mobile sinh Dart.
   - CI báo lỗi nếu file sinh lệch với nguồn.
4. Mọi quyết định thiết kế trong `AGENTS.md` giữ nguyên: màu #0F7B4F, Inter, chỉ chế độ sáng, chữ lớn, thẻ bo 16, nút đáy cao 52, tag trạng thái có chữ, không luồng tiền, vi/en mặc định tiếng Việt, lỗi API dịch theo `code`.
5. Không làm Flutter web. Expo web trước đây chỉ dùng để test.

## Thay cho các quyết định cũ

| Cũ | Nội dung cũ | Nay |
|---|---|---|
| 0001-D2 | App Expo cho golfer | App Flutter cho golfer. Web responsive cho đối tác, admin giữ nguyên |
| 0002-S1 | App Expo (SDK 58, expo-router) | Như mục 1, 2 |
| 0002-S2 | Mobile lưu token bằng `expo-secure-store` | `flutter_secure_storage`. Cách gửi token (Bearer, refresh trong body) không đổi |
| 0002-S4 | `POST/DELETE /me/devices` với `expoPushToken`, gửi qua Expo Push Service | Token FCM (`firebase_messaging`), server gửi qua FCM (APNs qua FCM cho iOS). SE1 sửa hợp đồng ở T16, cần dự án Firebase |
| 0005 mục 1, 3 | Mobile dùng `i18next`, `react-i18next`; file ở `apps/mobile/src/i18n/locales/` | `slang`; file ở `apps/mobile/lib/i18n/`. Quy tắc dịch không đổi |

Quyết định cũ giữ nguyên nội dung, chỉ đánh dấu "Thay bởi 0006".

## Hệ quả

- **Lịch:** không đổi hạn các đầu việc khác (chốt 10/12). Nội dung việc chưa làm sửa cho hợp Flutter: EP1.6 dùng FCM thay `expo-notifications` và EAS Build, EP1.7 sinh client Dart bằng `swagger_parser`, bỏ EAS Update ở EP2.7.
- **CI:** thêm job `mobile` (kiểm file sinh, format, analyze, test, build APK debug), chạy ở mọi PR như các job khác và nằm trong check "PR validation complete". Không build iOS trên CI.
- **Phát hành:** không còn EAS Build, EAS Update. Build bằng `flutter build ipa`, `flutter build appbundle`; dịch vụ build chọn ở task phát hành. Sửa lỗi phải qua cửa hàng (không có OTA miễn phí).
- **Cài thư viện:** `flutter pub add` trong `apps/mobile`, thay `npx expo install`.
- **Dependabot:** thêm `pub` cho `apps/mobile`.
- **`docs/api`:** bỏ nhắc `expo-secure-store` (SE2 sửa trong nhánh này, báo SE1).

## Kết quả

- **Chấp thuận:** PO, SE1, SE2 ngày 10/12/2026. SE1 đã được báo việc đổi push token sang FCM (0002-S4, làm ở T16).
- **Đã làm** trên nhánh `refactor/mobile-expo-to-flutter`:
  - App Flutter ở `apps/mobile` có cùng chức năng bản Expo lúc chuyển: đăng nhập OTP, tạo tài khoản, điều khoản, hồ sơ lần đầu (ảnh đại diện có bước cắt vuông), thanh 5 tab, đổi ngôn ngữ vi/en, màn `ui-kit` (chỉ bản debug).
  - Bản Expo đã xoá khỏi repo; `pnpm-lock.yaml` bớt cây Expo/React Native. Lệnh `pnpm typecheck`, `lint`, `test` không phải sửa vì chỉ chạy trên các gói pnpm còn lại.
  - Test: 53 test Dart (unit, widget, i18n) và một test tích hợp chạy luồng đăng nhập với API thật trên iOS Simulator và Android Emulator.
  - CI: job `mobile`, Dependabot `pub`.
  - `docs/api`: bỏ nhắc `expo-secure-store`, ghi push token chờ T16; sinh lại `packages/api-client`.

