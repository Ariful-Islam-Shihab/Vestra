import type { OrderStatus, Product, SellerOrder } from '../types/vestra';

export type DateRangeKey = 'today' | '7d' | '30d' | '90d' | 'all';

export function filterByDateRange<T extends { createdAt: string }>(
  records: T[],
  range: DateRangeKey,
  nowMs: number = Date.now()
): T[] {
  if (range === 'all') return records;
  const dayMs = 24 * 60 * 60 * 1000;
  let cutoff = nowMs - 30 * dayMs;
  if (range === 'today') {
    const startOfDay = new Date(nowMs);
    startOfDay.setHours(0, 0, 0, 0);
    cutoff = startOfDay.getTime();
  } else if (range === '7d') {
    cutoff = nowMs - 7 * dayMs;
  } else if (range === '30d') {
    cutoff = nowMs - 30 * dayMs;
  } else if (range === '90d') {
    cutoff = nowMs - 90 * dayMs;
  }
  return records.filter((rec) => {
    const t = new Date(rec.createdAt).getTime();
    return Number.isFinite(t) && t >= cutoff;
  });
}

export const SELLER_ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  order_placed: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['out_for_delivery'],
  out_for_delivery: ['delivered'],
  delivered: ['return_requested'],
  return_requested: ['refund_processing'],
  refund_processing: ['refunded'],
  cancelled: [],
  refunded: [],
};

