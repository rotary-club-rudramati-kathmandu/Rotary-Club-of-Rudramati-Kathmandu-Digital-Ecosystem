import type { ReactNode } from "react";

export type AdminBadgeTone = "neutral" | "positive" | "warning" | "danger";

const toneClasses: Record<AdminBadgeTone, string> = {
  neutral: "bg-surface text-royal",
  positive: "bg-success-bg text-success",
  warning: "bg-warning-bg text-warning",
  danger: "bg-error-bg text-error",
};

export function AdminStatusBadge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: AdminBadgeTone;
}) {
  return (
    <span
      className={`inline-flex rounded-full px-2 py-1 text-[11px] font-semibold ${toneClasses[tone]}`}
    >
      {children}
    </span>
  );
}
