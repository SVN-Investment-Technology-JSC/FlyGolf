import { Placeholder } from "@/components/placeholder";

// RoleGate chặn trang khi sai vai trò, Next bản dev báo lỗi kiểm tra điều hướng tức thì (L1).
// Khi làm màn thật, xem lại cách chặn để bỏ được dòng này.
export const instant = false;

export default function AdminCoursesPage() {
  return (
    <Placeholder
      title="Danh mục sân"
      task="T21 · 22/12"
      items={[
        "Danh sách sân, nguồn dữ liệu giá và tình trạng (BR-09)",
        "Nhập từ bảng tính danh bạ sân (T23)",
      ]}
    />
  );
}
