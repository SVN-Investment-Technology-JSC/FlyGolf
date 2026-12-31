# Sơ đồ DB FlyGolf

> Tệp sinh tự động từ schema bằng `pnpm --dir apps/api db:docs`. Không sửa tay. Sơ đồ là ảnh SVG trong `diagrams/` nên xem được ở mọi bản xem trước; mã Mermaid nằm trong phần "Mã Mermaid" và file `.mmd` cùng thư mục. Vẽ SVG cần Edge hoặc Chrome trên máy (hoặc đặt `MERMAID_BROWSER`).
> Chi tiết từng cột và ràng buộc: [schema.md](schema.md).

Cách đọc: `A ||--o{ B` là một A có nhiều B (khoá ngoại nằm ở B). `||--o|` là tối đa một. Trong sơ đồ chi tiết chỉ hiện khoá và các cột trạng thái; đủ cột xem ở schema.md.

## 1. Toàn cảnh

Chỉ vẽ quan hệ. `users` là trung tâm: hầu hết bảng trỏ về đây qua người tạo, người xử lý hoặc chủ sở hữu, nên các đường từ `users` được bỏ khỏi sơ đồ này cho dễ đọc (xem các sơ đồ theo nhóm bên dưới).

![1. Toàn cảnh](diagrams/01-1-toan-canh.svg)

<details><summary>Mã Mermaid</summary>

```mermaid
erDiagram
  courses |o--o{ audience_configs : "course_id"
  courses ||--o{ course_notices : "course_id"
  partner_claims |o--o{ course_permissions : "claim_id"
  courses ||--o{ course_permissions : "course_id"
  courses ||--o{ course_photos : "course_id"
  courses ||--o{ course_requests : "course_id"
  flights ||--o{ course_requests : "flight_id"
  course_notices |o--o{ course_requests : "maintenance_notice_id"
  courses ||--o{ course_time_windows : "course_id"
  areas |o--o{ courses : "area_id"
  flights ||--o{ flight_members : "flight_id"
  courses ||--o{ flights : "course_id"
  flight_purposes ||--o{ flights : "purpose"
  areas |o--o{ golfer_profiles : "area_id"
  flights |o--o{ idempotency_keys : "flight_id"
  courses ||--o{ partner_claims : "course_id"
```

</details>

## 2. Danh tính và đăng nhập

![2. Danh tính và đăng nhập](diagrams/02-2-danh-tinh-va-dang-nhap.svg)

<details><summary>Mã Mermaid</summary>

```mermaid
erDiagram
  users {
    uuid id PK
    text status
    text_arr roles
  }
  consents {
    uuid id PK
    uuid user_id FK
    text type
  }
  golfer_profiles {
    uuid user_id PK, FK
    uuid area_id FK
  }
  otp_challenges {
    uuid id PK
    uuid user_id FK
  }
  sessions {
    uuid id PK
    uuid user_id FK
  }
  areas {
    uuid id PK
  }
  users ||--o{ consents : "user_id"
  areas |o--o{ golfer_profiles : "area_id"
  users ||--o| golfer_profiles : "user_id"
  users |o--o{ otp_challenges : "user_id"
  users ||--o{ sessions : "user_id"
```

</details>

## 3. Sân

![3. Sân](diagrams/03-3-san.svg)

<details><summary>Mã Mermaid</summary>

```mermaid
erDiagram
  areas {
    uuid id PK
  }
  courses {
    uuid id PK
    uuid area_id FK
    text status
    text operating_status
    uuid updated_by FK
  }
  course_photos {
    uuid id PK
    uuid course_id FK
  }
  course_time_windows {
    uuid id PK
    uuid course_id FK
    text kind
  }
  course_notices {
    uuid id PK
    uuid course_id FK
  }
  audience_configs {
    uuid id PK
    uuid course_id FK
    text audience
    uuid updated_by FK
  }
  users {
    uuid id PK
    text status
    text_arr roles
  }
  courses |o--o{ audience_configs : "course_id"
  users |o--o{ audience_configs : "updated_by"
  courses ||--o{ course_notices : "course_id"
  courses ||--o{ course_photos : "course_id"
  courses ||--o{ course_time_windows : "course_id"
  areas |o--o{ courses : "area_id"
  users |o--o{ courses : "updated_by"
```

</details>

## 4. Đối tác

![4. Đối tác](diagrams/04-4-doi-tac.svg)

<details><summary>Mã Mermaid</summary>

```mermaid
erDiagram
  partner_claims {
    uuid id PK
    uuid applicant_id FK
    uuid course_id FK
    text status
    uuid decided_by FK
  }
  course_permissions {
    uuid id PK
    uuid course_id FK
    uuid user_id FK
    text role
    uuid claim_id FK
    uuid granted_by FK
  }
  courses {
    uuid id PK
    uuid area_id FK
    text status
    text operating_status
    uuid updated_by FK
  }
  users {
    uuid id PK
    text status
    text_arr roles
  }
  partner_claims |o--o{ course_permissions : "claim_id"
  courses ||--o{ course_permissions : "course_id"
  users ||--o{ course_permissions : "granted_by"
  users ||--o{ course_permissions : "user_id"
  users ||--o{ partner_claims : "applicant_id"
  courses ||--o{ partner_claims : "course_id"
  users |o--o{ partner_claims : "decided_by"
```

