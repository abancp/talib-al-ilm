interface ProgressBarProps {
  value: number;
  label: string;
  className?: string;
}

export function ProgressBar({ value, label, className }: ProgressBarProps) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className={`h-2 w-full overflow-hidden rounded-full bg-line ${className ?? ''}`}
    >
      <div
        className="h-full rounded-full bg-green transition-[width] duration-300"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
