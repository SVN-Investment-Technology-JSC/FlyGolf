-- T21 / T22 (NFR-04): xác thực 2 lớp TOTP cho tài khoản admin.
--  * users.totp_pending_secret: bí mật tạm khi admin vừa quét QR, chưa xác nhận mã lần đầu.
--  * sessions.mfa_verified_at: thời điểm phiên hiện tại đã qua bước xác thực 2 lớp.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS totp_pending_secret text; -- bí mật TOTP tạm trước khi xác nhận lần đầu

ALTER TABLE sessions
  ADD COLUMN IF NOT EXISTS mfa_verified_at timestamptz; -- thời điểm xác thực 2 lớp cho phiên admin
