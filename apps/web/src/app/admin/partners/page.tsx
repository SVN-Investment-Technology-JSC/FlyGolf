import { Placeholder } from "@/components/placeholder";

// RoleGate chặn trang khi sai vai trò, Next bản dev báo lỗi kiểm tra điều hướng tức thì (L1).
// Khi làm màn thật, xem lại cách chặn để bỏ được dòng này.
export const instant = false;

export default function AdminPartnersPage() {
  return (
    <Placeholder
      title="Xác minh đối tác"
      task="T21 · 22/12 · wireframe S8"
      items={[
        "Danh sách chờ xác minh, cũ nhất trước",
        "Xác minh bằng cách gọi số chính thức của sân, ghi chú xác minh",
        "Cấp quyền sân, ghi audit log (FR-52)",
      ]}
    />
  );
}
