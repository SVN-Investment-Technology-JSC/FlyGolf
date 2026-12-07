import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { SignOutButton } from "@/components/app-shell/user-menu";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { homeFor } from "@/lib/auth/roles";
import { getViewer } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Không có quyền · FlyGolf" };

// RoleGate chuyển người sai vai trò tới đây. Trang riêng ngoài khung Portal/Admin, vì hiện
// nội dung khác thay cho trang làm Next bản dev báo lỗi kiểm tra điều hướng tức thì.
export default function ForbiddenPage() {
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <section className="w-full max-w-xl space-y-4 rounded-card border border-line bg-card p-6">
        <h1 className="text-2xl font-bold">Bạn không có quyền vào trang này</h1>
        <p className="text-muted-foreground">
          Tài khoản đang đăng nhập không thuộc khu vực này. Nếu cần quyền, liên hệ quản trị FlyGolf.
        </p>
        <Suspense fallback={<Skeleton className="h-11 w-64" />}>
          <ForbiddenActions />
        </Suspense>
      </section>
    </main>
  );
}

async function ForbiddenActions() {
  const viewer = await getViewer();
  if (!viewer) {
    return (
      <Button asChild>
        <Link href="/login">Đăng nhập</Link>
      </Button>
    );
  }
  const home = homeFor(viewer.roles);
  return (
    <div className="flex flex-wrap gap-2">
      {home ? (
        <Button asChild>
          <Link href={home}>Về trang của bạn</Link>
        </Button>
      ) : null}
      <SignOutButton />
    </div>
  );
}
