import type { ReactNode } from "react";

export function AdminEmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-card border border-dashed border-line-strong bg-paper p-6 text-center">
      <p className="text-[15px] font-semibold text-navy">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-body">
        {children}
      </p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}
