# 0003. Phiên đăng nhập trên web: endpoint, cookie, đăng xuất, khu vực theo vai trò

- **Người chốt:** SE1 (T06)
- **Ngày:** 2026-12-07
- **Trạng thái:** SE1 đã chốt và đã hiện thực (hợp đồng, migration `0002`, mã T06); chờ SE2 xác nhận phần việc phía web (T05, T07)
- **Căn cứ:** `0002-se2-technical-decisions.md` mục S2 (mobile Bearer, web cookie `httpOnly`), `docs/api/conventions.md` mục 6 và 7. Cách làm cookie tham khảo từ `enterprise-platform` (`session-cookies.ts`, `platform-identity.controller.ts`, `proxy.ts`).
- **Việc thực hiện:** SE1 cập nhật `docs/api/openapi.yaml` và `conventions.md` mục 7 kèm T06, hạn trưa 09/12.

## Tóm tắt

| Mục | Quyết định |
|---|---|
| C1 | `GET /me` trả `id`, `displayName`, `avatarUrl`, `roles[]`; không tự làm mới phiên; làm mới bằng `POST /auth/refresh`. **Một người có nhiều vai trò** (PO 07/12), vai trò không nằm trong token |
| C2 | Bốn cookie `fg_session`, `fg_refresh`, `fg_csrf`, `fg_session_exp`; `SameSite=Lax`; `Secure` theo `AUTH_COOKIE_SECURE`; CSRF double-submit |
| C3 | `POST /auth/logout` trả `204`, idempotent, xoá cả bốn cookie |
| C4 | `/portal/*` cho `partner`; `/admin/*` cho `admin_manager`, `admin_operator`; `partner` chưa có sân vẫn vào Portal |

## C1. Người dùng hiện tại và làm mới phiên

**`GET /me`** (tiền tố `/api/v1`)

```json
{ "id": "…", "displayName": "Nguyễn Lan", "avatarUrl": null, "roles": ["partner"] }
```

- `roles` là mảng và **một tài khoản có thể có nhiều vai trò** (PO, 07/12/2026), ví dụ `golfer` và `partner`. Quản trị và Vận hành loại trừ nhau (FR-53).
- **Vai trò không nằm trong token.** Guard đọc `users.roles` từ DB ở mỗi request, nên thêm hay bớt vai trò (ví dụ khi admin duyệt yêu cầu nhận quyền sân) có hiệu lực ngay: không cần đăng nhập lại, không cần làm mới token, không thu hồi phiên.
- Chưa đăng nhập hoặc token hết hạn: `401 UNAUTHENTICATED`.
- `GET /me` không tự làm mới phiên. Nhận `401` thì client gọi **`POST /auth/refresh`** (kèm `X-CSRF-Token`, xem C2). Thành công: API đặt lại cookie và trả `Me` trong body, client dùng luôn.
- Lý do: Server Component của Next không đặt được cookie.
- Chưa thêm `mfaVerified` và `partnerCourses` vào `Me`. Khi cần (T21, T22, T17) chỉ thêm trường mới, không đổi trường cũ.

## C2. Cookie phiên trên web

| Cookie | Nội dung | `httpOnly` | `Path` | Sống |
|---|---|---|---|---|
| `fg_session` | access token | có | `/` | 30 phút |
| `fg_refresh` | refresh token | có | `/api/v1/auth` | 30 ngày |
| `fg_csrf` | mã CSRF | không | `/` | 30 ngày |
| `fg_session_exp` | thời điểm hết hạn access (epoch ms) | không | `/` | 30 ngày |

Cả bốn: `SameSite=Lax`.

- **`Secure`:** theo biến `AUTH_COOKIE_SECURE`, mặc định bật ở production. Local và staging chưa có HTTPS thì tắt. Giá trị khác `true` hoặc `false` thì API từ chối khởi động.
- **CSRF (double-submit):** web đọc `fg_csrf` và gửi lại header `X-CSRF-Token`; API so khớp với cookie. Bắt buộc ở `POST /auth/refresh` và `POST /auth/logout` khi dùng cookie. Request dùng `Authorization: Bearer` (mobile) được miễn. Các POST đổi dữ liệu khác dựa vào `SameSite=Lax` và API kiểm thêm header `Origin`.
- **Refresh token:** xoay vòng mỗi lần làm mới; API chỉ lưu băm.
- **Proxy của Next:** `fg_refresh` có `Path` hẹp nên proxy không thấy. Proxy cho vào khi có `fg_session` **hoặc** `fg_session_exp`; trang gọi `GET /me`, gặp `401` thì gọi `POST /auth/refresh`; refresh thất bại mới chuyển về `/login`. `fg_session_exp` cũng để trình duyệt hẹn giờ làm mới trước khi hết hạn.
- **Ai đặt cookie:** chỉ API, qua response (đi qua rewrites `/api/*`). Web chỉ đọc `fg_csrf` và `fg_session_exp`.
- API nhận cả cookie lẫn Bearer; có cả hai thì ưu tiên Bearer.
- Giới hạn tần suất theo IP cho đăng nhập và `refresh` (T06, T22).

