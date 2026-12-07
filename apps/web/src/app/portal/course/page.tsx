import { Placeholder } from "@/components/placeholder";

// RoleGate chặn trang khi sai vai trò, Next bản dev báo lỗi kiểm tra điều hướng tức thì (L1).
// Khi làm màn thật, xem lại cách chặn để bỏ được dòng này.
export const instant = false;

export default function PortalCoursePage() {
  return (
    <Placeholder
      title="Thông tin sân"
      task="T15 · chiều 16/12 – 17/12"
      items={[
        "Tên, địa chỉ, số hố, giờ hoạt động",
        "Số điện thoại đầu mối",
        "MVP không tải ảnh lên (0002-S6)",
      ]}
    />
  );
}
