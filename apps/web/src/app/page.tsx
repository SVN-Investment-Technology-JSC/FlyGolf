import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-4 rounded-card border border-line bg-card p-6">
        <h1 className="text-2xl font-bold">FlyGolf</h1>
        <p className="text-muted-foreground">Chọn khu vực làm việc.</p>
        <div className="flex flex-col gap-2">
          <Button asChild size="lg">
            <Link href="/portal/requests">Portal đối tác sân</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/admin/partners">Quản trị</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
