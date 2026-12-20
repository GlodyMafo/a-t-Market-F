"use client";

import { useMemo, useState, type PointerEvent } from "react";
import { formatCompact } from "@/lib/utils";

export interface ChartPoint {
  label: string;
  value: number;
}

interface Props {
  points: ChartPoint[];
  formatValue: (value: number) => string;
  /** Description pour les lecteurs d'écran ; un tableau équivalent est fourni. */
  ariaLabel: string;
}

const W = 640;
const H = 260;
const PAD = { top: 16, right: 16, bottom: 30, left: 48 };
const INNER_W = W - PAD.left - PAD.right;
const INNER_H = H - PAD.top - PAD.bottom;

/** Plafond « rond » (1, 2, 5 × 10^n) pour des graduations lisibles. */
function niceMax(value: number): number {
  if (value <= 0) return 1;
  const exp = 10 ** Math.floor(Math.log10(value));
  const f = value / exp;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * exp;
}

export function AreaChart({ points, formatValue, ariaLabel }: Props) {
  const [active, setActive] = useState<number | null>(null);
  const n = points.length;

  const model = useMemo(() => {
    const max = niceMax(Math.max(0, ...points.map((p) => p.value)));
    const x = (i: number) => PAD.left + (n <= 1 ? INNER_W / 2 : (i / (n - 1)) * INNER_W);
    const y = (v: number) => PAD.top + INNER_H - (v / max) * INNER_H;
    const coords = points.map((p, i) => ({ x: x(i), y: y(p.value) }));
    const line = coords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
    const base = PAD.top + INNER_H;
    const area = n > 0 ? `${line} L${coords[n - 1].x.toFixed(1)},${base} L${coords[0].x.toFixed(1)},${base} Z` : "";
    const yTicks = [0, 1, 2, 3, 4].map((i) => ({ value: (max * i) / 4, y: y((max * i) / 4) }));
    const xTicks = [...new Set([0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(r * (n - 1))))].filter((i) => i >= 0 && i < n);
    return { coords, line, area, yTicks, xTicks };
  }, [points, n]);

  if (n === 0) return <p className="py-16 text-center text-sm text-muted">Aucune donnée sur cette période.</p>;

  function onMove(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * W;
    const ratio = (px - PAD.left) / INNER_W;
    setActive(Math.min(n - 1, Math.max(0, Math.round(ratio * (n - 1)))));
  }

  const point = active !== null ? points[active] : null;
  const at = active !== null ? model.coords[active] : null;
  const leftPct = at ? (at.x / W) * 100 : 0;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={ariaLabel}
        className="h-auto w-full touch-pan-y select-none"
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setActive(null)}
      >
        {model.yTicks.map((tick) => (
          <g key={tick.value}>
            <line x1={PAD.left} x2={W - PAD.right} y1={tick.y} y2={tick.y} className="stroke-line" strokeDasharray={tick.value === 0 ? undefined : "3 4"} />
            <text x={PAD.left - 8} y={tick.y + 4} textAnchor="end" className="fill-muted text-[11px]">
              {formatCompact(tick.value)}
            </text>
          </g>
        ))}
        {model.xTicks.map((i) => (
          <text key={i} x={model.coords[i].x} y={H - 8} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"} className="fill-muted text-[11px]">
            {points[i].label}
          </text>
        ))}

        <path d={model.area} className="fill-brand-500" fillOpacity={0.12} />
        <path d={model.line} fill="none" className="stroke-brand-500" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />

        {at && (
          <g>
            <line x1={at.x} x2={at.x} y1={PAD.top} y2={PAD.top + INNER_H} className="stroke-brand-300" strokeDasharray="3 3" />
            <circle cx={at.x} cy={at.y} r={5} className="fill-white stroke-brand-500" strokeWidth={2.5} />
          </g>
        )}
      </svg>

      {point && (
        <div
          role="status"
          className="pointer-events-none absolute top-0 rounded-xl bg-ink px-3 py-2 text-xs text-white shadow-lg"
          style={{ left: `${leftPct}%`, transform: `translateX(${leftPct < 18 ? "0" : leftPct > 82 ? "-100%" : "-50%"})` }}
        >
          <p className="text-white/70">{point.label}</p>
          <p className="font-bold tabular-nums">{formatValue(point.value)}</p>
        </div>
      )}

      <table className="sr-only">
        <caption>{ariaLabel}</caption>
        <tbody>
          {points.map((p) => (
            <tr key={p.label}>
              <th scope="row">{p.label}</th>
              <td>{formatValue(p.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}