"use client";

import { Banknote, ChevronRight, Package, Receipt, ShoppingBag, UserPlus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { BarList } from "@/components/admin/charts/BarList";
import { AreaChart } from "@/components/admin/charts/AreaChart";
import { DonutChart, type Slice } from "@/components/admin/charts/DonutChart";
import { KpiCard } from "@/components/admin/KpiCard";
import { ErrorState } from "@/components/feedback/ErrorState";
import { StatusBadge } from "@/components/orders/OrderStatusBadge";
import { orderReference } from "@/features/checkout/orderState";
import { useAdminAnalytics, useAdminDashboard, useAdminOrders, useAdminStats } from "@/features/admin/hooks";
import { KIND_LABEL, ORDER_STATUS, orderKind } from "@/features/orders/status";
import { cn, formatCount, formatDateTime, formatDayLabel, formatPercent, formatUsd, resolveImageUrl } from "@/lib/utils";
import { errorMessage } from "@/services/api/errors";
import type { OrderStatus } from "@/types/enums";

const RANGES = [7, 30, 90] as const;

interface Counter {
  key: "internationalToPurchase" | "quotesPendingReview" | "localToPrepare" | "partiallyPaid" | "outOfStockProducts";
  label: string;
  hint: string;
  href: string;
}

const COUNTERS: Counter[] = [
  { key: "internationalToPurchase", label: "Produits à acheter", hint: "Commandes payées avec articles importés", href: "/admin/purchases" },
  { key: "quotesPendingReview", label: "Devis à valider", hint: "En attente de votre décision", href: "/admin/quotes" },
  { key: "localToPrepare", label: "Commandes locales à préparer", hint: "Payées, à préparer et livrer", href: "/admin/orders" },
  { key: "partiallyPaid", label: "Paiements partiels", hint: "Reste à encaisser", href: "/admin/orders" },
  { key: "outOfStockProducts", label: "Produits en rupture", hint: "Produits locaux actifs sans stock", href: "/admin/stock" },
];

const SERIES = [
  { key: "revenue", label: "Chiffre d'affaires", format: (n: number) => formatUsd(n) },
  { key: "orders", label: "Commandes payées", format: (n: number) => formatCount(n) },
  { key: "created", label: "Commandes créées", format: (n: number) => formatCount(n) },
] as const;

const STATUS_STYLE: Record<OrderStatus, { stroke: string; dot: string }> = {
  PAID: { stroke: "stroke-brand-500", dot: "bg-brand-500" },
  DELIVERED: { stroke: "stroke-green-500", dot: "bg-green-500" },
  PARTIALLY_PAID: { stroke: "stroke-amber-400", dot: "bg-amber-400" },
  PENDING_PAYMENT: { stroke: "stroke-brand-200", dot: "bg-brand-200" },
  CANCELLED: { stroke: "stroke-red-400", dot: "bg-red-400" },
};

function Card({ title, subtitle, action, children, className }: { title: string; subtitle?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-3xl border border-line bg-white p-5 md:p-6", className)}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-extrabold tracking-tight">{title}</h2>
          {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function DashboardView() {
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);
  const [seriesKey, setSeriesKey] = useState<(typeof SERIES)[number]["key"]>("revenue");
  const dashboard = useAdminDashboard();
  const analytics = useAdminAnalytics(days);
  const totals = useAdminStats();
  const recent = useAdminOrders(1, 6);

  const a = analytics.data;
  const series = SERIES.find((s) => s.key === seriesKey) ?? SERIES[0];
  const points = (a?.daily ?? []).map((d) => ({ label: formatDayLabel(d.date), value: d[seriesKey] }));
  const sumOfSeries = points.reduce((sum, p) => sum + p.value, 0);

  const slices: Slice[] = (a?.byStatus ?? []).map((s) => ({
    label: ORDER_STATUS[s.status].label,
    value: s.count,
    ...STATUS_STYLE[s.status],
  }));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight md:text-3xl">Tableau de bord</h1>
          <p className="mt-1 text-sm text-muted">Vue d&apos;ensemble de la boutique.</p>
        </div>
        <div role="group" aria-label="Période d'analyse" className="inline-flex rounded-full bg-white p-1 ring-1 ring-line">
          {RANGES.map((range) => (
            <button
              key={range}
              type="button"
              aria-pressed={days === range}
              onClick={() => setDays(range)}
              className={cn("min-h-10 rounded-full px-4 text-sm font-semibold motion-safe:transition-colors", days === range ? "bg-brand-500 text-white" : "text-ink/70 hover:bg-surface")}
            >
              {range} jours
            </button>
          ))}
        </div>
      </div>

      {/* À traiter */}
      <section aria-labelledby="todo-title">
        <h2 id="todo-title" className="mb-3 text-sm font-bold uppercase tracking-wider text-muted">
          À traiter
        </h2>
        {dashboard.error ? (
          <ErrorState title="Compteurs indisponibles" message={errorMessage(dashboard.error)} onRetry={() => dashboard.refetch()} />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {COUNTERS.map((counter) => {
              const value = dashboard.data?.[counter.key];
              const urgent = (value ?? 0) > 0;
              return (
                <li key={counter.key}>
                  <Link href={counter.href} className="block h-full rounded-3xl border border-line bg-white p-4 motion-safe:transition-shadow hover:shadow-md">
                    <p className="text-sm font-semibold text-ink/80">{counter.label}</p>
                    <p className={cn("mt-1 font-display text-3xl font-extrabold tabular-nums tracking-tight", urgent ? "text-brand-600" : "text-muted")}>{value ?? "–"}</p>
                    <p className="mt-0.5 text-xs text-muted">{counter.hint}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Indicateurs */}
      <section aria-labelledby="kpi-title">
        <h2 id="kpi-title" className="sr-only">
          Indicateurs sur {days} jours
        </h2>
        {analytics.error && !a ? (
          <ErrorState title="Indicateurs indisponibles" message={errorMessage(analytics.error)} onRetry={() => analytics.refetch()} />
        ) : (
          <div className={cn("grid gap-3 sm:grid-cols-2 xl:grid-cols-4", analytics.isPlaceholderData && "opacity-60 motion-safe:transition-opacity")}>
            <KpiCard label="Chiffre d'affaires" icon={Banknote} metric={a?.kpis.revenue} format={formatUsd} days={days} />
            <KpiCard label="Commandes payées" icon={ShoppingBag} metric={a?.kpis.orders} format={formatCount} days={days} />
            <KpiCard label="Panier moyen" icon={Receipt} metric={a?.kpis.averageOrder} format={formatUsd} days={days} />
            <KpiCard label="Nouveaux clients" icon={UserPlus} metric={a?.kpis.newCustomers} format={formatCount} days={days} />
          </div>
        )}
      </section>

      {/* Évolution + statuts */}
      <div className="grid gap-4 xl:grid-cols-3">
        <Card
          className="xl:col-span-2"
          title="Évolution"
          subtitle={`${series.label} par jour · total ${series.format(sumOfSeries)} · par date de commande`}
          action={
            <div role="group" aria-label="Série affichée" className="inline-flex rounded-full bg-surface p-1">
              {SERIES.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  aria-pressed={seriesKey === s.key}
                  onClick={() => setSeriesKey(s.key)}
                  className={cn("min-h-9 rounded-full px-3 text-xs font-semibold motion-safe:transition-colors", seriesKey === s.key ? "bg-white text-brand-700 shadow-sm" : "text-ink/70 hover:text-ink")}
                >
                  {s.label}
                </button>
              ))}
            </div>
          }
        >
          {analytics.isLoading ? <div className="skeleton h-64 rounded-2xl bg-ink/[0.06]" aria-busy="true" /> : <AreaChart points={points} formatValue={series.format} ariaLabel={`${series.label} par jour sur ${days} jours`} />}
        </Card>

        <Card title="Commandes par statut" subtitle={`Créées sur ${days} jours`}>
          {analytics.isLoading ? (
            <div className="skeleton h-40 rounded-2xl bg-ink/[0.06]" aria-busy="true" />
          ) : slices.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">Aucune commande sur cette période.</p>
          ) : (
            <DonutChart slices={slices} centerLabel="commandes" ariaLabel={`Répartition des commandes par statut sur ${days} jours`} />
          )}
          {a && (
            <p className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-3 text-sm">
              <span className="text-muted">Taux de paiement</span>
              <span className="font-bold tabular-nums">
                {formatPercent(a.kpis.paymentRate.value)}{" "}
                <span className="text-xs font-normal text-muted">(avant : {formatPercent(a.kpis.paymentRate.previous)})</span>
              </span>
            </p>
          )}
        </Card>
      </div>

      {/* Types et produits */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Chiffre d'affaires par type" subtitle="Commandes payées sur la période">
          {a && a.byKind.length > 0 ? (
            <BarList items={a.byKind.map((k) => ({ key: k.kind, label: KIND_LABEL[k.kind], hint: `${formatCount(k.orders)} commande${k.orders > 1 ? "s" : ""}`, value: k.revenue, display: formatUsd(k.revenue) }))} />
          ) : (
            <p className="py-8 text-center text-sm text-muted">Aucune vente sur cette période.</p>
          )}
        </Card>

        <Card title="Meilleurs produits" subtitle="Par chiffre d'affaires">
          {a && a.topProducts.length > 0 ? (
            <BarList
              barClass="bg-brand-400"
              items={a.topProducts.map((p) => ({
                key: `${p.kind}-${p.name}`,
                label: p.name,
                hint: `${p.kind === "LOCAL" ? "Local" : "Import"} · ${formatCount(p.units)} unité${p.units > 1 ? "s" : ""}`,
                value: p.revenue,
                display: formatUsd(p.revenue),
              }))}
            />
          ) : (
            <p className="py-8 text-center text-sm text-muted">Aucune vente sur cette période.</p>
          )}
        </Card>
      </div>

      {/* Dernières commandes */}
      <section aria-labelledby="recent-title">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="recent-title" className="text-sm font-bold uppercase tracking-wider text-muted">
            Dernières commandes
          </h2>
          <Link href="/admin/orders" className="inline-flex items-center text-sm font-semibold text-brand-600 hover:underline">
            Toutes les commandes <ChevronRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        <ul className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-white">
          {recent.isLoading && <li className="skeleton h-16" aria-busy="true" />}
          {recent.error && <li className="p-4 text-sm text-muted">Impossible de charger les commandes.</li>}
          {recent.data?.items.length === 0 && <li className="p-6 text-center text-sm text-muted">Aucune commande pour l&apos;instant.</li>}
          {recent.data?.items.map((order) => {
            const status = ORDER_STATUS[order.status];
            const first = order.items[0];
            const image = resolveImageUrl([...(first?.product?.images ?? [])].sort((x, y) => x.position - y.position)[0]?.imageUrl);
            return (
              <li key={order.id}>
                <Link href={`/admin/orders/${encodeURIComponent(order.id)}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 hover:bg-surface">
                  <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-surface">
                    {image ? <Image src={image} alt="" fill unoptimized sizes="44px" className="object-cover" /> : <span className="flex h-full items-center justify-center text-muted"><Package className="h-4 w-4" aria-hidden /></span>}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-bold">{orderReference(order.id)}</span>
                    <span className="block truncate text-sm text-muted">{order.user.email}</span>
                  </span>
                  <span className="hidden text-xs text-muted md:block">{formatDateTime(order.createdAt)}</span>
                  <span className="ml-auto flex items-center gap-3">
                    <span className="hidden rounded-full bg-surface px-2.5 py-0.5 text-xs font-semibold text-muted sm:inline">{KIND_LABEL[orderKind(order.items)]}</span>
                    <StatusBadge label={status.label} tone={status.tone} />
                    <span className="w-20 text-right font-bold tabular-nums">{formatUsd(order.totalAmount)}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        {totals.data && (
          <p className="mt-3 text-xs text-muted">
            Depuis le lancement : {formatCount(totals.data.totalOrders)} commandes dont {formatCount(totals.data.paidOrders)} payées, {formatCount(totals.data.totalUsers)} clients, {formatUsd(totals.data.totalRevenue)} encaissés.
          </p>
        )}
      </section>
    </div>
  );
}