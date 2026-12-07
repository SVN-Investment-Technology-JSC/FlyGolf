-- T06: đăng nhập OTP, phiên và vai trò (docs/decisions/0003-se1-phien-dang-nhap-web.md).
--  * users.role (một giá trị) -> users.roles (mảng): một người dùng được cả hai vai trò (PO, 07/12/2026).
--    Vai trò KHÔNG nằm trong token: guard đọc từ DB ở mỗi request, nên thêm hay bớt vai trò có hiệu lực ngay,
--    không cần đăng nhập lại và không cần thu hồi phiên hay làm mới token.
--  * sessions: thêm cột cho refresh token xoay vòng (chỉ lưu băm), CSRF và kênh web/mobile.

ALTER TABLE users ADD COLUMN roles text[]; -- golfer | partner | admin_manager | admin_operator; nhiều giá trị, Quản trị và Vận hành loại trừ nhau
UPDATE users SET roles = ARRAY[role];
ALTER TABLE users ALTER COLUMN roles SET NOT NULL;
ALTER TABLE users DROP COLUMN role;
-- Danh sách giá trị hợp lệ nằm trong code (D13); DB chỉ giữ hai bất biến.
ALTER TABLE users ADD CONSTRAINT users_roles_not_empty CHECK (cardinality(roles) >= 1);
-- Quản trị và Vận hành loại trừ nhau (FR-53); golfer và partner thì kết hợp được với nhau và với admin.
ALTER TABLE users ADD CONSTRAINT users_roles_one_admin
  CHECK (NOT (roles @> ARRAY['admin_manager', 'admin_operator']::text[]));

-- Dòng sẵn có (nếu có) nhận băm ngẫu nhiên rồi bỏ DEFAULT: không ai đăng nhập lại bằng chúng được.
ALTER TABLE sessions
  ADD COLUMN channel            text NOT NULL DEFAULT 'web',                       -- web | mobile
  ADD COLUMN refresh_token_hash text NOT NULL DEFAULT md5(gen_random_uuid()::text), -- băm refresh token hiện hành
  ADD COLUMN csrf_token_hash    text,                                               -- chỉ phiên web (double-submit)
  ADD COLUMN rotated_at         timestamptz,                                        -- lần xoay refresh token gần nhất
  ADD COLUMN last_used_at       timestamptz NOT NULL DEFAULT now();
ALTER TABLE sessions ALTER COLUMN channel DROP DEFAULT;
ALTER TABLE sessions ALTER COLUMN refresh_token_hash DROP DEFAULT;
CREATE UNIQUE INDEX sessions_refresh_token_hash_key ON sessions (refresh_token_hash);
