import { Placeholder } from "@/components/placeholder";

// RoleGate chặn trang khi sai vai trò, Next bản dev báo lỗi kiểm tra điều hướng tức thì (L1).
// Khi làm màn thật, xem lại cách chặn để bỏ được dòng này.
export const instant = false;

export default function AdminAuditLogPage() {
  return (
    <Placeholder
      title="Audit log"
      task="T21 · 22/12"
      items={[
        "Chỉ xem, không sửa hay xoá (FR-52)",
        "Lọc theo người thao tác, loại thao tác, thời gian",
      ]}
    />
  );
}
