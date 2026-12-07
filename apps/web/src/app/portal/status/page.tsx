import { Placeholder } from "@/components/placeholder";

// RoleGate chặn trang khi sai vai trò, Next bản dev báo lỗi kiểm tra điều hướng tức thì (L1).
// Khi làm màn thật, xem lại cách chặn để bỏ được dòng này.
export const instant = false;

export default function PortalStatusPage() {
  return (
    <Placeholder
      title="Tình trạng, bảo trì"
      task="T15 · chiều 16/12 – 17/12"
      items={[
        "Tình trạng sân, có nhãn “Cập nhật lúc”",
        "Lịch bảo trì",
      ]}
    />
  );
}
