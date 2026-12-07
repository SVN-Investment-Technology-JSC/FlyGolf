import { AppShell } from "@/components/app-shell/app-shell";

export default function PortalLayout({ children }: LayoutProps<"/portal">) {
  return <AppShell area="portal">{children}</AppShell>;
}
