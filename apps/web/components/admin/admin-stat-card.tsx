export function AdminStatCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: number;
  hint?: string;
  tone?: "default" | "warning" | "positive";
}) {
  const valueClass =
    tone === "warning"
      ? "text-warning"
      : tone === "positive"
        ? "text-success"
        : "text-navy";
  const accentClass =
    tone === "warning"
      ? "bg-warning"
      : tone === "positive"
        ? "bg-success"
        : "bg-royal";

  return (
    <div className="relative overflow-hidden rounded-card border border-line bg-white p-5 shadow-card">
      <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-1 ${accentClass}`} />
      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">
        {label}
      </p>
      <p className={`mt-4 text-[34px] font-bold leading-none tracking-[-0.02em] sm:text-[36px] ${valueClass}`}>
        {value}
      </p>
      {hint ? <p className="mt-3 max-w-[24ch] text-[12px] leading-relaxed text-muted">{hint}</p> : null}
    </div>
  );
}
