# 0004. Lưu ý trong quá trình triển khai

- **Mục đích:** ghi lại các điểm cần nhớ khi triển khai: cách làm tạm, đánh đổi đã chấp nhận, việc còn phải kiểm lại. Đây không phải quyết định sản phẩm. Quyết định cần SE1 hoặc PO chốt ghi ở file quyết định riêng.
- **Người lập:** SE2 · **Ngày lập:** 2026-12-07
- **Liên quan:** `0002-se2-technical-decisions.md`; 0003 (phiên đăng nhập trên web, SE1 chốt 07/12)

Cách ghi:
- Mỗi lưu ý một mục `## Nxx`, đánh số tăng dần, không dùng lại số cũ. Thêm một dòng vào bảng Tóm tắt.
- Trạng thái: **Mở** (còn việc phải làm), **Đã xử lý** (ghi ngày, commit hoặc PR), **Bỏ** (ghi lý do).
- Đã xử lý thì không xoá mục. Chỉ đổi Trạng thái và điền mục **Kết quả**.
- Khi một task trong tracker chạm tới lưu ý, ghi mã lưu ý (ví dụ `0004-N1`) vào `note` của sub-task đó.

## Tóm tắt

| Mã | Ngày | Task | Lưu ý | Việc cần làm | Khi nào | Trạng thái |
|---|---|---|---|---|---|---|
| N1 | 2026-12-07 | T05 | 9 trang giữ chỗ Portal/Admin tắt kiểm tra điều hướng tức thì (`instant = false`) | Hỏi SE1 proxy có biết vai trò từ cookie không; bỏ dòng này và kiểm lại khi làm màn thật | Hỏi trước trưa 09/12; bỏ ở T15, T17, T21 và các màn Admin | Mở |
| N2 | 2026-12-07 | T05 | Dữ liệu gửi cho người sai vai trò còn chữ của trang Portal/Admin (đã xác nhận cả trên bản production, 09/12) | Gỡ hẳn khi proxy biết vai trò (N1); màn thật không đưa dữ liệu nhạy cảm vào phần tĩnh | Theo N1; kiểm lại ở T15, T17, T21 | Mở |
| N3 | 2026-12-08 | T07 | App tạm không lưu và không gửi token sau khi đăng nhập; API bản dev cho qua request không có token (`AUTH_DEV_BYPASS`, SE1) | Lưu token bằng `expo-secure-store`, gửi Bearer, làm mới khi `401` | T07 | Bỏ (08/12: giữ token, staging tắt cách cho qua) |
| N4 | 2026-12-08 | T07 | Tạm bỏ OTP thực tế (SMS thật); local và staging dùng OTP cố định `123456`, phiên và token vẫn thật | Đổi sang SMS (hoặc OTP email) khi PO chốt nhà cung cấp; kiểm gợi ý mã từ SMS | Khi có nhà cung cấp SMS (PO-3) | Mở |
| N5 | 2026-12-09 | T07 (EP1.10) | App và web có hai ngôn ngữ; điều khoản và chính sách riêng tư hiện là văn bản tạm, có bản tiếng Anh do SE2 dịch | Khi PO giao văn bản thật (PO-7, D13) phải có cả bản tiếng Anh, hoặc PO chốt bản tiếng Anh chỉ dẫn về bản tiếng Việt | 18/12 (hạn D13) | Mở |

---

## N1. Trang Portal/Admin đặt `instant = false`

- **Trạng thái:** Mở
- **Task:** T05 (`EP1.3.T05.S4`) · commit `a50af70`
- **Tệp:** 9 trang trong `apps/web/src/app/portal/*/page.tsx` và `apps/web/src/app/admin/*/page.tsx`; `apps/web/src/components/app-shell/role-gate.tsx`

