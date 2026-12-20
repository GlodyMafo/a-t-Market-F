import { formatCount, formatPercent } from "@/lib/utils";

export interface Slice {
  label: string;
  value: number;
  /** Classes Tailwind complètes : couleur du trait (stroke-…) et de la pastille (bg-…). */
  stroke: string;
  dot: string;
}

const RADIUS = 42;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function DonutChart({ slices, centerLabel, ariaLabel }: { slices: Slice[]; centerLabel: string; ariaLabel: string }) {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div className="relative h-40 w-40 shrink-0">
        <svg viewBox="0 0 100 100" role="img" aria-label={ariaLabel} className="h-full w-full -rotate-90">
          <circle cx="50" cy="50" r={RADIUS} fill="none" strokeWidth="12" className="stroke-surface" />
          {total > 0 &&
            slices.map((slice) => {
              const length = (slice.value / total) * CIRCUMFERENCE;
              const element = (
                <circle
                  key={slice.label}
                  cx="50"
                  cy="50"
                  r={RADIUS}
                  fill="none"
                  strokeWidth="12"
                  strokeDasharray={`${Math.max(length - 0.6, 0)} ${CIRCUMFERENCE - Math.max(length - 0.6, 0)}`}
                  strokeDashoffset={-offset}
                  className={slice.stroke}
                />
              );
              offset += length;
              return element;
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-display text-2xl font-extrabold tabular-nums tracking-tight">{formatCount(total)}</span>
          <span className="text-xs text-muted">{centerLabel}</span>
        </div>
      </div>

      <ul className="w-full min-w-0 space-y-2 text-sm">
        {slices.map((slice) => (
          <li key={slice.label} className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2">
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${slice.dot}`} aria-hidden />
              <span className="truncate">{slice.label}</span>
            </span>
            <span className="shrink-0 tabular-nums text-muted">
              <strong className="text-ink">{formatCount(slice.value)}</strong> · {total > 0 ? formatPercent((slice.value / total) * 100, 0) : "0 %"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}