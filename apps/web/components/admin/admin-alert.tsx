import type { ReactNode } from "react";

export function AdminAlert({
  children,
  tone = "error",
}: {
  children: ReactNode;
  tone?: "error" | "info";
}) {
  const classes =
    tone === "error"
      ? "border-error/30 bg-error-bg text-error"
      : "border-line bg-paper text-body";
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded-card border p-5 text-[14px] leading-relaxed ${classes}`}>
      {children}
    </p>
  );
}