**Bối cảnh.**
- Next 16 (`cacheComponents`) kiểm tra khi dev xem bấm chuyển trang có hiện ra ngay không.
- Khi người sai vai trò mở trang Portal hoặc Admin, `RoleGate` không render trang. Next coi đó là trang bị bỏ và in lỗi đỏ trong console: "Could not validate that a segment in your UI has instant navigation".
- Chặn quyền vẫn đúng. Lỗi chỉ có ở bản dev.

**Cách làm hiện tại.**
- Người sai vai trò bị chuyển sang `/forbidden`, một trang riêng nằm ngoài khung Portal/Admin.
- 9 trang giữ chỗ đặt `export const instant = false`.

**Các cách đã thử và bỏ.**
- Chỉ chuyển sang `/forbidden`: lỗi vẫn còn, đổi thành "target segment was prevented from rendering".
- Đặt `instant = false` ở `layout.tsx` của khu vực: lỗi vẫn còn.
- Render trang song song với `RoleGate`: hết lỗi, nhưng HTML gửi cho người sai vai trò có nội dung trang ở dạng ẩn.

**Đánh đổi đã chấp nhận.**
- Next không cảnh báo khi 9 trang này điều hướng chậm, ví dụ một trang đọc cookie hoặc chờ dữ liệu ngoài `<Suspense>`. Dòng này chỉ tắt cảnh báo, không tự làm trang chậm đi.
- URL đổi thành `/forbidden`, nên người dùng mất đường dẫn định vào. Đăng nhập lại bằng tài khoản đúng vai trò không tự quay lại trang đó.
- `/forbidden` trả mã 200, không phải 403.

**Liên quan tới 0003 (SE1 chốt 07/12).**
- 0003-C2: proxy cho vào khi có `fg_session` hoặc `fg_session_exp`, không biết vai trò. Vai trò chỉ biết sau khi trang gọi `GET /me` (0003-C1), tức là trong lúc render. Với phiên thật, cách chặn vẫn như hiện tại, nên N1 vẫn còn.
- 0003-C4 ghi "`proxy.ts` và `GET /me` chuyển về trang không có quyền", nhưng không nói proxy biết vai trò bằng cách nào. Câu này chưa khớp với 0003-C2.
- 0003-C4: `golfer` không vào web, admin không vào Portal, `partner` chưa có sân vẫn vào Portal. Khớp với `canAccess` hiện tại, không cần sửa.

**Việc cần làm.**
- Hỏi SE1 trước trưa 09/12 (hạn SE1 cập nhật `openapi.yaml`): proxy có biết vai trò từ cookie được không? Hai khả năng: `fg_session` là JWT chứa vai trò và web có khoá để kiểm chữ ký; hoặc thêm một cookie vai trò có chữ ký.
  - Nếu được: chặn vai trò ngay trong `proxy.ts`, trước khi render. Khi đó bỏ được `instant = false` ở 9 trang, và giải quyết luôn N2.
  - Nếu không: giữ cách hiện tại, sửa lại câu trong 0003-C4 cho khớp với C2.
- Khi thay trang giữ chỗ bằng màn thật (T15, T17, T21, các màn Admin), thử bỏ `instant = false` và chạy lại kiểm tra sai vai trò trên bản dev.
- Tuỳ chọn: gắn `?from=<đường dẫn>` vào `/forbidden` để quay lại trang cũ sau khi đăng nhập lại.

**Kết quả:** (điền khi xử lý)

---

## N2. Bản dev gửi chữ của trang cho người sai vai trò

- **Trạng thái:** Mở
- **Task:** T05 (`EP1.3.T05.S4`) · ghi nhận ở Run v2

**Bối cảnh.**
- Ở bản dev, khi người sai vai trò mở `/portal/requests`, trình duyệt bị chuyển sang `/forbidden` và trang không hiện ra.
- Dữ liệu RSC gửi về vẫn có chữ của trang giữ chỗ, ví dụ tiêu đề "Yêu cầu sân". Hiện tượng này có từ Run v1, không do cách làm ở N1 gây ra.
- Chưa kiểm được trên bản production vì bản production chưa có phiên để vào với vai trò sai.