## C3. Đăng xuất

**`POST /auth/logout`** trả `204`, không có body.

- Huỷ phiên ở server (refresh token cũ dùng lại không được).
- Xoá cả bốn cookie bằng `Set-Cookie` có `Max-Age=0`, **cùng `Path`** với lúc đặt (`fg_refresh` là `/api/v1/auth`, ba cookie còn lại `/`).
- Dùng cookie thì cần `X-CSRF-Token`; dùng Bearer thì không.
- Idempotent: đã đăng xuất hoặc token hết hạn vẫn trả `204` và vẫn xoá cookie, nên nút Đăng xuất không báo lỗi.
- Mobile gọi kèm `DELETE /me/devices/{expoPushToken}` (0002-S4).

## C4. Khu vực web theo vai trò

| Khu vực | Vai trò được vào | Endpoint API |
|---|---|---|
| `/portal/*` | `partner` | `/partner/*` |
| `/admin/*` | `admin_manager`, `admin_operator` | `/admin/*` |

- `golfer` không vào được web; `proxy.ts` và `GET /me` chuyển về trang không có quyền.
- Admin không vào Portal. Admin có hàng "Yêu cầu sân" riêng (FR-41).
- **`partner` chưa được cấp quyền sân nào vẫn vào `/portal`:** đăng ký nhận quyền sân (T15) nằm trong Portal. Màn đầu là "chờ xác minh" và gửi yêu cầu nhận quyền, chưa có bộ chọn sân.
- Quyền theo từng sân do API kiểm bằng quyền sân còn hiệu lực: `/partner/*` vào sân không được cấp trả `403`; `/admin/*` bằng vai trò khác trả `403`.
- Phân quyền Quản trị và Vận hành theo thao tác (FR-53) thuộc T21, T22.

## Việc phát sinh

| Việc | Người | Hạn |
|---|---|---|
| Thêm `Me`, `GET /me`, `POST /auth/refresh`, `POST /auth/logout` và các endpoint OTP vào `openapi.yaml`; cập nhật `conventions.md` mục 7 | SE1 | trưa 09/12 (T06) |
| Đọc `fg_csrf` và gắn `X-CSRF-Token` ở hai lệnh gọi refresh và logout; sửa `proxy.ts` theo C2 | SE2 | T05, T07 |
| Tài khoản test cho bốn vai trò (kèm một `partner` chưa có sân), OTP cố định chỉ ở dev và test | SE1 | 08/12 (D04) |
| Biến `API_URL` cho rewrites: local `http://localhost:3333`; staging báo khi T02 xong | SE1 | khi T02 xong |

## Đã xử lý (chênh lệch với schema và API)

Đối chiếu ngày 07/12/2026, xử lý cùng ngày trên nhánh `feat/t06-auth` theo thứ tự: hợp đồng, migration, mã.

### Hợp đồng API (`docs/api`)

| Mục | Kết quả |
|---|---|
| `GET /me`, `Me`, `AccountRole` | Đã thêm. `Me` gồm `id`, `displayName`, `avatarUrl`, `roles[]` |
| `POST /auth/otp/request`, `POST /auth/otp/verify` | Đã thêm. `client: web` nhận cookie, `client: mobile` nhận `tokens` trong body. Tài khoản mới bắt buộc `displayName` và `termsVersion` |
| `POST /auth/refresh`, `POST /auth/logout` | Đã thêm. Refresh trả `AuthSession`; logout trả `204`, idempotent |
| `cookieAuth`, header `X-CSRF-Token`, `Set-Cookie` | Đã thêm vào `securitySchemes`, `parameters`, `headers`; `security` toàn cục nhận Bearer hoặc cookie; endpoint đăng nhập dùng `security: []` |
| Lỗi OTP | Theo `conventions.md` mục 6, không thêm mã lỗi: sai hoặc hết hạn là `422 VALIDATION_FAILED` (`field: code`, `INVALID` hoặc `EXPIRED`); thiếu tên hoặc điều khoản là `REQUIRED`; sai CSRF là `403 FORBIDDEN`; quá số lần là `429 RATE_LIMITED` |
| `conventions.md` mục 7 | Viết lại theo C1 đến C4, thêm quy tắc nhiều vai trò |
| `POST/DELETE /me/devices` | Chưa thêm; đi cùng T16 |

