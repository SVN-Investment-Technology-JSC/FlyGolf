"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section role="alert" className="max-w-xl space-y-4 rounded-card border border-line bg-card p-6">
      <h1 className="text-2xl font-bold">Không tải được trang</h1>
      <p className="text-muted-foreground">Có lỗi khi tải nội dung. Thử lại, nếu vẫn lỗi thì báo quản trị FlyGolf.</p>
      <Button onClick={() => retry()}>Thử lại</Button>
    </section>
  );
}
