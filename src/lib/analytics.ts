import type {
  AbandonedCheckout,
  EnquiryRecord,
  ExpenseRecord,
  OrderRecord,
  PaymentRecord,
  QuotationRecord,
} from '../types/domain';

export type DateRangeFilter =
  | 'all'
  | 'today'
  | 'last7'
  | 'last30'
  | 'currentMonth'
  | 'previousMonth'
  | 'currentYear';

export interface FinancialAnalyticsSummary {
  grossRevenuePaise: number;      // Total invoiced value of paid/completed orders (incl. GST)
  netRevenuePaise: number;        // Taxable revenue excluding GST and refunds
  taxesCollectedPaise: number;    // Total GST collected on paid orders
  collectionsPaise: number;       // Captured payment inflows
  pendingPaymentsPaise: number;   // Pending order value awaiting payment
  failedPaymentsPaise: number;    // Failed payment attempt volume
  refundsPaise: number;           // Refunded order/payment value
  expensesPaise: number;          // Admin-recorded business expenses
  netProfitPaise: number;         // Net Revenue minus Expenses (explicitly distinct from Gross Revenue)
  totalOrders: number;
  paidOrders: number;
  uniqueCustomers: number;
  returningCustomers: number;
  totalEnquiries: number;
  pendingQuotations: number;
  acceptedQuotations: number;
  quotationConversionRate: number;
  abandonedCartsCount: number;
  abandonedValuePaise: number;
  recoveredCartsCount: number;
  recoveredRevenuePaise: number;
  topProducts: Array<{ name: string; revenuePaise: number; units: number }>;
  topCustomers: Array<{ name: string; email: string; revenuePaise: number; orders: number }>;
  monthlySeries: Array<{ month: string; grossRupees: number; netRupees: number; orders: number }>;
}

export function isWithinDateRange(isoDate: string, filter: DateRangeFilter, now = new Date()): boolean {
  if (filter === 'all') return true;
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return false;

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  switch (filter) {
    case 'today':
      return d >= startOfToday;
    case 'last7': {
      const cutoff = new Date(startOfToday);
      cutoff.setDate(cutoff.getDate() - 6);
      return d >= cutoff;
    }
    case 'last30': {
      const cutoff = new Date(startOfToday);
      cutoff.setDate(cutoff.getDate() - 29);
      return d >= cutoff;
    }
    case 'currentMonth':
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    case 'previousMonth': {
      const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return d.getFullYear() === prev.getFullYear() && d.getMonth() === prev.getMonth();
    }
    case 'currentYear':
      return d.getFullYear() === now.getFullYear();
    default:
      return true;
  }
}

