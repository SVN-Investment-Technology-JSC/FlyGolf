-- Bảng lưu token thiết bị nhận thông báo đẩy FCM (0002-S4, 0006).
CREATE TABLE push_devices (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  token      text NOT NULL,
  platform   text NOT NULL CHECK (platform IN ('ios', 'android')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz
);

CREATE UNIQUE INDEX push_devices_token_key ON push_devices (token);
CREATE INDEX push_devices_user_active_idx ON push_devices (user_id) WHERE revoked_at IS NULL;

CREATE TRIGGER push_devices_set_updated_at BEFORE UPDATE ON push_devices
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
