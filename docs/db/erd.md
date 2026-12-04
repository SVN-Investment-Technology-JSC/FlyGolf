# Sơ đồ DB FlyGolf

> Tệp sinh tự động từ schema bằng `pnpm --dir apps/api db:docs`. Không sửa tay. GitHub tự vẽ sơ đồ Mermaid; trong VS Code dùng xem trước Markdown có hỗ trợ Mermaid.
> Chi tiết từng cột và ràng buộc: [schema.md](schema.md).

Cách đọc: `A ||--o{ B` là một A có nhiều B (khoá ngoại nằm ở B). `||--o|` là tối đa một. Trong sơ đồ chi tiết chỉ hiện khoá và các cột trạng thái; đủ cột xem ở schema.md.

## 1. Toàn cảnh

Chỉ vẽ quan hệ. `users` là trung tâm: hầu hết bảng trỏ về đây qua người tạo, người xử lý hoặc chủ sở hữu, nên các đường từ `users` được bỏ khỏi sơ đồ này cho dễ đọc (xem các sơ đồ theo nhóm bên dưới).

```mermaid
erDiagram
  courses ||--o{ audience_configs : "course_id"
  courses ||--o{ course_notices : "course_id"
  partner_claims ||--o{ course_permissions : "claim_id"
  courses ||--o{ course_permissions : "course_id"
  courses ||--o{ course_photos : "course_id"
  courses ||--o{ course_requests : "course_id"
  flights ||--o{ course_requests : "flight_id"
  courses ||--o{ course_time_windows : "course_id"
  areas ||--o{ courses : "area_id"
  flights ||--o{ flight_members : "flight_id"
  courses ||--o{ flights : "course_id"
  flight_purposes ||--o{ flights : "purpose"
  flights ||--o{ idempotency_keys : "flight_id"
  courses ||--o{ partner_claims : "course_id"
```

## 2. Danh tính và đăng nhập

```mermaid
erDiagram
  users {
    uuid id PK
    text role
    text status
  }
  consents {
    uuid id PK
    uuid user_id FK
    text type
  }
  golfer_profiles {
    uuid user_id PK, FK
  }
  otp_challenges {
    uuid id PK
    uuid user_id FK
  }
  sessions {
    uuid id PK
    uuid user_id FK
  }
  users ||--o{ consents : "user_id"
  users ||--o| golfer_profiles : "user_id"
  users ||--o{ otp_challenges : "user_id"
  users ||--o{ sessions : "user_id"
```

## 3. Sân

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
    text role
    text status
  }
  courses ||--o{ audience_configs : "course_id"
  users ||--o{ audience_configs : "updated_by"
  courses ||--o{ course_notices : "course_id"
  courses ||--o{ course_photos : "course_id"
  courses ||--o{ course_time_windows : "course_id"
  areas ||--o{ courses : "area_id"
  users ||--o{ courses : "updated_by"
```

## 4. Đối tác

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
    text role
    text status
  }
  partner_claims ||--o{ course_permissions : "claim_id"
  courses ||--o{ course_permissions : "course_id"
  users ||--o{ course_permissions : "granted_by"
  users ||--o{ course_permissions : "user_id"
  users ||--o{ partner_claims : "applicant_id"
  courses ||--o{ partner_claims : "course_id"
  users ||--o{ partner_claims : "decided_by"
```

## 5. Flight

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
    text role
    text status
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
  users ||--o{ course_requests : "responded_by"
  users ||--o{ course_requests : "revoked_by"
  users ||--o{ flight_members : "attendance_by"
  users ||--o{ flight_members : "decided_by"
  flights ||--o{ flight_members : "flight_id"
  users ||--o{ flight_members : "user_id"
  users ||--o{ flights : "attendance_recorded_by"
  users ||--o{ flights : "cancelled_by"
  courses ||--o{ flights : "course_id"
  users ||--o{ flights : "host_id"
  flight_purposes ||--o{ flights : "purpose"
  flights ||--o{ idempotency_keys : "flight_id"
  users ||--o{ idempotency_keys : "user_id"
```

## 6. Vòng đời trạng thái

Tên trạng thái là giá trị lưu trong DB (khớp `conventions.md` mục 11). Bảng chuyển hợp lệ được kiểm trong code, không phải ở DB.

### Flight (`flights.status`)

```mermaid
stateDiagram-v2
  [*] --> recruiting: Host tạo Flight
  recruiting --> ready: đủ minPlayers
  ready --> recruiting: có người rút, dưới minPlayers
  ready --> confirmed: sân xác nhận
  confirmed --> ready: sân thu hồi, còn đủ người
  confirmed --> recruiting: sân thu hồi hoặc có người rút, dưới minPlayers
  confirmed --> completed: Host ghi nhận có mặt
  ready --> completed: Host ghi nhận có mặt
  recruiting --> cancelled: Host huỷ
  ready --> cancelled: Host huỷ
  confirmed --> cancelled: Host huỷ
  completed --> [*]
  cancelled --> [*]
```

### Thành viên (`flight_members.status`)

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

### Yêu cầu sân (`course_requests.status`)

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

### Xác minh đối tác (`partner_claims.status`)

```mermaid
stateDiagram-v2
  [*] --> pending: đối tác gửi yêu cầu nhận quyền
  pending --> verified: admin xác minh, cấp quyền sân
  pending --> rejected: admin từ chối kèm lý do
  verified --> [*]
  rejected --> [*]
```