### Schema (migration `0002_auth_sessions_roles.sql`)

| Mục | Kết quả |
|---|---|
| `users.role` thành `users.roles text[]` | Đã đổi, dữ liệu cũ chuyển `ARRAY[role]`. CHECK: không rỗng; Quản trị và Vận hành loại trừ nhau |
| `sessions` | Đã thêm `channel`, `refresh_token_hash` (duy nhất), `csrf_token_hash`, `rotated_at`, `last_used_at` |
| `mfa_verified_at` (2FA admin) | Chưa thêm; làm cùng T22 |
| Bảng token đẩy | Chưa thêm; đi cùng T16 (S-7) |
| Giới hạn tần suất `refresh` | Giữ trong bộ nhớ một tiến trình (đủ cho MVP một bản API) |

### Mã API (`apps/api/src`)

- Module `auth`: OTP (băm HMAC, tối đa 5 lần thử, gửi lại sau 60 giây, tối đa 5 mã mỗi giờ mỗi số), phiên, xoay refresh token, đăng xuất, guard toàn cục (`@Public()`, `@Roles()`), cookie và CSRF.
- Access token là JWT HS256 chỉ mang `sub` và `sid`; guard kiểm phiên chưa thu hồi và đọc vai trò từ DB.
- Bộ lọc lỗi toàn cục trả `{ code, message, details }`.
- Tiền tố: `/api/health` giữ nguyên; endpoint nghiệp vụ nằm dưới `/api/v1` (controller đặt `@Controller('v1')`).
- Chưa có nhà cung cấp SMS (PO-3): `LogOtpSender` ghi mã ra nhật ký ở dev và test, không ghi ở production. Thêm nhà cung cấp bằng một lớp implement `OtpSender`.

### Biến môi trường

| Biến | Ý nghĩa |
|---|---|
| `AUTH_JWT_SECRET` | Khóa ký access token; bắt buộc ở production, ít nhất 32 ký tự. Dev và test dùng khóa tạm |
| `AUTH_COOKIE_SECURE` | `true` hoặc `false`; mặc định bật ở production. Local và staging chưa có HTTPS thì đặt `false` |
| `AUTH_DEV_FIXED_OTP` | OTP cố định 6 số cho dev; từ chối khởi động nếu đặt ở production |
| `AUTH_ALLOWED_ORIGINS` | Danh sách `Origin` được phép (cách nhau bằng dấu phẩy); đã đặt thì request đổi dữ liệu dùng cookie từ nguồn khác bị 403. Chưa đặt thì không kiểm |
| `TRUST_PROXY` | Số tầng reverse proxy (ví dụ `1`) để lấy đúng IP khách cho giới hạn tần suất |

`compose.local.yml` đặt `NODE_ENV=development`, `AUTH_DEV_FIXED_OTP=123456`, `AUTH_COOKIE_SECURE=false` cho máy local (Dockerfile mặc định `NODE_ENV=production`).

## Còn mở

- **Chống dùng lại refresh token cũ:** không làm. Refresh token chỉ dùng một lần (dùng lại trả 401), nhưng không huỷ cả phiên khi phát hiện dùng lại, vì hai tab trình duyệt làm mới cùng lúc sẽ gây huỷ nhầm. Xem lại khi T22.
- **`AUTH_ALLOWED_ORIGINS`:** SE1 và SE2 điền giá trị thật khi có tên miền staging và Portal.
- **Nhà cung cấp SMS (PO-3):** chưa chọn; nếu không có thì dùng OTP email (T06 dự phòng, chưa làm).
- **Tài khoản `partner` và `admin`:** hiện chỉ tạo bằng OTP thành `golfer`. Thêm vai trò `partner` khi admin duyệt yêu cầu nhận quyền sân (T12); tài khoản admin do dữ liệu mẫu hoặc script tạo.
- **Tài khoản test và dữ liệu mẫu dev** cho bốn vai trò (kèm một `partner` chưa có sân): chưa tạo.
