# FlyGolf: epic và việc của SE1 cho Jira

Nguồn: Kế hoạch triển khai v4 và Backlog BRD v4 (việc của SE1 trong T01–T34, 03/12/2026–07/01/2027). Mỗi giai đoạn là một epic; mỗi việc T là một task con.

| Epic | Giai đoạn | Mốc | Thời gian | Việc | Công |
|---|---|---|---|---|---|
| E1 | Khởi đầu và hạ tầng | M1 | 03/12–07/12 | T01, T02, T04 | 3 |
| E2 | Danh tính và API sân | M1 | 08/12–10/12 | T06, T08 | 3 |
| E3 | API Flight | M1 | 11/12–16/12 | T10, T13 | 2.5 |
| E4 | Đối tác và yêu cầu sân | M1-M2 | 15/12–17/12 | T12, T14 | 2.5 |
| E5 | Thông báo, an toàn và đo lường | M2 | 18/12–23/12 | T16, T19, T20, T22 | 3.5 |
| E6 | Mở pilot, vận hành và nghiệm thu | M2-M4 | 24/12–06/01 | T25, T26, T32, T33, T34 | 5.5 |
| E7 | Mở rộng P1 (cắt được khi trễ) | P1 | 29/12–31/12 | T27, T30 | 2.5 |

## E1. Khởi đầu và hạ tầng (M1, 03/12–07/12)

Chốt thiết kế chung, repo, CI/CD, môi trường, sao lưu, giám sát, schema và migration.

| Mã | Việc | Người | Công | Hạn | Phụ thuộc |
|---|---|---|---|---|---|
| T01 | Khởi động: chốt vòng đời trạng thái, schema, hợp đồng API, wireframe 8 màn chính, các quyết định mục 6 | Cả đội | 1 | 03/12 | - |
| T02 | Repo, CI/CD, môi trường staging và pilot; sao lưu DB hằng ngày; giám sát lỗi và uptime có cảnh báo | SE1 | 1 | 04/12 | T01 |
| T04 | Schema và migration, dữ liệu mẫu | SE1 | 1 | 07/12 | T02 |

## E2. Danh tính và API sân (M1, 08/12–10/12)

Đăng nhập OTP, phiên, vai trò; API danh bạ sân, giá, trạng thái, quyền theo sân.

| Mã | Việc | Người | Công | Hạn | Phụ thuộc |
|---|---|---|---|---|---|
| T06 | Đăng nhập OTP số điện thoại (email dự phòng), phiên, vai trò, giới hạn OTP, lưu phiên bản điều khoản | SE1 | 1.5 | 09/12 | T04 |
| T08 | API sân: danh bạ, tìm theo tên và khu vực, chi tiết, trạng thái, bảo trì, giá tham khảo, quyền theo sân | SE1 | 1.5 | 10/12 | T06 |

## E3. API Flight (M1, 11/12–16/12)

Vòng đời Flight, xin vào, duyệt, rút, duyệt suất cuối nguyên tử, test đồng thời; chia sẻ liên hệ.

| Mã | Việc | Người | Công | Hạn | Phụ thuộc |
|---|---|---|---|---|---|
| T10 | API Flight: tạo, sửa, đóng tuyển, hủy; xin vào, duyệt, từ chối, rút; duyệt suất cuối nguyên tử; test đồng thời | SE1 | 2 | 14/12 | T08 |
| T13 | Chia sẻ liên hệ theo đồng ý và quyền thành viên; ẩn số điện thoại trong danh sách | SE1 | 0.5 | 16/12 | T10 |

## E4. Đối tác và yêu cầu sân (M1-M2, 15/12–17/12)

Nhận quyền sân và xác minh; yêu cầu sân, xác nhận, từ chối, đề xuất giờ; xác nhận ngoài.

| Mã | Việc | Người | Công | Hạn | Phụ thuộc |
|---|---|---|---|---|---|
| T12 | API đối tác: đăng ký nhận quyền sân, admin xác minh và cấp quyền; audit log | SE1 | 1 | 15/12 | T08 |
| T14 | API yêu cầu sân: gửi, xác nhận, từ chối, đề xuất giờ; admin ghi nhận xác nhận ngoài; Flight sang Confirmed | SE1 | 1.5 | 17/12 | T10, T12 |

