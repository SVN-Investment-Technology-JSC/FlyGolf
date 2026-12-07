import { Placeholder } from "@/components/placeholder";

// RoleGate chặn trang khi sai vai trò, Next bản dev báo lỗi kiểm tra điều hướng tức thì (L1).
// Khi làm màn thật, xem lại cách chặn để bỏ được dòng này.
export const instant = false;

export default function PortalRequestsPage() {
  return (
    <Placeholder
      title="Yêu cầu sân"
      task="T17 · 18/12 · wireframe S7"
      items={[
        "Tab Đang chờ, Đề xuất, Đã xử lý; cũ nhất lên đầu",
        "Xác nhận, từ chối (bắt buộc lý do), đề xuất giờ khác",
        "Lịch sử ai xử lý, lúc nào; thu hồi xác nhận (BR-07)",
      ]}
    />
  );
}
