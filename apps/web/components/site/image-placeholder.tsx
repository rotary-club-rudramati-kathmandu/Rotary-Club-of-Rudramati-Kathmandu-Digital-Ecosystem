type ImagePlaceholderProps = {
  className?: string;
  message?: string;
};

export function ImagePlaceholder({
  className = "",
  message = "Project photographs are withheld pending club authorization.",
}: ImagePlaceholderProps) {
  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center bg-surface px-6 py-8 text-center ${className}`}
    >
      <span aria-hidden="true" className="mb-4 h-1 w-12 rounded-full bg-gold" />
      <p className="eyebrow">Rotary Club of Rudramati Kathmandu</p>
      <p className="mt-3 max-w-xs text-[13px] leading-relaxed text-body">
        {message}
      </p>
    </div>
  );
}
