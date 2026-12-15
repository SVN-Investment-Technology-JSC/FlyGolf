# FlyGolf

Monorepo pnpm cho FlyGolf MVP (kế hoạch v4, BRD v4).

```
apps/
  api/        ← SE1, NestJS + PostgreSQL: khung API, migrations/ (schema T04)
  mobile/     ← SE2, Flutter (bản ghim trong .fvmrc): app golfer và Host
  web/        ← SE2, Next.js 16: Portal đối tác (/portal) và Admin (/admin)
packages/
  tokens/     ← màu, chữ, bo góc, khoảng cách dùng chung
  api-client/ ← type TypeScript (cho web) sinh từ OpenAPI của SE1
```

Tài liệu kiến trúc (BRD, Workflow, Dataflow): [docs/Kiến trúc hệ thống](docs/Kiến%20trúc%20hệ%20thống).

## Lần đầu pull code về (SE2 và thành viên mới)

Làm lần lượt, mỗi bước xong rồi mới sang bước sau.

**1. Cài công cụ.** Cần Git, Docker Desktop (mở sẵn), Node theo `.nvmrc` (24.x) và đúng bản pnpm của repo:

```bash
node --version                 # v24.x
npm i -g pnpm@12.18.0
pnpm --version                 # phải ra 12.18.0
```

Nếu `pnpm` báo `... is not recognized as an internal or external command` với đường dẫn `.pnpm-store11\links\...`: máy đang có pnpm 11 và lỗi khi tự chuyển sang 12. Chạy lệnh `npm i -g pnpm@12.18.0` ở trên là hết.

**2. Lấy code và cài thư viện.**

```bash
git clone https://github.com/SVN-Investment-Technology-JSC/FlyGolf.git
cd FlyGolf
git checkout feat/t06-auth       # đổi thành main sau khi PR T06 được merge
pnpm install
```

**3. Tạo cấu hình.** `pnpm dev` tự tạo `.env` từ `.env.example` nếu chưa có. Giá trị mặc định dùng được ngay, không cần sửa.

**4. Chạy.** Chọn một trong hai:

| Bạn cần | Lệnh | Kết quả |
|---|---|---|
| Chạy nhanh, đủ cả API và web, không cần hiểu API | `pnpm dev` | db và gateway trong Docker; api và web trên máy, có hot-reload |
| Chỉ làm web, để API chạy sẵn trong Docker | `pnpm stack:api` rồi `pnpm dev:web` | API trong Docker (cổng 3333); web trên máy (cổng 3000) |

Lần đầu tải image và build mất vài phút. Khi terminal hiện `Ready` của web và `Nest application successfully started` của api là xong.

**5. Nạp dữ liệu mẫu** (một lần, ở terminal khác): `pnpm dev:seed`.

**6. Kiểm tra.** Mở http://localhost:8080/login (form đăng nhập của web) và http://localhost:8080/api/dev/login (form thử API). Đăng nhập web bằng `0900000002` (đối tác, vào được Portal), OTP `123456`; `0900000004` vào Admin. Golfer (`0900000001`) đăng nhập được nhưng web chỉ báo dùng app điện thoại. Nếu cả hai trang mở được là môi trường đã chạy.

**7. Kiểm tra code trước khi tạo PR.**

```bash
pnpm typecheck
pnpm test
pnpm ui:check
```

**8. App mobile.** Mở sẵn iOS Simulator hoặc Android emulator, rồi `pnpm mobile` (chạy `fvm flutter run` trong `apps/mobile`; có nhiều máy thì chọn trong danh sách). Cần FVM, Xcode hoặc Android Studio như mục "Cài đặt" bên dưới. Không đặt gì thì app gọi gateway local: iOS Simulator dùng `localhost:8080`, Android emulator dùng `10.0.2.2:8080`. Điện thoại thật cần IP LAN của máy tính: `cd apps/mobile && fvm flutter run --dart-define=API_URL=http://<IP>:8080/api/v1`.

Dừng: Ctrl+C dừng api và web; `pnpm dev:down` dừng db và gateway.

### Gặp lỗi khi chạy lần đầu

| Triệu chứng | Cách xử lý |
|---|---|
| `Docker chưa chạy` | Mở Docker Desktop, đợi biểu tượng xanh rồi chạy lại |
| `port is already allocated` hoặc `EADDRINUSE` (3000, 3333, 8080) | Còn tiến trình cũ: tắt terminal `pnpm dev` cũ, hoặc đổi cổng trong `.env` |
| `localhost:8080` trả trang bảo trì (503) | api hoặc web chưa lên xong; đợi vài giây hoặc xem log trong terminal |
| Nút Đăng xuất báo `Invalid Server Actions request` | Gateway cũ gửi sai `X-Forwarded-Host`: `pnpm dev:down` rồi `pnpm dev` để nạp cấu hình nginx mới |
| Muốn làm lại từ đầu | `pnpm dev:down`, rồi `pnpm stack:reset` (xoá dữ liệu DB local) |