**Vì sao chưa phải lỗi bảo mật.**
- Trang hiện chỉ có chữ tĩnh.
- Màn thật lấy dữ liệu qua API. Theo 0003-C4, `/admin/*` gọi bằng vai trò khác và `/partner/*` vào sân không được cấp đều trả `403` (NFR-01, `docs/api/conventions.md` mục 6).

**Liên quan tới 0003 (SE1 chốt 07/12).**
- 0003 không giải quyết N2: vai trò vẫn chỉ biết khi trang gọi `GET /me` trong lúc render (0003-C1, C2), nên trang vẫn được dựng trước khi bị chặn.
- 0003 cho đủ điều kiện để kiểm N2 trên bản production: SE1 cấp tài khoản test bốn vai trò, kèm một `partner` chưa có sân (08/12, D04), và biến `API_URL` cho rewrites (local `http://localhost:3333`).
- Nếu proxy biết được vai trò (câu hỏi ở N1), N2 hết luôn, vì người sai vai trò bị chặn trước khi render.

**Việc cần làm.**
- Khi có tài khoản test và `API_URL` (T07), chạy bản production, vào bằng tài khoản sai vai trò và kiểm dữ liệu trả về có chữ hoặc dữ liệu của trang không.
- Màn thật không đưa dữ liệu nhạy cảm vào phần tĩnh của trang. Dữ liệu luôn lấy qua API bằng phiên của người dùng.