export function canSellerTransitionOrder(from: OrderStatus, to: OrderStatus): boolean {
  return SELLER_ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export interface ComputedSellerMetrics {
  grossSales: number;
  totalDiscounts: number;
  totalRefunds: number;
  netRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  averageOrderValue: number;
  conversionRate: number;
  repeatCustomerRate: number;
  totalProductViews: number;
  lowStockProducts: Product[];
  revenueSeries: { date: string; revenue: number; orders: number }[];
  categorySales: { category: string; revenue: number; units: number }[];
  statusDistribution: { status: string; count: number }[];
  topProducts: { id: string; title: string; sales: number; revenue: number; views: number; stock: number }[];
  lowestProducts: { id: string; title: string; sales: number; revenue: number; views: number; stock: number }[];
}

const EXCLUDED_FROM_REVENUE: Set<OrderStatus> = new Set(['cancelled', 'refunded']);

export function computeSellerAnalytics(
  sellerOrders: SellerOrder[],
  products: Product[],
  range: DateRangeKey = 'all',
  nowMs: number = Date.now()
): ComputedSellerMetrics {
  const scopedOrders = filterByDateRange(sellerOrders, range, nowMs);

  let grossSales = 0;
  let totalDiscounts = 0;
  let totalRefunds = 0;
  let netRevenue = 0;
  let pendingOrders = 0;
  let completedOrders = 0;
  let cancelledOrders = 0;

  const customerOrderCounts = new Map<string, number>();
  const revenueByDate = new Map<string, { revenue: number; orders: number }>();
  const statusMap = new Map<OrderStatus, number>();
  const productPerfMap = new Map<string, { revenue: number; units: number }>();
  const productById = new Map(products.map((p) => [p.id, p]));
  const categoryMap = new Map<string, { revenue: number; units: number }>();

  for (const order of scopedOrders) {
    statusMap.set(order.status, (statusMap.get(order.status) ?? 0) + 1);
    customerOrderCounts.set(
      order.customerId,
      (customerOrderCounts.get(order.customerId) ?? 0) + 1
    );

    if (order.status === 'cancelled') {
      cancelledOrders += 1;
      continue;
    }
    if (order.status === 'refunded') {
      totalRefunds += order.refundAmount || order.netTotal;
      continue;
    }

    grossSales += order.subtotal;
    totalDiscounts += order.discountAmount;
    totalRefunds += order.refundAmount || 0;
    const validNet = Math.max(0, order.netTotal - (order.refundAmount || 0));
    if (!EXCLUDED_FROM_REVENUE.has(order.status)) {
      netRevenue += validNet;
    }

    if (order.status === 'delivered') {
      completedOrders += 1;
    } else if (
      ['order_placed', 'confirmed', 'processing', 'shipped', 'out_for_delivery'].includes(
        order.status
      )
    ) {
      pendingOrders += 1;
    }

    const dayKey = order.createdAt.slice(0, 10);
    const prevDay = revenueByDate.get(dayKey) ?? { revenue: 0, orders: 0 };
    revenueByDate.set(dayKey, {
      revenue: prevDay.revenue + validNet,
      orders: prevDay.orders + 1,
    });

    for (const item of order.items) {
      const prevProd = productPerfMap.get(item.productId) ?? { revenue: 0, units: 0 };
      productPerfMap.set(item.productId, {
        revenue: prevProd.revenue + item.lineTotal,
        units: prevProd.units + item.quantity,
      });

      const prod = productById.get(item.productId);
      const cat = prod?.categorySlug ?? 'other';
      const prevCat = categoryMap.get(cat) ?? { revenue: 0, units: 0 };
      categoryMap.set(cat, {
        revenue: prevCat.revenue + item.lineTotal,
        units: prevCat.units + item.quantity,
      });
    }
  }

  const validOrdersCount = scopedOrders.filter(
    (o) => !EXCLUDED_FROM_REVENUE.has(o.status)
  ).length;

  const uniqueCustomers = customerOrderCounts.size;
  const repeatCustomers = Array.from(customerOrderCounts.values()).filter((c) => c > 1).length;
  const totalProductViews = products.reduce((sum, p) => sum + (p.viewsCount || 0), 0);

  const revenueSeries = Array.from(revenueByDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, vals]) => ({
      date: date.slice(5),
      revenue: Math.round(vals.revenue),
      orders: vals.orders,
    }));

  const categorySales = Array.from(categoryMap.entries())
    .map(([category, vals]) => ({
      category: category.replace(/-/g, ' '),
      revenue: Math.round(vals.revenue),
      units: vals.units,
    }))
    .sort((a, b) => b.revenue - a.revenue);

  const statusDistribution = Array.from(statusMap.entries()).map(([status, count]) => ({
    status: status.replace(/_/g, ' '),
    count,
  }));

  const productList = products
    .filter((p) => p.status !== 'removed')
    .map((p) => {
      const perf = productPerfMap.get(p.id) ?? { revenue: 0, units: 0 };
      return {
        id: p.id,
        title: p.title,
        sales: perf.units,
        revenue: Math.round(perf.revenue),
        views: p.viewsCount || 0,
        stock: p.stock,
      };
    });

  const topProducts = [...productList].sort((a, b) => b.revenue - a.revenue || b.sales - a.sales).slice(0, 5);
  const lowestProducts = [...productList].sort((a, b) => a.revenue - b.revenue || a.sales - b.sales).slice(0, 5);
  const lowStockProducts = products.filter((p) => p.status === 'active' && p.stock <= 5);

  return {
    grossSales: Math.round(grossSales),
    totalDiscounts: Math.round(totalDiscounts),
    totalRefunds: Math.round(totalRefunds),
    netRevenue: Math.round(netRevenue),
    totalOrders: scopedOrders.length,
    pendingOrders,
    completedOrders,
    cancelledOrders,
    averageOrderValue: validOrdersCount > 0 ? Math.round(netRevenue / validOrdersCount) : 0,
    conversionRate:
      totalProductViews > 0
        ? Math.round((validOrdersCount / totalProductViews) * 1000) / 10
        : 0,
    repeatCustomerRate:
      uniqueCustomers > 0
        ? Math.round((repeatCustomers / uniqueCustomers) * 1000) / 10
        : 0,
    totalProductViews,
    lowStockProducts,
    revenueSeries,
    categorySales,
    statusDistribution,
    topProducts,
    lowestProducts,
  };
}
