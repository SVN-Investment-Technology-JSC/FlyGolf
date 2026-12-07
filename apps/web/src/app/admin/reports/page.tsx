import { Placeholder } from "@/components/placeholder";

// RoleGate chặn trang khi sai vai trò, Next bản dev báo lỗi kiểm tra điều hướng tức thì (L1).
// Khi làm màn thật, xem lại cách chặn để bỏ được dòng này.
export const instant = false;

export default function AdminReportsPage() {
  return (
    <Placeholder
      title="Báo cáo, chặn"
      task="T21 · 22/12"
      items={[
        "Hàng báo cáo chưa xử lý (FR-51)",
        "Xử lý báo cáo và chặn tài khoản",
      ]}
    />
  );
}
