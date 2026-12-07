import { Placeholder } from "@/components/placeholder";

// RoleGate chặn trang khi sai vai trò, Next bản dev báo lỗi kiểm tra điều hướng tức thì (L1).
// Khi làm màn thật, xem lại cách chặn để bỏ được dòng này.
export const instant = false;

export default function PortalPricingPage() {
  return (
    <Placeholder
      title="Giá và cấu hình"
      task="T15 · chiều 16/12 – 17/12"
      items={[
        "Giá tham khảo, có nhãn “Cập nhật lúc”",
        "Cấu hình theo đối tượng: lẻ ghép flight, nhóm đủ người",
        "Không có thanh toán hay đặt cọc (BR-11)",
      ]}
    />
  );
}
