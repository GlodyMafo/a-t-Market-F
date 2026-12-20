import { cn } from "@/lib/utils";

export interface BarItem {
  key: string;
  label: string;
  hint?: string;
  value: number;
  display: string;
}

/** Barres horizontales proportionnelles à la plus grande valeur. */
export function BarList({ items, barClass = "bg-brand-500" }: { items: BarItem[]; barClass?: string }) {
  const max = Math.max(0, ...items.map((i) => i.value));
  return (
    <ul className="space-y-4">
      {items.map((item) => (
        <li key={item.key}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-semibold">{item.label}</span>
            <span className="shrink-0 font-bold tabular-nums">{item.display}</span>
          </div>
          {item.hint && <p className="text-xs text-muted">{item.hint}</p>}
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface" aria-hidden>
            <div className={cn("h-full rounded-full motion-safe:transition-all", barClass)} style={{ width: `${max > 0 ? Math.max((item.value / max) * 100, 2) : 0}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}