## E5. Thông báo, an toàn và đo lường (M2, 18/12–23/12)

Thông báo và việc nền, báo cáo và chặn, funnel, kiểm thử phân quyền, IDOR, 2FA.

| Mã | Việc | Người | Công | Hạn | Phụ thuộc |
|---|---|---|---|---|---|
| T16 | Thông báo trong app, đẩy và email; job nhắc lịch và hết hạn tuyển chạy lại an toàn | SE1 | 1.5 | 21/12 | T14 |
| T19 | API báo cáo và chặn người dùng, giới hạn spam | SE1 | 0.5 | 21/12 | T10 |
| T20 | Ghi sự kiện funnel (tạo, xin vào, duyệt, gửi yêu cầu sân, xác nhận, đã chơi, hủy và lý do) | SE1 | 0.5 | 22/12 | T14 |
| T22 | Test phân quyền chéo và IDOR, giới hạn thao tác, 2FA cho admin, đo thời gian tải màn chính | SE1 | 1 | 23/12 | T16, T19 |

## E6. Mở pilot, vận hành và nghiệm thu (M2-M4, 24/12–06/01)

UAT, hỗ trợ pilot, hồi quy, khôi phục dữ liệu, go/no-go.

| Mã | Việc | Người | Công | Hạn | Phụ thuộc |
|---|---|---|---|---|---|
| T25 | UAT với 5–10 golfer và đầu mối sân; sửa lỗi nghiêm trọng; quyết định mở pilot | Cả đội | 1 | 25/12 | T24, T22, T23, T20 |
| T26 | Hỗ trợ pilot tuần 1: theo dõi Flight thật, sửa lỗi, trả lời đối tác | Cả đội | 1.5 | 28/12 | T25 |
| T32 | Hỗ trợ pilot tuần 2: theo dõi, sửa lỗi, phỏng vấn người dùng cùng PO | Cả đội | 1.5 | 04/01 | T26, T31 |
| T33 | Kiểm thử hồi quy, truy cập chéo, diễn tập khôi phục dữ liệu từ bản sao lưu | Cả đội | 1 | 05/01 | T32 |
| T34 | Nghiệm thu, báo cáo chỉ số pilot, họp go/no-go | Cả đội | 0.5 | 06/01 | T33 |

## E7. Mở rộng P1 (cắt được khi trễ) (P1, 29/12–31/12)

Flight đoàn; bảo trì có khoảng thời gian và đề xuất đổi giờ.

| Mã | Việc | Người | Công | Hạn | Phụ thuộc |
|---|---|---|---|---|---|
| T27 | Đối tượng đoàn: Flight loại Đoàn, yêu cầu sân cho đoàn, áp cấu hình theo đối tượng | SE1 | 1.5 | 30/12 | T25 |
| T30 | Bảo trì có khoảng thời gian: tìm Flight bị ảnh hưởng, đề xuất đổi giờ, Host xác nhận | SE1 | 1 | 31/12 | T25 |

## Nhập vào Jira

1. Jira → ⚙ → System → External System Import → CSV, chọn `docs/jira/flygolf-jira-import.csv` (UTF-8).
2. Ánh xạ cột: `Issue id` → Issue id, `Parent id` → Parent id (Epic Link với dự án kiểu cũ), `Issue Type`, `Summary`, `Description`, `Labels`, `Priority`, `Due date`, `Start date` (nếu có), `Original estimate`.
3. Định dạng ngày chọn `yyyy-MM-dd`. Cột `Assignee note` (SE1, SE2, Cả đội) chưa phải người dùng Jira; ánh xạ sang tài khoản thật hoặc bỏ qua.
4. Phụ thuộc chỉ nằm trong mô tả; muốn liên kết thật, tạo link Blocks sau khi nhập.

Phạm vi: 14 việc riêng của SE1 và 6 việc "Cả đội" (T01, T25, T26, T32, T33, T34) mà SE1 cùng tham gia; việc của SE2 không có ở đây.
