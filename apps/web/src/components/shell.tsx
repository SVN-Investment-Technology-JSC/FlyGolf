import Link from "next/link";
import type { ReactNode } from "react";

type MenuItem = { href: string; label: string };

// Khung tạm cho Portal và Admin: menu trái trên desktop, menu ngang trên điện thoại.
// T05 (07/12) thay bằng layout thật với shadcn/ui và chặn route theo vai trò.
export function Shell({
  title,
  menu,
  children,
}: {
  title: string;
  menu: MenuItem[];
  children: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <nav className="bg-sidebar text-sidebar-text md:w-60 md:min-h-screen p-4 flex md:flex-col gap-1 overflow-x-auto">
        <span className="font-semibold text-white mr-4 md:mr-0 md:mb-4 whitespace-nowrap">{title}</span>
        {menu.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="rounded-input px-3 py-2 whitespace-nowrap hover:bg-white/10"
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <main className="flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}

export function Placeholder({ task, items }: { task: string; items: string[] }) {
  return (
    <div className="max-w-2xl rounded-card border border-line bg-surface p-6 space-y-2">
      <p className="text-sm font-semibold text-primary">{task}</p>
      <ul className="list-disc pl-5 space-y-1">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
