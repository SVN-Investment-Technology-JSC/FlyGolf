import { Shell } from "@/components/shell";

const MENU = [
  { href: "/admin", label: "Tổng quan" },
  { href: "/admin", label: "Xác minh đối tác" },
  { href: "/admin", label: "Danh mục sân" },
  { href: "/admin", label: "Báo cáo và chặn" },
  { href: "/admin", label: "Audit log" },
];

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Shell title="FlyGolf · Admin" menu={MENU}>
      {children}
    </Shell>
  );
}
