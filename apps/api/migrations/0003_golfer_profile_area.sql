-- Q7 (T07): liên kết hồ sơ golfer với danh mục khu vực (areas.id).
-- Giữ cột region (text) để tương thích ngược và lưu tên hiển thị; area_id trỏ tới areas(id).

ALTER TABLE golfer_profiles
  ADD COLUMN area_id uuid REFERENCES areas (id);

CREATE INDEX golfer_profiles_area_idx ON golfer_profiles (area_id) WHERE area_id IS NOT NULL;
