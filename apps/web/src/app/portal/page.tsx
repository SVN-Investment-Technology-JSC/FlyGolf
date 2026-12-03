import { Placeholder } from "@/components/shell";

export default function PortalPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Portal đối tác sân</h1>
      <Placeholder
        task="T15 · chiều 16/12 – 17/12 · T17 · 18/12"
        items={[
          "Đăng ký nhận quyền sân và màn chờ xác minh",
          "Thông tin sân, giá tham khảo, giờ hoạt động, tình trạng, bảo trì",
          "Cấu hình theo đối tượng",
          "Hàng yêu cầu sân: xác nhận, từ chối, đề xuất giờ khác",
        ]}
      />
    </div>
  );
}