**Kết quả kiểm trên bản production (2026-12-09, T07).**
- Cách kiểm: `next build` + `next start`, đăng nhập thật bằng OTP với đối tác chưa có sân (0900000003), vận hành (0900000005), golfer (0911000018); mở khu không thuộc vai trò, đọc HTML và dữ liệu RSC khi chuyển trang (`RSC: 1`).
- Trang không hiện ra: HTML không có tiêu đề, danh sách hay menu của khu đó; chuyển trang phía client trả 307. Đúng vai trò thì thấy đủ.
- Nhưng HTML vẫn có chữ của trang giữ chỗ trong dữ liệu RSC gửi kèm (tiêu đề, đầu việc, các dòng mô tả). Hiện tượng của bản dev có cả ở production.
- Lúc kiểm phát hiện thêm một chỗ lộ do đa ngôn ngữ (PR #30): mọi trang, kể cả `/login` công khai, gửi cả file `messages/vi.json` xuống trình duyệt (chữ mọi màn Portal/Admin, câu gợi ý dev có số điện thoại test). Đã sửa trong PR #30: chỉ gửi khoá của component client (`src/i18n/client-messages.ts`), tên menu dịch ở server; có test chặn.
- Giữ **Mở**: phần còn lại chỉ là chữ tĩnh, dữ liệu thật vẫn qua API với phiên của người dùng (sai vai trò trả 403). Gỡ hẳn khi proxy biết vai trò (N1).

**Kết quả:** (điền khi xử lý)

---

## N3. App tạm bỏ qua token sau khi đăng nhập

- **Trạng thái:** Bỏ (2026-12-08), xem **Kết quả**
- **Task:** T07 (`EP1.4.T07.S7`) · theo quyết định của SE1 (PR #26, commit `a23a9dc`)
- **Tệp:** `apps/api/src/auth/auth.guard.ts`, `tools/dev.mjs`; phía app: lớp phiên trong `apps/mobile/lib/auth`, `apps/mobile/lib/api` (trước 0006: `apps/mobile/src/lib/auth`)

**Bối cảnh.**
- SE1 thêm cách cho qua ở bản dev: khi `NODE_ENV=development` và `AUTH_DEV_BYPASS=true`, request **không có token** vẫn qua guard. `pnpm dev` bật sẵn biến này.
- Theo đó T07 tạm bỏ phần token sau khi đăng nhập: đăng nhập OTP vẫn gọi thật (`/auth/otp/request`, `/auth/otp/verify`), nhưng app không lưu `tokens` trả về, không gửi `Authorization: Bearer`, không gọi `/auth/refresh`.

**Cách làm hiện tại.**
- Sau `verify`, app giữ `user` (`Me`) trong bộ nhớ để vào tab. Tắt app là phải đăng nhập lại.
- Đăng xuất chỉ xoá trạng thái trong app.

**Giới hạn của cách cho qua (đọc từ code `a23a9dc`).**
- Guard trả `true` mà không gán `req.auth`. Endpoint cần biết người gọi (ví dụ `GET /me` đọc `req.auth.userId`) sẽ lỗi `500`, không phải `401`. App không gọi `GET /me` khi chưa có token.
- Kiểm vai trò (`@Roles`) nằm sau bước cho qua, nên request không token **bỏ qua cả kiểm vai trò**. Test phân quyền phải gửi token thật.
- Chỉ chạy khi `NODE_ENV=development`. Môi trường test và production vẫn bắt đăng nhập.
- **Staging tạm bật `AUTH_DEV_BYPASS`** (SE2 quyết 08/12), vì chưa cần đăng nhập OTP thật trên staging. Muốn có tác dụng, staging phải chạy `NODE_ENV=development` hoặc SE1 đổi điều kiện bật (hỏi trong `docs/feat-t07-mobile-auth/Cần_xác_nhận_cho_T07.md`, Q8).
- Staging bật cách cho qua thì ai có URL cũng gọi được API không cần đăng nhập: staging chỉ nên có dữ liệu mẫu trong thời gian này.

**Việc cần làm.**
- Làm lại S7: lưu token bằng `expo-secure-store`, gửi Bearer, làm mới một lần dùng chung khi `401` (thiết kế ở plan T07 bản 2, mục 3.3).
- Hỏi SE1 mốc tắt cách cho qua ở local và staging.
- Khi làm lại, chạy các case UI-11 (mở lại app), UI-13 (đăng xuất), UI-15 (token hết hạn), BE-04, BE-05.

**Kết quả:** Bỏ, 2026-12-08, chưa làm theo cách tạm này.
- SE2 quyết: **giữ token** như thiết kế (plan T07 bản 2, mục 3.3): lưu bằng `expo-secure-store`, gửi `Authorization: Bearer`, làm mới một lần dùng chung khi `401`, đăng xuất gọi `POST /auth/logout`.
- 2026-12-10 (0006): app Flutter giữ cùng cách, token lưu bằng `flutter_secure_storage`.
- **Staging tắt `AUTH_DEV_BYPASS`.** PR #28 của SE1 (chưa merge lúc ghi) cũng bỏ `AUTH_DEV_BYPASS` khỏi `tools/dev.mjs`, nên `pnpm dev` ở local cũng bắt đăng nhập.
- Endpoint hồ sơ mới ở PR #28 (`PATCH /me/profile`, `POST /me/avatar`) đọc `req.auth.userId`, nên dù có cho qua vẫn phải có token.
- Code cho qua vẫn còn trong `auth.guard.ts` (chỉ chạy khi `NODE_ENV=development` và `AUTH_DEV_BYPASS=true`); các lưu ý ở trên vẫn đúng nếu ai bật lại biến này.

---

## N4. Tạm bỏ OTP thực tế, dùng OTP dummy

- **Trạng thái:** Mở
- **Task:** T07 (`EP1.4.T07.S8`, điều kiện xong của T07)
- **Tệp:** `apps/api/src/auth/auth.config.ts` (`AUTH_DEV_FIXED_OTP`), `apps/api/src/auth/otp-sender.ts`, `tools/dev.mjs`

**Bối cảnh.**
- Chưa có nhà cung cấp SMS (PO-3): API chỉ ghi mã ra log, không gửi tin nhắn (`LogOtpSender`).
- T07 vì vậy tạm bỏ phần OTP thực tế, chỉ dùng OTP dummy.
- 2026-12-08 SE2 quyết: **staging cũng đặt cứng OTP**; staging tắt cách cho qua, token giữ như thật (xem N3).

**Cách làm hiện tại.**
- App gọi `POST /auth/otp/request` và `POST /auth/otp/verify` thật, ở local (`pnpm dev`) và staging. Phiên, token, làm mới token đều thật.
- Mã luôn là `123456` (`AUTH_DEV_FIXED_OTP`). Không có SMS gửi tới điện thoại.
- **Ràng buộc:** `auth.config.ts` từ chối khởi động nếu đặt `AUTH_DEV_FIXED_OTP` khi `NODE_ENV=production`. SE1 trả lời 08/12 (Q8 trong `docs/feat-t07-mobile-auth/Cần_xác_nhận_cho_T07.md`): staging chạy `NODE_ENV=staging` (hoặc `APP_ENV=staging`) kèm `AUTH_DEV_FIXED_OTP=123456` và `AUTH_JWT_SECRET`; staging chỉ có dữ liệu mẫu. Chưa có URL staging (chờ T02).
- Màn OTP vẫn giữ `textContentType="oneTimeCode"` và `autoComplete="sms-otp"`, nhưng chưa kiểm được vì không có SMS.

**Đánh đổi đã chấp nhận.**
- S8 (đăng nhập trên staging) làm được với OTP cố định khi có URL staging, nhưng chưa đúng nghĩa "OTP thật" (không có SMS) trong điều kiện xong của tracker.
- Chưa kiểm: gợi ý mã từ SMS trên iOS và Android (UI-16), độ trễ và lỗi của nhà cung cấp SMS.
- Ai biết số tài khoản test trên staging đều đăng nhập được bằng `123456`: staging chỉ nên có dữ liệu mẫu.

**Việc cần làm.**
- Khi có URL staging: chạy S8 (UI-19) trên iPhone và Android thật với OTP cố định.
- Khi PO chọn nhà cung cấp SMS (hoặc OTP email dự phòng): bỏ OTP cố định ở staging, chạy UI-16 với SMS thật.

**Kết quả:** (điền khi xử lý)

---

## N5. Văn bản điều khoản cần cả bản tiếng Anh

- **Trạng thái:** Mở
- **Task:** T07 (`EP1.4.T07.S4`), EP1.10 (đa ngôn ngữ) · phụ thuộc D13 (PO-7)
- **Tệp:** `apps/mobile/lib/i18n/vi.json`, `en.json` (`legal.terms`, `legal.privacy`); `apps/mobile/lib/util/legal.dart` (`termsVersion`). Trước 0006: `apps/mobile/src/i18n/locales/`, `apps/mobile/src/lib/legal.ts`

**Bối cảnh.**
- Từ 09/12 app và web có tiếng Việt và tiếng Anh (`docs/decisions/0005-i18n-vi-en.md`). Màn Điều khoản và Chính sách riêng tư hiện theo ngôn ngữ người dùng chọn.
- Văn bản hiện tại là bản tạm của T07. Bản tiếng Anh do SE2 dịch từ bản tạm, chưa qua PO hay pháp chế.
- PO giao văn bản thật trước 18/12 (D13). Nếu chỉ có tiếng Việt, người chọn English sẽ thấy bản tạm tiếng Anh, khác nội dung đã đồng ý.

**Yêu cầu gửi PO.**
- Giao văn bản thật ở cả hai ngôn ngữ, cùng số phiên bản.
- Hoặc chốt: bản tiếng Anh chỉ là bản dịch tham khảo, bản tiếng Việt có hiệu lực; khi đó màn tiếng Anh ghi rõ câu này và dẫn tới bản tiếng Việt.

**Việc cần làm khi nhận văn bản.**
- Thay `legal.*` trong cả `vi.json` và `en.json` (cùng số đoạn), tăng `TERMS_VERSION`.
- Test bộ khoá (`i18n.test.ts`) bắt lỗi nếu hai bản lệch số đoạn.

**Kết quả:** (điền khi xử lý)
