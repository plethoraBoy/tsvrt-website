export interface ReportTopItem {
  name: string;
  qty: number;
  revenue: number;
}

export interface SalesReport {
  totalSales: number;
  totalOrders: number;
  avgOrderValue: number;
  byDay: Record<string, number>;
  topItems: ReportTopItem[];
  paymentBreakdown: Record<string, number>;
}

export interface DashboardReport {
  totalSales: number;
  totalOrders: number;
  avgOrderValue: number;
  pending: number;
  completed: number;
  cancelled: number;
  lowStock: unknown[];
  bestSellers: Array<{ name: string; qty: number }>;
  recent: unknown[];
}

export interface PagedEnvelope<T> {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}
