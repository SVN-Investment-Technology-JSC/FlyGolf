# FlyGolf

Monorepo pnpm cho FlyGolf MVP (kế hoạch v4, BRD v4).

```
apps/
  api/        ← SE1, NestJS (chưa có, SE1 thêm ở T02)
  mobile/     ← SE2, Expo SDK 58: app golfer và Host
  web/        ← SE2, Next.js 16: Portal đối tác (/portal) và Admin (/admin)
packages/
  tokens/     ← màu, chữ, bo góc, khoảng cách dùng chung
  api-client/ ← type sinh từ OpenAPI của SE1
```

Quy ước, quyết định thiết kế và Definition of Done: xem [AGENTS.md](AGENTS.md).

## Cài đặt

Cần Node 22 trở lên (xem `.nvmrc`), pnpm 12, Xcode có iOS Simulator, Android Studio với JDK 17.

```bash
pnpm install
pnpm mobile        # Expo dev server: i = iOS Simulator, a = Android emulator
pnpm web           # http://localhost:3000
pnpm typecheck
pnpm ui:check      # unslop-anything detect, chỉ chặn lỗi critical
```

Cài thư viện cho app mobile bằng `npx expo install <gói>` trong `apps/mobile`, không dùng `pnpm add`, để lấy đúng bản hợp với SDK.

Push notification không chạy trên Expo Go: test T16/T18 bằng development build (`npx expo run:ios`, `npx expo run:android` hoặc `eas build --profile development`).

## Quy ước

- `nodeLinker: hoisted` trong `pnpm-workspace.yaml` (Metro cần node_modules phẳng).
- pnpm chặn gói phát hành dưới 24 giờ (minimumReleaseAge). Vì vậy Next đang ghim ở 16.4.6.
- Token: sửa ở `packages/tokens/src/index.ts`, rồi cập nhật khối `@theme` trong `apps/web/src/app/globals.css`.
- Thiết kế: quyết định thiết kế nằm trong `AGENTS.md`. `pnpm ui:check` chạy unslop-anything 3.4.1 qua npx; cảnh báo có chủ đích được tắt bằng comment `unslop-anything-ignore <rule-id>` ngay trong code.