export function computeBusinessAnalytics(params: {
  orders: OrderRecord[];
  payments: PaymentRecord[];
  enquiries: EnquiryRecord[];
  quotations: QuotationRecord[];
  abandonedCheckouts: AbandonedCheckout[];
  expenses: ExpenseRecord[];
  range?: DateRangeFilter;
  now?: Date;
}): FinancialAnalyticsSummary {
  const range = params.range ?? 'all';
  const now = params.now ?? new Date();

  const orders = params.orders.filter((o) => isWithinDateRange(o.createdAt, range, now));
  const payments = params.payments.filter((p) => isWithinDateRange(p.createdAt, range, now));
  const enquiries = params.enquiries.filter((e) => isWithinDateRange(e.createdAt, range, now));
  const quotations = params.quotations.filter((q) => isWithinDateRange(q.createdAt, range, now));
  const abandoned = params.abandonedCheckouts.filter((a) => isWithinDateRange(a.createdAt, range, now));
  const expenses = params.expenses.filter((ex) => isWithinDateRange(ex.date, range, now));

  const paidStatuses = new Set(['paid', 'processing', 'ready', 'completed']);
  const paidOrders = orders.filter((o) => paidStatuses.has(o.status));
  const pendingOrders = orders.filter((o) => o.status === 'pending');
  const refundedOrders = orders.filter((o) => o.status === 'refunded');

  const grossRevenuePaise = paidOrders.reduce((s, o) => s + o.totalPaise, 0);
  const taxesCollectedPaise = paidOrders.reduce((s, o) => s + o.taxPaise, 0);
  const refundsPaise = refundedOrders.reduce((s, o) => s + o.totalPaise, 0);
  const netRevenuePaise = Math.max(
    0,
    paidOrders.reduce((s, o) => s + (o.subtotalPaise - o.discountPaise), 0) - refundsPaise
  );

  const collectionsPaise = payments
    .filter((p) => p.status === 'captured')
    .reduce((s, p) => s + p.amountPaise, 0);
  const pendingPaymentsPaise = pendingOrders.reduce((s, o) => s + o.totalPaise, 0);
  const failedPaymentsPaise = payments
    .filter((p) => p.status === 'failed')
    .reduce((s, p) => s + p.amountPaise, 0);

  const expensesPaise = expenses.reduce((s, e) => s + e.amountPaise, 0);
  const netProfitPaise = netRevenuePaise - expensesPaise;

  // Customer repeat tracking
  const customerOrderCount = new Map<string, { name: string; email: string; revenuePaise: number; orders: number }>();
  for (const o of paidOrders) {
    const key = o.billing.email.toLowerCase();
    const cur = customerOrderCount.get(key) ?? {
      name: o.billing.fullName,
      email: o.billing.email,
      revenuePaise: 0,
      orders: 0,
    };
    cur.revenuePaise += o.totalPaise;
    cur.orders += 1;
    customerOrderCount.set(key, cur);
  }
  const uniqueCustomers = customerOrderCount.size;
  const returningCustomers = Array.from(customerOrderCount.values()).filter((c) => c.orders > 1).length;

  // Product leaderboard
  const productMap = new Map<string, { name: string; revenuePaise: number; units: number }>();
  for (const o of paidOrders) {
    for (const item of o.items) {
      const cur = productMap.get(item.productId) ?? { name: item.name, revenuePaise: 0, units: 0 };
      cur.revenuePaise += item.lineTotalPaise;
      cur.units += item.quantity;
      productMap.set(item.productId, cur);
    }
  }

  // Quotations funnel
  const pendingQuotations = quotations.filter(
    (q) => q.status === 'Quotation Prepared' || q.status === 'Sent'
  ).length;
  const acceptedQuotations = quotations.filter(
    (q) => q.status === 'Accepted' || q.status === 'Converted to Order'
  ).length;
  const quotationConversionRate =
    quotations.length > 0 ? Math.round((acceptedQuotations / quotations.length) * 1000) / 10 : 0;

  // Abandoned checkout metrics
  const activeAbandoned = abandoned.filter((a) => a.status === 'abandoned');
  const recovered = abandoned.filter((a) => a.status === 'recovered');

  // Monthly revenue chart series
  const monthBuckets = new Map<string, { grossPaise: number; netPaise: number; orders: number }>();
  for (const o of paidOrders) {
    const d = new Date(o.createdAt);
    const label = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const cur = monthBuckets.get(label) ?? { grossPaise: 0, netPaise: 0, orders: 0 };
    cur.grossPaise += o.totalPaise;
    cur.netPaise += o.subtotalPaise - o.discountPaise;
    cur.orders += 1;
    monthBuckets.set(label, cur);
  }
  const monthlySeries = Array.from(monthBuckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, v]) => ({
      month,
      grossRupees: Math.round(v.grossPaise / 100),
      netRupees: Math.round(v.netPaise / 100),
      orders: v.orders,
    }));

  return {
    grossRevenuePaise,
    netRevenuePaise,
    taxesCollectedPaise,
    collectionsPaise,
    pendingPaymentsPaise,
    failedPaymentsPaise,
    refundsPaise,
    expensesPaise,
    netProfitPaise,
    totalOrders: orders.length,
    paidOrders: paidOrders.length,
    uniqueCustomers,
    returningCustomers,
    totalEnquiries: enquiries.length,
    pendingQuotations,
    acceptedQuotations,
    quotationConversionRate,
    abandonedCartsCount: activeAbandoned.length,
    abandonedValuePaise: activeAbandoned.reduce((s, a) => s + a.totalPaise, 0),
    recoveredCartsCount: recovered.length,
    recoveredRevenuePaise: recovered.reduce((s, a) => s + a.totalPaise, 0),
    topProducts: Array.from(productMap.values())
      .sort((a, b) => b.revenuePaise - a.revenuePaise)
      .slice(0, 6),
    topCustomers: Array.from(customerOrderCount.values())
      .sort((a, b) => b.revenuePaise - a.revenuePaise)
      .slice(0, 6),
    monthlySeries,
  };
}
