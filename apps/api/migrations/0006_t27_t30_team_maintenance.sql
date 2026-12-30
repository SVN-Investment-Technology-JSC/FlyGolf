-- T27 (P1): đối tượng Đoàn (team) và danh sách slot tee time cho yêu cầu sân đoàn.
-- T30 (P1): liên kết yêu cầu sân đề xuất đổi giờ với thông báo bảo trì có khoảng thời gian.

INSERT INTO audience_configs (course_id, audience, min_players, max_players, source)
SELECT NULL, 'team', 8, 24, 'platform_default'
WHERE NOT EXISTS (
  SELECT 1 FROM audience_configs WHERE course_id IS NULL AND audience = 'team'
);

ALTER TABLE course_requests
  ADD COLUMN IF NOT EXISTS slots jsonb, -- danh sách khung giờ yêu cầu cho Flight đoàn (D13)
  ADD COLUMN IF NOT EXISTS maintenance_notice_id uuid REFERENCES course_notices (id) ON DELETE SET NULL; -- thông báo bảo trì gây đề xuất đổi giờ (T30)