## Dev hằng ngày: `pnpm dev`

Một lệnh dựng môi trường dev có hot-reload (mẫu: `pnpm dev` của enterprise-platform):

```bash
pnpm install
pnpm dev            # db + gateway trong Docker; migration, api và web chạy trên máy
pnpm dev:seed       # (một lần) nạp 6 tài khoản mẫu, ở terminal khác
```

| Chạy ở | Thành phần | Ghi chú |
|---|---|---|
| Docker | `db` PostgreSQL 17 (cổng 55432), `gateway` nginx (cổng 8080) | giữ nguyên khi tắt `pnpm dev` |
| Máy host | migration, `api` (cổng 3333), `web` (cổng 3000) | sửa code là tự build và khởi động lại |

Vào **http://localhost:8080** (gateway chuyển `/api/*` tới api, còn lại tới web). Đăng nhập web ở **/login** (số điện thoại và OTP `123456`; ở bản dev còn các nút vào nhanh bằng vai trò giả). Form thử API: **/api/dev/login**. Ctrl+C dừng api và web.

| Lệnh | Việc |
|---|---|
| `pnpm dev` | Cả db, gateway, api, web |
| `pnpm dev:api` | Db, gateway và api (SE1; web không chạy) |
| `pnpm dev:web` | Db, gateway và web (SE2); cần API chạy sẵn bằng `pnpm stack:api` |
| `pnpm dev:infra` | Chỉ db và gateway |
| `pnpm dev:seed` | Nạp dữ liệu mẫu |
| `pnpm dev:down` | Dừng db và gateway |

Không chạy `pnpm dev` và `pnpm stack:up` cùng lúc (cùng cổng 8080, 3333, 3000); `pnpm dev` tự dừng api, web, gateway của stack đầy đủ trước khi chạy. Hai chế độ dùng chung volume DB nên dữ liệu không mất khi chuyển qua lại.

## Chạy trọn bộ trong Docker (giống staging)

Dùng để kiểm thử gần với staging (không hot-reload): chạy API và web cùng lúc bằng một file compose chung, [infrastructure/docker/compose.local.yml](infrastructure/docker/compose.local.yml). Tên service và cổng nội bộ được giữ cố định để staging dùng lại về sau.

Máy cần Git và Docker Desktop (Windows/macOS) hoặc Docker Engine kèm Compose v2. Lệnh `pnpm stack:*` cần thêm Node 24 và pnpm 12; nếu chưa cài thì dùng lệnh `docker compose` ở mục "Không có pnpm".

Stack gồm các service sau:

```text
gateway (http://localhost:8080)   nginx, cổng vào duy nhất
├─ /api/*  -> api (NestJS, cổng 3333)
└─ /       -> web (Next.js, cổng 3000)
db        PostgreSQL 17 (cổng máy 55432)
migrate   chạy một lần: áp dụng apps/api/migrations rồi thoát
```

`migrate` hiện `Exited (0)` sau khi chạy là bình thường. `api` chỉ khởi động sau khi `migrate` xong, `web` chỉ khởi động sau khi `api` healthy.

### 1. Tạo cấu hình

```bash
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
```

Giá trị mặc định chạy được ngay, chỉ dành cho máy dev. Không dùng cho staging hay pilot.

### 2. Build và khởi động

```bash
pnpm install
pnpm stack:up
```

Lần build đầu mất vài phút (tải image Node, PostgreSQL, nginx). Lệnh kết thúc khi mọi service đã healthy.

### 3. Nạp dữ liệu mẫu (tuỳ chọn)

```bash
docker compose -f infrastructure/docker/compose.local.yml exec api node scripts/seed-dev.mjs
```

Tạo 6 tài khoản mẫu và "Sân Mẫu FlyGolf". Chạy lại nhiều lần không sao.

| Số điện thoại | Vai trò |
|---|---|
| 0900000001 | Golfer |
| 0900000002 | Đối tác (có quyền ở Sân Mẫu) |
| 0900000003 | Đối tác chưa có sân |
| 0900000004 | Quản trị (admin_manager) |
| 0900000005 | Vận hành (admin_operator) |
| 0900000006 | Golfer kiêm Đối tác |

Ở local, mã OTP luôn là `123456` và không gửi SMS thật.

### 4. Kiểm tra

| Thành phần | URL |
|---|---|
| Web qua gateway | http://localhost:8080 |
| Health của API | http://localhost:8080/api/health |
| API trực tiếp (debug) | http://localhost:3333/api/health |
| Web trực tiếp (debug) | http://localhost:3000 |

Cách nhanh nhất: mở **http://localhost:8080/api/dev/login** (form đăng nhập thử, có nút gọi `/me`, làm mới phiên và đăng xuất; chọn kênh `web` để xem cookie, `mobile` để xem token). Trang này tự tắt khi `NODE_ENV=production`.

Hoặc dùng curl (mobile nhận token, web nhận cookie; `client` là `web` hoặc `mobile`):

