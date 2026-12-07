import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { SignOutButton } from "@/components/app-shell/user-menu";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { signInAsDev } from "@/lib/auth/actions";
import { ROLE_LABEL, homeFor, safeNext, type Role } from "@/lib/auth/roles";
import { devAuthEnabled, getViewer } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Đăng nhập · FlyGolf" };

const DEV_ROLES: Role[] = ["partner", "admin_manager", "admin_operator", "golfer"];

// Trang đăng nhập tạm của T05. Đăng nhập bằng số điện thoại và OTP làm ở T07 (cần D06).
export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-4 rounded-card border border-line bg-card p-6">
        <h1 className="text-2xl font-bold">Đăng nhập FlyGolf</h1>
        <Suspense fallback={<Skeleton className="h-40 w-full" />}>
          <LoginBody searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function LoginBody({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const next = safeNext(typeof params.next === "string" ? params.next : null);

  const viewer = await getViewer();
  if (viewer) {
    const home = homeFor(viewer.roles);
    if (home) redirect(next ?? home);
    return (
      <div className="space-y-4">
        <p>
          Tài khoản <strong>{viewer.displayName}</strong> là golfer, dùng app FlyGolf trên điện thoại. Portal và
          trang quản trị chỉ dành cho đối tác sân và quản trị FlyGolf.
        </p>
        <SignOutButton />
      </div>
    );
  }

  if (!devAuthEnabled) {
    return <p className="text-muted-foreground">Đăng nhập bằng số điện thoại sẽ có ở bản tiếp theo.</p>;
  }

  return (
    <div className="space-y-4">
      <p className="text-muted-foreground">
        Bản dev: chọn vai trò để vào thử. Chưa có đăng nhập thật vì chờ API đăng nhập.
      </p>
      <div className="flex flex-col gap-2">
        {DEV_ROLES.map((role) => (
          <form key={role} action={signInAsDev}>
            <input type="hidden" name="role" value={role} />
            {next ? <input type="hidden" name="next" value={next} /> : null}
            <Button type="submit" variant={role === "golfer" ? "outline" : "default"} className="w-full">
              Vào với vai trò {ROLE_LABEL[role]}
            </Button>
          </form>
        ))}
      </div>
    </div>
  );
}
