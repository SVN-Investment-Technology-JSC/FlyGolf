import { Placeholder } from "@/components/shell";

export default function AdminPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Quản trị</h1>
      <Placeholder
        task="T21 · 22/12"
        items={[
          "Hàng chờ: đối tác chờ xác minh, báo cáo chưa xử lý, yêu cầu sân Pending lâu",
          "Xác minh đối tác và cấp quyền sân",
          "Danh mục sân",
          "Xử lý báo cáo và chặn; ghi nhận xác nhận ngoài app",
          "Audit log (chỉ xem)",
        ]}
      />
    </div>
  );
}
