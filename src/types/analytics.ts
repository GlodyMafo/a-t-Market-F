import type { OrderKind } from "@/features/orders/status";
import type { OrderStatus } from "@/types/enums";

export interface Metric {
  value: number;
  previous: number;
  /** Variation en % calculée par le serveur ; null s'il n'y a pas de période précédente à comparer. */
  changePct: number | null;
}

export interface AdminAnalytics {
  period: { days: number; from: string; to: string };
  kpis: { revenue: Metric; orders: Metric; averageOrder: Metric; newCustomers: Metric; paymentRate: Metric };
  daily: Array<{ date: string; revenue: number; orders: number; created: number }>;
  byStatus: Array<{ status: OrderStatus; count: number }>;
  byKind: Array<{ kind: OrderKind; orders: number; revenue: number }>;
  topProducts: Array<{ name: string; kind: "LOCAL" | "INTERNATIONAL"; units: number; revenue: number }>;
}