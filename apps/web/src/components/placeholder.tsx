import { useTranslations } from "next-intl";

type PageKey =
  | "portal.requests"
  | "portal.course"
  | "portal.pricing"
  | "portal.status"
  | "admin.partners"
  | "admin.courses"
  | "admin.courseRequests"
  | "admin.reports"
  | "admin.auditLog";

/** Placeholder page: screen name, planned task and main content (`pages.<area>.<screen>`). Remove when building the real screen. */
export function Placeholder({ page }: { page: PageKey }) {
  const t = useTranslations(`pages.${page}`);
  const items = t.raw("items") as string[];
  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold">{t("title")}</h1>
      <div className="space-y-2 rounded-card border border-line bg-card p-6">
        <p className="text-sm font-semibold text-primary">{t("task")}</p>
        <ul className="list-disc space-y-1 pl-5">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
