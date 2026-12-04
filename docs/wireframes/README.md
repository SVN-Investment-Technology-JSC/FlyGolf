# Wireframe T01

Wireframe low-fi cho 8 màn chính của MVP. Dùng để chốt bố cục, luồng và dữ liệu cần từ API, không phải thiết kế cuối (thiết kế thật ở T03 trở đi).

## Xem

```bash
npx -y serve docs/wireframes -l 4310
# mở http://localhost:4310
```

Hoặc mở thẳng bất kỳ file `.html` nào (double-click, Quick Look, preview trong IDE, gửi riêng một file): CSS đã nhúng sẵn trong từng file nên vẫn đúng khung điện thoại/web. Font Inter tải từ Google Fonts, khi không có mạng sẽ dùng font hệ thống.

## File

| File | Màn | Đầu việc |
|---|---|---|
| `s1-kham-pha-san.html` | Khám phá sân | T09 |
| `s2-chi-tiet-san.html` | Chi tiết sân | T09 |
| `s3-danh-sach-flight.html` | Danh sách Flight | T11 |
| `s4-chi-tiet-flight.html` | Chi tiết Flight | T11, T17 |
| `s5-tao-flight.html` | Tạo Flight | T11 |
| `s6-chuyen-cua-toi.html` | Chuyến của tôi | T18 |
| `s7-portal-yeu-cau-san.html` | Portal: Yêu cầu sân | T17 |
| `s8-admin-xac-minh-doi-tac.html` | Admin: Xác minh đối tác | T21 |

## Quy ước

- **Khung:** điện thoại 390×844 cho app và Portal; desktop 1280 cho Portal và Admin.
- **Biến thể:** mỗi màn đặt các trạng thái cạnh nhau: bình thường, đang tải, rỗng, lỗi, và biến thể theo vai trò hoặc trạng thái nghiệp vụ.
- **Chú thích trường** `‹...›` (chữ xanh nền xanh nhạt): tên trường trong `docs/api/openapi.yaml`, theo dạng `<schema>.<field>`. Ví dụ `course.priceUpdatedAt`. Nút ở đầu trang ẩn/hiện chú thích.
- **Màu:** chỉ dùng biến CSS ánh xạ `packages/tokens` (`wireframe.css`). Không thêm mã màu mới.
- **Sửa CSS:** sửa `wireframe.css` rồi chạy `python3 docs/wireframes/sync-css.py` để nhúng lại vào mọi file HTML. Không sửa tay khối `<style id="wireframe-css">`.
- **Icon:** ô vuông viền xám là chỗ đặt icon. Không dùng emoji.
- **Tag trạng thái** luôn có chữ, nhãn lấy từ `statusTag` trong tokens.
- **Nút chính** ở đáy, cao 52. Nút quan trọng có biến thể "đang xử lý" (chống bấm lặp).
