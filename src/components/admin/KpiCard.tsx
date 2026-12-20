import { ArrowDownRight, ArrowUpRight, Minus, type LucideIcon } from "lucide-react";
import { cn, formatPercent } from "@/lib/utils";
import type { Metric } from "@/types/analytics";

interface Props {
  label: string;
  icon: LucideIcon;
  metric: Metric | undefined;
  format: (value: number) => string;
  days: number;
  /** Pour les indicateurs où une hausse est une mauvaise nouvelle. */
  inverse?: boolean;
}

export function KpiCard({ label, icon: Icon, metric, format, days, inverse = false }: Props) {
  const change = metric?.changePct ?? null;
  const good = change === null || change === 0 ? null : inverse ? change < 0 : change > 0;

  return (
    <div className="rounded-3xl border border-line bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-ink/80">{label}</p>
        <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
      </div>
      <p className="mt-3 font-display text-3xl font-extrabold tabular-nums tracking-tight">{metric ? format(metric.value) : "–"}</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        {metric && (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-bold",
              good === null ? "bg-surface text-muted" : good ? "bg-green-100 text-green-800" : "bg-red-50 text-red-700",
            )}
          >
            {change === null ? <Minus className="h-3 w-3" aria-hidden /> : change >= 0 ? <ArrowUpRight className="h-3 w-3" aria-hidden /> : <ArrowDownRight className="h-3 w-3" aria-hidden />}
            {change === null ? "Pas de comparaison" : `${change > 0 ? "+" : ""}${formatPercent(change)}`}
          </span>
        )}
        <span className="text-muted">
          {metric ? `contre ${format(metric.previous)} les ${days} jours précédents` : `${days} derniers jours`}
        </span>
      </div>
    </div>
  );
}