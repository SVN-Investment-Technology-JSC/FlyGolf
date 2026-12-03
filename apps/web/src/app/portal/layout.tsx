import { Shell } from "@/components/shell";

const MENU = [
  { href: "/portal", label: "Thông tin sân" },
  { href: "/portal", label: "Giá và cấu hình" },
  { href: "/portal", label: "Tình trạng, bảo trì" },
  { href: "/portal", label: "Yêu cầu sân" },
];

export default function PortalLayout({ children }: LayoutProps<"/portal">) {
  return (
    <Shell title="FlyGolf · Đối tác" menu={MENU}>
      {children}
    </Shell>
  );
}