```bash
curl -X POST http://localhost:8080/api/v1/auth/otp/request -H 'content-type: application/json' -d '{"phone":"0900000006"}'
curl -X POST http://localhost:8080/api/v1/auth/otp/verify  -H 'content-type: application/json' -d '{"phone":"0900000006","code":"123456","client":"mobile"}'
```

Chưa đăng nhập mà gọi `GET /api/v1/me` thì nhận 401 đúng định dạng lỗi `{code,message,details}`. Hợp đồng đầy đủ nằm ở [docs/api/openapi.yaml](docs/api/openapi.yaml).

### Dev từng phần

| Việc | Lệnh |
|---|---|
| SE1 dev API bằng pnpm (chỉ DB trong Docker) | `pnpm stack:db`, rồi `export DATABASE_URL=postgresql://flygolf:flygolf_local@localhost:55432/flygolf`, `pnpm --dir apps/api db:migrate`, `pnpm --dir apps/api build && pnpm --dir apps/api start` |
| SE2 dev web bằng pnpm (DB và API trong Docker) | `pnpm stack:api`, rồi `pnpm web`; API ở http://localhost:3333 |
| Xem log | `pnpm stack:logs` |
| Dừng, giữ dữ liệu | `pnpm stack:down` |
| Dừng và xoá dữ liệu DB | `pnpm stack:reset` |

Khi chạy `pnpm web` riêng, `next.config.ts` chuyển `/api/*` tới `API_BASE_URL` (mặc định `http://localhost:3333`); qua gateway thì nginx đã tách trước.

Cổng: gateway 8080, web 3000, api 3333, db 55432. Đổi trong `.env` (`GATEWAY_PORT`, `WEB_PORT`, `API_PORT`, `DB_PORT`).

### Không có pnpm

```bash
docker compose -f infrastructure/docker/compose.local.yml up -d --build --wait
docker compose -f infrastructure/docker/compose.local.yml down -v   # dọn
```

### Test

Test cần Postgres cho phép tạo database (dùng DB của stack) và API đã build:

```bash
pnpm stack:db
export DATABASE_URL=postgresql://flygolf:flygolf_local@localhost:55432/flygolf
pnpm --dir apps/api build
pnpm --dir apps/api test        # schema và đăng nhập, khoảng 54 test
```

### Lỗi thường gặp

| Triệu chứng | Cách xử lý |
|---|---|
| `Cannot connect to the Docker daemon` | Mở Docker Desktop, đợi `docker info` chạy được |
| `port is already allocated` | Đổi cổng tương ứng trong `.env` hoặc tắt chương trình đang chiếm cổng |
| Web trả trang bảo trì (503) | api hoặc web chưa healthy: `pnpm stack:logs` |
| Muốn làm lại từ đầu | `pnpm stack:reset`, rồi `pnpm stack:up` |
| Sửa migration mà DB cũ không đổi | Migration đã chạy thì không chạy lại: `pnpm stack:reset` (xoá dữ liệu local) |

## Cài đặt (làm app mobile và web bằng pnpm)

Cần Node 24 (xem `.nvmrc`; `engines` cho phép từ 22), pnpm 12. App mobile cần thêm [FVM](https://fvm.app) (bản Flutter ghim trong `.fvmrc`, cài bằng `fvm install` ở gốc repo), Xcode có iOS Simulator và CocoaPods, Android Studio với JDK 21.

```bash
pnpm install
pnpm mobile        # fvm flutter run trong apps/mobile
pnpm mobile:test   # analyze + test của app mobile
pnpm mobile:gen    # sinh lại token Dart, chữ (slang), model API
pnpm web           # http://localhost:3000
pnpm typecheck
pnpm ui:check      # unslop-anything detect, chỉ chặn lỗi critical
```

Cài thư viện cho app mobile bằng `fvm flutter pub add <gói>` trong `apps/mobile`. App mobile không phải gói pnpm nên `pnpm typecheck`, `pnpm lint`, `pnpm test` không chạy nó; dùng `pnpm mobile:test`. Xem thêm `apps/mobile/AGENTS.md`.

Push notification (T16/T18) dùng FCM, cần dự án Firebase và chạy trên máy thật hoặc emulator có Google Play (0006).

## Quy ước

- `nodeLinker: hoisted` trong `pnpm-workspace.yaml`: đặt từ thời app Expo, giữ để không đổi cách cài của web và api.
- pnpm chặn gói phát hành dưới 24 giờ (minimumReleaseAge). Gói mới phải đợi đủ thời gian này mới cài được. Next hiện ghim ở 16.5.0.
- Token: sửa ở `packages/tokens/src/index.ts`, rồi cập nhật khối `@theme` trong `apps/web/src/app/globals.css` và chạy `pnpm tokens:dart` cho mobile.
- Thiết kế: quyết định thiết kế nằm trong `AGENTS.md`. `pnpm ui:check` chạy unslop-anything 3.4.1 qua npx; cảnh báo có chủ đích được tắt bằng comment `unslop-anything-ignore <rule-id>` ngay trong code.
