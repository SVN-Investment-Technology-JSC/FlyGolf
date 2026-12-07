import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <div className="max-w-sm space-y-4 rounded-card border border-line bg-card p-6">
        <h1 className="text-2xl font-bold">Không tìm thấy trang</h1>
        <p className="text-muted-foreground">Đường dẫn không đúng hoặc trang đã được chuyển đi.</p>
        <Button asChild>
          <Link href="/">Về trang đầu</Link>
        </Button>
      </div>
    </main>
  );
}