</details>

## 5. Flight

![5. Flight](diagrams/05-5-flight.svg)

<details><summary>Mã Mermaid</summary>

```mermaid
erDiagram
  flights {
    uuid id PK
    uuid host_id FK
    uuid course_id FK
    text audience
    text purpose FK
    text status
    uuid cancelled_by FK
    uuid attendance_recorded_by FK
  }
  flight_members {
    uuid id PK
    uuid flight_id FK
    uuid user_id FK
    text status
    uuid decided_by FK
    uuid attendance_by FK
  }
  course_requests {
    uuid id PK
    uuid flight_id FK
    uuid course_id FK
    text status
    uuid responded_by FK
    uuid revoked_by FK
    uuid maintenance_notice_id FK
  }
  flight_purposes {
    text code PK
  }
  idempotency_keys {
    uuid user_id PK, FK
    text key PK
    uuid flight_id FK
  }
  users {
    uuid id PK
    text status
    text_arr roles
  }
  courses {
    uuid id PK
    uuid area_id FK
    text status
    text operating_status
    uuid updated_by FK
  }
  courses ||--o{ course_requests : "course_id"
  flights ||--o{ course_requests : "flight_id"
  users |o--o{ course_requests : "responded_by"
  users |o--o{ course_requests : "revoked_by"
  users |o--o{ flight_members : "attendance_by"
  users |o--o{ flight_members : "decided_by"
  flights ||--o{ flight_members : "flight_id"
  users |o--o{ flight_members : "user_id"
  users |o--o{ flights : "attendance_recorded_by"
  users |o--o{ flights : "cancelled_by"
  courses ||--o{ flights : "course_id"
  users ||--o{ flights : "host_id"
  flight_purposes ||--o{ flights : "purpose"
  flights |o--o{ idempotency_keys : "flight_id"
  users ||--o{ idempotency_keys : "user_id"
```

</details>

## 6. Vòng đời trạng thái

Tên trạng thái là giá trị lưu trong DB (khớp `conventions.md` mục 11). Bảng chuyển hợp lệ được kiểm trong code, không phải ở DB.

### Flight (`flights.status`)

![Flight (`flights.status`)](diagrams/06-flight-flights-status.svg)

<details><summary>Mã Mermaid</summary>

```mermaid
stateDiagram-v2
  [*] --> recruiting: Host tạo Flight
  recruiting --> ready: đủ minPlayers
  ready --> recruiting: có người rút, dưới minPlayers
  ready --> confirmed: sân xác nhận
  confirmed --> ready: sân thu hồi, còn đủ người
  confirmed --> recruiting: sân thu hồi và không đủ người, hoặc Host mở tuyển lại (nhả giờ giữ ở sân)
  confirmed --> confirmed: có người rút dưới minPlayers, bật cờ below_min_flag, Host quyết định
  confirmed --> completed: Host ghi nhận có mặt
  ready --> completed: Host ghi nhận có mặt
  recruiting --> cancelled: Host huỷ
  ready --> cancelled: Host huỷ
  confirmed --> cancelled: Host huỷ
  completed --> [*]
  cancelled --> [*]
```

</details>

### Thành viên (`flight_members.status`)

![Thành viên (`flight_members.status`)](diagrams/07-thanh-vien-flight-members-status.svg)

<details><summary>Mã Mermaid</summary>

```mermaid
stateDiagram-v2
  [*] --> requested: xin vào
  requested --> accepted: Host duyệt
  requested --> declined: Host từ chối, đóng tuyển hoặc Flight đã xác nhận
  requested --> withdrawn: người xin tự huỷ
  accepted --> withdrawn: rút khỏi Flight
  accepted --> attended: có mặt
  accepted --> no_show: vắng mặt
  [*] --> accepted: Host (thành viên đầu tiên)
```

</details>

### Yêu cầu sân (`course_requests.status`)

![Yêu cầu sân (`course_requests.status`)](diagrams/08-yeu-cau-san-course-requests-status.svg)

<details><summary>Mã Mermaid</summary>

```mermaid
stateDiagram-v2
  [*] --> pending: Host gửi yêu cầu
  pending --> confirmed: sân hoặc admin xác nhận
  pending --> rejected: sân từ chối
  pending --> change_requested: sân đề xuất giờ khác
  change_requested --> confirmed: Host nhận giờ đề xuất
  change_requested --> cancelled: Host từ chối giờ đề xuất
  pending --> cancelled: Host huỷ, đổi giờ hoặc đổi sân
  confirmed --> cancelled: sân thu hồi hoặc Host đổi giờ
  rejected --> [*]
  cancelled --> [*]
```

</details>

### Xác minh đối tác (`partner_claims.status`)

![Xác minh đối tác (`partner_claims.status`)](diagrams/09-xac-minh-doi-tac-partner-claims-status.svg)

<details><summary>Mã Mermaid</summary>

```mermaid
stateDiagram-v2
  [*] --> pending: đối tác gửi yêu cầu nhận quyền
  pending --> verified: admin xác minh, cấp quyền sân
  pending --> rejected: admin từ chối kèm lý do
  verified --> [*]
  rejected --> [*]
```

</details>
