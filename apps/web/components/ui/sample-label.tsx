import type { ReactNode } from "react";

/**
 * Marks content that is illustrative until the club supplies verified copy.
 * Deliberately not interactive: it must not look like a working detail link.
 */
export function SampleLabel({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-2 text-[14px] font-semibold text-muted">
      <span>{children}</span>
      <span className="rounded-[3px] border border-line-strong px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-muted">
        Sample
      </span>
    </span>
  );
}
