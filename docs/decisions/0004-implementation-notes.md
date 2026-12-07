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
| N2 | 2026-12-07 | T05 | Bản dev: dữ liệu gửi cho người sai vai trò còn chữ của trang Portal/Admin | Kiểm lại trên bản production với phiên thật | Khi có tài khoản test (08/12) và `API_URL`; làm ở T07 | Mở |

---

## N1. Trang Portal/Admin đặt `instant = false`

- **Trạng thái:** Mở
- **Task:** T05 (`EP1.3.T05.S4`) · commit `bc82d97`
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

**Kết quả:** (điền khi xử lý)
