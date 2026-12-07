import { Placeholder } from "@/components/placeholder";

// RoleGate chặn trang khi sai vai trò, Next bản dev báo lỗi kiểm tra điều hướng tức thì (L1).
// Khi làm màn thật, xem lại cách chặn để bỏ được dòng này.
export const instant = false;

export default function AdminCourseRequestsPage() {
  return (
    <Placeholder
      title="Yêu cầu sân"
      task="T21 · 22/12"
      items={[
        "Yêu cầu của sân chưa có đối tác",
        "Ghi nhận xác nhận ngoài app (FR-41)",
        "Yêu cầu Pending lâu",
      ]}
    />
  );
}
