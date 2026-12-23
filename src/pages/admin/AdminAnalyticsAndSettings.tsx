import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  Download,
  Save,
  Plus,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Receipt,
  ClipboardList,
  ShoppingBag,
  Palette,
} from 'lucide-react';
import { useAdmin } from './AdminLayout';
import { useApp } from '../../context/AppContext';
import { formatINR } from '../../lib/gst';
import type { DateRangeFilter } from '../../lib/analytics';
import type { BusinessSettings, MessageTemplate } from '../../types/domain';

const RANGE_OPTIONS: Array<{ value: DateRangeFilter; label: string }> = [
  { value: 'all', label: 'All Time' },
  { value: 'today', label: 'Today' },
  { value: 'last7', label: 'Last 7 Days' },
  { value: 'last30', label: 'Last 30 Days' },
  { value: 'currentMonth', label: 'Current Month' },
  { value: 'previousMonth', label: 'Previous Month' },
  { value: 'currentYear', label: 'Current Year' },
];

export function AdminOverviewPage() {
  const { overview, dateRange, setDateRange } = useAdmin();
  if (!overview) return null;

  const { analytics, store } = overview;

  return (
    <div className="space-y-6">
      {/* Date Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#0F172A]">Business Operations Overview</h2>
          <p className="text-xs text-[#64748B]">
            {store.settings.businessName} · GSTIN {store.settings.gstin} · Medchal, Telangana
          </p>
        </div>
        <select
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value as DateRangeFilter)}
          className="h-9 px-3 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#334155]"
        >
          {RANGE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="text-xs font-semibold text-[#64748B]">Gross Revenue (Incl. GST)</div>
          <div className="mt-2 text-2xl font-bold text-[#0F172A] tabular-nums">
            {formatINR(analytics.grossRevenuePaise)}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">
            Net Revenue: <strong className="text-[#0F172A]">{formatINR(analytics.netRevenuePaise)}</strong>
          </div>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="text-xs font-semibold text-[#64748B]">GST Collected & Collections</div>
          <div className="mt-2 text-2xl font-bold text-[#0B4A99] tabular-nums">
            {formatINR(analytics.taxesCollectedPaise)}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">
            Captured Payments: <strong className="text-[#0F172A]">{formatINR(analytics.collectionsPaise)}</strong>
          </div>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="text-xs font-semibold text-[#64748B]">Orders & Enquiries</div>
          <div className="mt-2 text-2xl font-bold text-[#0F172A] tabular-nums">
            {analytics.paidOrders} / {analytics.totalOrders}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">
            Quote Requests: <strong className="text-[#0F172A]">{analytics.totalEnquiries}</strong> · Pending Quotes: {analytics.pendingQuotations}
          </div>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="text-xs font-semibold text-[#64748B]">Net Profit (After Expenses)</div>
          <div className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">
            {formatINR(analytics.netProfitPaise)}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">
            Expenses: <strong className="text-[#0F172A]">{formatINR(analytics.expensesPaise)}</strong>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { to: '/admin/page-editor', label: 'Visual Website Builder', desc: 'Edit homepage & custom pages', icon: Palette },
          { to: '/admin/quotations', label: 'Enquiries & Quotations', desc: `${store.enquiries.length} requests logged`, icon: ClipboardList },
          { to: '/admin/invoices', label: 'Official Tax Invoices', desc: `${store.invoices.length} GST invoices issued`, icon: Receipt },
          { to: '/admin/store', label: 'Digital Store Catalog', desc: `${store.digitalProducts.length} paid packs`, icon: ShoppingBag },
        ].map((q) => {
          const Icon = q.icon;
          return (
            <Link
              key={q.to}
              to={q.to}
              className="bg-white border border-[#E2E8F0] hover:border-[#0B4A99] rounded-xl p-4 flex items-center justify-between transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#F1F5F9] text-[#1A1A5E] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#0F172A]">{q.label}</div>
                  <div className="text-[11px] text-[#64748B]">{q.desc}</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#94A3B8]" />
            </Link>
          );
        })}
      </div>

      {/* Recent Activity Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#0F172A]">Recent Orders</h3>
            <Link to="/admin/orders" className="text-xs font-semibold text-[#0B4A99]">
              View all
            </Link>
          </div>
          {store.orders.length === 0 ? (
            <p className="text-xs text-[#64748B] py-4">No orders placed yet.</p>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {store.orders.slice(0, 5).map((o) => (
                <div key={o.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-mono font-semibold text-[#0F172A]">{o.orderNumber}</div>
                    <div className="text-[#64748B]">{o.billing.fullName}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold tabular-nums">{formatINR(o.totalPaise)}</div>
                    <div className="capitalize text-[#64748B]">{o.status}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-[#0F172A]">Recent Quote Enquiries</h3>
            <Link to="/admin/quotations" className="text-xs font-semibold text-[#0B4A99]">
              Manage quotes
            </Link>
          </div>
          {store.enquiries.length === 0 ? (
            <p className="text-xs text-[#64748B] py-4">No enquiries submitted yet.</p>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {store.enquiries.slice(0, 5).map((e) => (
                <div key={e.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold text-[#0F172A]">
                      {e.productName} (×{e.quantity})
                    </div>
                    <div className="text-[#64748B]">
                      {e.customerName} · {e.referenceNumber}
                    </div>
                  </div>
                  <span className="font-semibold text-[#1A1A5E]">{e.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminAnalyticsPage() {
  const { overview, dateRange, setDateRange, adminFetch, reloadAdmin } = useAdmin();
  const { showToast } = useApp();

  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState('Paper & Inks');
  const [expRupees, setExpRupees] = useState(0);

  if (!overview) return null;
  const { analytics, store } = overview;

  async function addExpense(e: React.FormEvent) {
    e.preventDefault();
    if (!expTitle.trim() || expRupees <= 0) return;
    const res = await adminFetch('/api/admin/collection/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: expTitle.trim(),
        category: expCategory,
        amountPaise: Math.round(Number(expRupees) * 100),
        date: new Date().toISOString().slice(0, 10),
      }),
    });
    if (res.ok) {
      setExpTitle('');
      setExpRupees(0);
      await reloadAdmin();
      showToast('Business expense recorded.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#0F172A]">Financial & Revenue Analytics</h2>
          <p className="text-xs text-[#64748B]">
            Strict accounting separation of Gross Revenue, Net Taxable Revenue, GST Collected,
            Refunds, Expenses, and Net Profit.
          </p>
        </div>
        <select
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value as DateRangeFilter)}
          className="h-9 px-3 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold"
        >
          {RANGE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Strict 8-Metric Financial Breakdown */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Gross Revenue (Incl. GST)', value: formatINR(analytics.grossRevenuePaise) },
          { label: 'Net Revenue (Excl. GST & Refunds)', value: formatINR(analytics.netRevenuePaise) },
          { label: 'GST Collected', value: formatINR(analytics.taxesCollectedPaise) },
          { label: 'Captured Collections', value: formatINR(analytics.collectionsPaise) },
          { label: 'Pending Payments', value: formatINR(analytics.pendingPaymentsPaise) },
          { label: 'Failed Payment Attempts', value: formatINR(analytics.failedPaymentsPaise) },
          { label: 'Refunds Issued', value: formatINR(analytics.refundsPaise) },
          { label: 'Net Profit (Net Rev − Expenses)', value: formatINR(analytics.netProfitPaise) },
        ].map((m) => (
          <div key={m.label} className="bg-white border border-[#E2E8F0] rounded-xl p-4">
            <div className="text-[11px] font-semibold text-[#64748B]">{m.label}</div>
            <div className="mt-1.5 text-xl font-bold text-[#0F172A] tabular-nums">{m.value}</div>
          </div>
        ))}
      </div>

      {/* Monthly Gross vs Net Chart */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-6">
        <h3 className="text-sm font-bold text-[#0F172A] mb-4">
          Monthly Gross vs. Net Revenue (INR)
        </h3>
        {analytics.monthlySeries.length === 0 ? (
          <p className="text-xs text-[#64748B] py-8 text-center">
            Verified paid order revenue will populate this chart automatically.
          </p>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="grossRupees" name="Gross Revenue (₹)" fill="#1A1A5E" radius={[4, 4, 0, 0]} />
                <Bar dataKey="netRupees" name="Net Revenue (₹)" fill="#D6231F" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Record Business Expense + Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={addExpense} className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#0F172A]">Record Operating Expense</h3>
          <p className="text-xs text-[#64748B]">
            Net Profit strictly subtracts recorded expenses ({formatINR(analytics.expensesPaise)})
            from Net Revenue.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={expTitle}
              onChange={(e) => setExpTitle(e.target.value)}
              placeholder="Expense item"
              required
              className="h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs"
            />
            <input
              type="text"
              value={expCategory}
              onChange={(e) => setExpCategory(e.target.value)}
              placeholder="Category"
              className="h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs"
            />
            <input
              type="number"
              min={1}
              value={expRupees || ''}
              onChange={(e) => setExpRupees(Number(e.target.value))}
              placeholder="Amount (₹)"
              required
              className="h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs tabular-nums"
            />
          </div>
          <button
            type="submit"
            className="px-3.5 py-2 rounded-lg bg-[#1A1A5E] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Expense
          </button>
          {store.expenses.length > 0 && (
            <div className="pt-2 divide-y divide-[#E2E8F0] text-xs">
              {store.expenses.slice(0, 5).map((ex) => (
                <div key={ex.id} className="py-2 flex justify-between">
                  <span>
                    {ex.title} <span className="text-[#64748B]">({ex.category})</span>
                  </span>
                  <span className="font-semibold tabular-nums">{formatINR(ex.amountPaise)}</span>
                </div>
              ))}
            </div>
          )}
        </form>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#0F172A]">Top Selling Products & Funnel</h3>
          <div className="grid grid-cols-2 gap-3 text-xs bg-[#F8FAFC] p-3 rounded-lg">
            <div>
              <div className="text-[#64748B]">Quote Conversion</div>
              <div className="font-bold text-sm text-[#0F172A] tabular-nums">
                {analytics.quotationConversionRate}%
              </div>
            </div>
            <div>
              <div className="text-[#64748B]">Recovered Carts</div>
              <div className="font-bold text-sm text-[#0F172A] tabular-nums">
                {analytics.recoveredCartsCount} ({formatINR(analytics.recoveredRevenuePaise)})
              </div>
            </div>
          </div>
          {analytics.topProducts.length === 0 ? (
            <p className="text-xs text-[#64748B]">No paid product sales yet.</p>
          ) : (
            <div className="divide-y divide-[#E2E8F0] text-xs">
              {analytics.topProducts.map((tp) => (
                <div key={tp.name} className="py-2 flex justify-between">
                  <span className="font-medium text-[#0F172A]">{tp.name}</span>
                  <span className="tabular-nums font-semibold">
                    {tp.units} sold · {formatINR(tp.revenuePaise)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminReportsPage() {
  const { overview, exportCsv, adminFetch } = useAdmin();
  const { showToast } = useApp();
  if (!overview) return null;

  async function downloadJsonBackup() {
    const res = await adminFetch('/api/admin/backup');
    if (!res.ok) {
      showToast('Unable to download system backup.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lakshmi-printers-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Full system JSON backup downloaded.');
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-6">
        <h2 className="text-base font-bold text-[#0F172A] mb-1">Download Business & GST Reports</h2>
        <p className="text-xs text-[#64748B] mb-5">
          Export clean CSV ledgers for GST filing, accounting, and CRM outreach, or download a full JSON system backup.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { type: 'orders' as const, title: 'Orders Ledger CSV', count: `${overview.store.orders.length} records` },
            { type: 'invoices' as const, title: 'GST Tax Invoices CSV', count: `${overview.store.invoices.length} invoices` },
            { type: 'customers' as const, title: 'Customer Directory CSV', count: `${overview.store.customers.length} contacts` },
          ].map((r) => (
            <div key={r.type} className="border border-[#E2E8F0] rounded-xl p-4 space-y-3">
              <div>
                <div className="text-sm font-bold text-[#0F172A]">{r.title}</div>
                <div className="text-xs text-[#64748B]">{r.count}</div>
              </div>
              <button
                type="button"
                onClick={() => exportCsv(r.type)}
                className="w-full h-9 rounded-lg bg-[#1A1A5E] hover:bg-[#0B4A99] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Download CSV
              </button>
            </div>
          ))}
          <div className="border border-[#E2E8F0] rounded-xl p-4 space-y-3">
            <div>
              <div className="text-sm font-bold text-[#0F172A]">Full System JSON Backup</div>
              <div className="text-xs text-[#64748B]">All catalog, orders, CRM &amp; CMS</div>
            </div>
            <button
              type="button"
              onClick={downloadJsonBackup}
              className="w-full h-9 rounded-lg border border-[#1A1A5E] text-[#1A1A5E] hover:bg-[#1A1A5E]/5 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Export Backup JSON
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminNotificationsPage() {
  const { overview, adminFetch, reloadAdmin } = useAdmin();
  const { showToast } = useApp();
  const [channel, setChannel] = useState<'email' | 'whatsapp'>('email');
  const [editing, setEditing] = useState<MessageTemplate | null>(null);

  if (!overview) return null;
  const templates =
    channel === 'email' ? overview.store.emailTemplates : overview.store.whatsappTemplates;
  const logs = overview.store.notifications;

  async function saveTemplate() {
    if (!editing) return;
    const col = editing.channel === 'email' ? 'emailTemplates' : 'whatsappTemplates';
    const res = await adminFetch(`/api/admin/collection/${col}/${editing.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editing),
    });
    if (res.ok) {
      await reloadAdmin();
      setEditing(null);
      showToast('Template saved.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="inline-flex rounded-lg border border-[#CBD5E1] bg-white overflow-hidden">
        <button
          type="button"
          onClick={() => {
            setChannel('email');
            setEditing(null);
          }}
          className={`px-4 py-2 text-xs font-semibold ${
            channel === 'email' ? 'bg-[#1A1A5E] text-white' : 'text-[#334155]'
          }`}
        >
          Email Templates ({overview.store.emailTemplates.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setChannel('whatsapp');
            setEditing(null);
          }}
          className={`px-4 py-2 text-xs font-semibold ${
            channel === 'whatsapp' ? 'bg-[#1A1A5E] text-white' : 'text-[#334155]'
          }`}
        >
          WhatsApp Templates ({overview.store.whatsappTemplates.length})
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0]">
          {templates.map((t) => (
            <div
              key={t.id}
              onClick={() => setEditing({ ...t })}
              className={`px-5 py-3.5 cursor-pointer hover:bg-[#F8FAFC] flex items-center justify-between ${
                editing?.id === t.id ? 'bg-[#EFF6FF]/60' : ''
              }`}
            >
              <div>
                <div className="text-sm font-semibold text-[#0F172A]">{t.name}</div>
                <div className="text-xs text-[#64748B] font-mono">{t.key}</div>
              </div>
              <span className="text-xs font-semibold text-emerald-700">
                {t.enabled ? 'Enabled' : 'Disabled'}
              </span>
            </div>
          ))}
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#0F172A]">Edit Template</h3>
          {editing ? (
            <>
              {editing.channel === 'email' && (
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">Subject</label>
                  <input
                    type="text"
                    value={editing.subject || ''}
                    onChange={(e) => setEditing({ ...editing, subject: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  Message Body
                </label>
                <textarea
                  rows={6}
                  value={editing.body}
                  onChange={(e) => setEditing({ ...editing, body: e.target.value })}
                  className="w-full p-3 rounded-lg border border-[#CBD5E1] text-xs font-mono"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#334155]">
                <input
                  type="checkbox"
                  checked={editing.enabled}
                  onChange={(e) => setEditing({ ...editing, enabled: e.target.checked })}
                />
                Template enabled
              </label>
              <button
                type="button"
                onClick={saveTemplate}
                className="w-full h-9 rounded-lg bg-[#D6231F] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                Save Template
              </button>
            </>
          ) : (
            <p className="text-xs text-[#64748B]">Select a template to edit subject and copy.</p>
          )}
        </div>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0]">
          <h3 className="text-sm font-bold text-[#0F172A]">
            Notification Delivery Audit Log ({logs.length})
          </h3>
        </div>
        <div className="divide-y divide-[#E2E8F0] max-h-80 overflow-y-auto">
          {logs.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#64748B]">No dispatches logged yet.</div>
          ) : (
            logs.map((l) => (
              <div key={l.id} className="px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-semibold uppercase text-[#1A1A5E]">{l.channel}</span> ·{' '}
                  <span className="font-medium text-[#0F172A]">{l.recipient}</span> ·{' '}
                  <span className="text-[#64748B]">{l.subject || l.templateKey}</span>
                  {l.detail && <div className="text-[11px] text-[#64748B]">{l.detail}</div>}
                </div>
                <span
                  className={`font-semibold ${
                    l.status === 'sent'
                      ? 'text-emerald-700'
                      : l.status === 'not_configured'
                        ? 'text-amber-700'
                        : 'text-red-700'
                  }`}
                >
                  {l.status}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminSettingsPage() {
  const { overview, adminFetch, reloadAdmin } = useAdmin();
  const { refreshData, showToast } = useApp();
  const [form, setForm] = useState<BusinessSettings | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (overview?.store.settings) {
      setForm(JSON.parse(JSON.stringify(overview.store.settings)));
    }
  }, [overview]);

  if (!form || !overview) return null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const res = await adminFetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        await reloadAdmin();
        await refreshData();
        showToast('Business, GST, Invoice & Bank settings saved.');
      }
    } finally {
      setSaving(false);
    }
  }

  const integrations = overview.integrations;

  return (
    <div className="space-y-6">
      <form onSubmit={handleSave} className="space-y-6">
        {/* Official Business Identity */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[#0F172A]">Business & Contact Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">Business Name</label>
              <input
                type="text"
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">Proprietor</label>
              <input
                type="text"
                value={form.proprietor}
                onChange={(e) => setForm({ ...form, proprietor: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">GSTIN</label>
              <input
                type="text"
                value={form.gstin}
                onChange={(e) => setForm({ ...form, gstin: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">Phone / WhatsApp</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value, whatsappNumber: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">Official Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">Working Hours</label>
              <input
                type="text"
                value={form.workingHours}
                onChange={(e) => setForm({ ...form, workingHours: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1">Office Address</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm"
            />
          </div>
        </div>

        {/* Digital Store Payment Mode Toggle */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-[#0F172A]">
                Digital Store Online Payments (Razorpay)
              </h2>
              <p className="text-xs text-[#64748B] max-w-2xl">
                When turned OFF, ₹0 digital products download free directly and priced digital
                products show a <strong>Request Price on WhatsApp</strong> button with pre-filled
                product details. Turn this ON whenever you are ready to accept online Razorpay
                payments.
              </p>
            </div>
            <label className="inline-flex items-center gap-2.5 cursor-pointer shrink-0 select-none">
              <input
                type="checkbox"
                checked={Boolean(form.paymentsEnabled)}
                onChange={(e) => setForm({ ...form, paymentsEnabled: e.target.checked })}
                className="w-4 h-4 accent-[#0B4A99]"
              />
              <span className="text-xs font-semibold text-[#0F172A]">
                {form.paymentsEnabled ? 'Online Payments Enabled' : 'Paused (WhatsApp Quote Mode)'}
              </span>
            </label>
          </div>
        </div>

        {/* GST, Invoice & Official Bank Details */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[#0F172A]">
            Official Tax Invoice, GST & Bank Details
          </h2>
          <p className="text-xs text-[#64748B]">
            Bank Account Number and IFSC Code remain blank until you enter them here. They populate
            directly onto generated Official Tax Invoice PDFs.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">Invoice Prefix</label>
              <input
                type="text"
                value={form.invoicePrefix}
                onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Default Digital GST %
              </label>
              <input
                type="number"
                value={form.defaultDigitalGstRate}
                onChange={(e) =>
                  setForm({ ...form, defaultDigitalGstRate: Number(e.target.value) })
                }
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Default Digital HSN/SAC
              </label>
              <input
                type="text"
                value={form.defaultDigitalHsnSac}
                onChange={(e) => setForm({ ...form, defaultDigitalHsnSac: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Default Physical HSN
              </label>
              <input
                type="text"
                value={form.defaultPhysicalHsnSac}
                onChange={(e) => setForm({ ...form, defaultPhysicalHsnSac: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Bank Account Name
              </label>
              <input
                type="text"
                value={form.bankAccountName}
                onChange={(e) => setForm({ ...form, bankAccountName: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Bank Account Number
              </label>
              <input
                type="text"
                value={form.bankAccountNumber}
                onChange={(e) => setForm({ ...form, bankAccountNumber: e.target.value })}
                placeholder="Enter official account number"
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">Bank Branch</label>
              <input
                type="text"
                value={form.bankBranch}
                onChange={(e) => setForm({ ...form, bankBranch: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">IFSC Code</label>
              <input
                type="text"
                value={form.bankIfscCode}
                onChange={(e) => setForm({ ...form, bankIfscCode: e.target.value })}
                placeholder="Enter official IFSC"
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm font-mono"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-lg bg-[#D6231F] hover:bg-[#B81D1A] text-white text-sm font-semibold inline-flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save All Business Settings'}
        </button>
      </form>

      {/* Server Integration Status (Read-Only Environment Check) */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-3">
        <h3 className="text-sm font-bold text-[#0F172A]">Server Integration Status</h3>
        <p className="text-xs text-[#64748B]">
          API secrets are configured securely in server environment variables (Settings → Secrets),
          never stored in browser code.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {[
            { name: 'Firebase Database & Auth', ok: integrations.firebaseConfigured },
            { name: 'Razorpay Live/Test Keys', ok: integrations.razorpayConfigured },
            { name: 'Razorpay Webhook Secret', ok: integrations.razorpayWebhookConfigured },
            { name: 'Resend Transactional Email', ok: integrations.resendConfigured },
            { name: 'WhatsApp Cloud API', ok: integrations.whatsappConfigured },
          ].map((item) => (
            <div
              key={item.name}
              className="p-3 rounded-lg border border-[#E2E8F0] flex items-center justify-between"
            >
              <span className="font-medium text-[#0F172A]">{item.name}</span>
              <span
                className={`inline-flex items-center gap-1 font-semibold ${
                  item.ok ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {item.ok ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Connected
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5" /> Env Missing
                  </>
                )}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Activity Audit Logs */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-6">
        <h3 className="text-sm font-bold text-[#0F172A] mb-3">
          Recent Administrator Activity ({overview.store.activityLogs.length})
        </h3>
        <div className="divide-y divide-[#E2E8F0] max-h-64 overflow-y-auto text-xs">
          {overview.store.activityLogs.slice(0, 20).map((log) => (
            <div key={log.id} className="py-2 flex justify-between gap-4">
              <div>
                <span className="font-semibold text-[#0F172A]">{log.action}</span> ·{' '}
                <span className="text-[#475569]">{log.detail}</span>
              </div>
              <span className="text-[#64748B] shrink-0">
                {new Date(log.createdAt).toLocaleString('en-IN')}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
