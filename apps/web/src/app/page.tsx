import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-4 rounded-card border border-line bg-surface p-6">
        <h1 className="text-2xl font-bold">FlyGolf</h1>
        <p className="text-muted-foreground">Chọn khu vực làm việc. Đăng nhập và phân quyền làm ở T05.</p>
        <div className="flex flex-col gap-2">
          <Link href="/portal" className="rounded-button bg-primary px-4 py-3 text-center font-semibold text-white">
            Portal đối tác
          </Link>
          <Link href="/admin" className="rounded-button border border-line px-4 py-3 text-center font-semibold">
            Quản trị
          </Link>
        </div>
      </div>
    </main>
  );
}
