import type { LucideIcon } from 'lucide-react';
import { useId, type ReactNode } from 'react';

/** Card with an icon heading and an optional action, used by every section of the course information page. */
export function SectionCard({
  icon: Icon,
  title,
  action,
  children,
}: {
  icon: LucideIcon;
  title: string;
  /** Optional control next to the heading, such as an "Edit" button. */
  action?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="space-y-3 rounded-card border border-line bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={id} className="flex min-w-0 items-center gap-2 text-lg font-semibold">
          <Icon aria-hidden className="size-5 shrink-0 text-primary" />
          {title}
        </h2>
        {action ? <div className="flex flex-col items-end gap-2">{action}</div> : null}
      </div>
      {children}
    </section>
  );
}

/** Label and value pair inside a card; long values wrap instead of scrolling sideways. */
export function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 space-y-0.5">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-base break-words text-ink">{children}</dd>
    </div>
  );
}
