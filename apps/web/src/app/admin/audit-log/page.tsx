import { Placeholder } from "@/components/placeholder";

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
