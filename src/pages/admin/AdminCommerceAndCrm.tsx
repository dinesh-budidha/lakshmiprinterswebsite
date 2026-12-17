import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Download,
  FileText,
  CheckCircle2,
  Send,
  Plus,
  Trash2,
  ArrowRightCircle,
  Search,
  Paperclip,
  Calendar,
  Mail,
} from 'lucide-react';
import { useAdmin } from './AdminLayout';
import { useApp } from '../../context/AppContext';
import { formatINR } from '../../lib/gst';
import type {
  CustomerProfile,
  EnquiryRecord,
  EnquiryStatus,
  OrderStatus,
} from '../../types/domain';

const ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'paid',
  'failed',
  'processing',
  'ready',
  'completed',
  'refunded',
  'cancelled',
];

const ENQUIRY_STATUSES: EnquiryStatus[] = [
  'New',
  'Under Review',
  'Awaiting Information',
  'Quotation Prepared',
  'Sent',
  'Accepted',
  'Rejected',
  'Converted to Order',
  'Closed',
];

export function AdminOrdersPage() {
  const { overview, adminFetch, reloadAdmin, openSignedDownload, exportCsv } = useAdmin();
  const { showToast } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const orders = overview?.store.orders || [];
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.billing.fullName.toLowerCase().includes(q) ||
        o.billing.email.toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter]);

  async function updateOrder(orderId: string, status: OrderStatus, trackingNotes?: string) {
    const res = await adminFetch(`/api/admin/orders/${orderId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, trackingNotes }),
    });
    if (res.ok) {
      await reloadAdmin();
      showToast(`Order status updated to ${status}`);
    }
  }

  async function generateInvoice(orderId: string) {
    const res = await adminFetch('/api/admin/invoices/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId }),
    });
    if (res.ok) {
      await reloadAdmin();
      showToast('Official GST Tax Invoice generated.');
    }
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order no, customer..."
              className="h-9 pl-9 pr-3 rounded-lg border border-[#CBD5E1] text-sm w-64"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm"
          >
            <option value="all">All Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={() => exportCsv('orders')}
          className="h-9 px-3.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC] inline-flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" />
          Export Orders CSV
        </button>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs uppercase tracking-wider text-[#64748B]">
              <tr>
                <th className="px-5 py-3 font-semibold">Order</th>
                <th className="px-5 py-3 font-semibold">Customer</th>
                <th className="px-5 py-3 font-semibold">Type & Items</th>
                <th className="px-5 py-3 font-semibold text-right">Total (INR)</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold text-right">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-[#64748B]">
                    No orders match your filter yet.
                  </td>
                </tr>
              ) : (
                filtered.map((o) => (
                  <tr key={o.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-5 py-3.5">
                      <div className="font-mono text-xs font-semibold text-[#0F172A]">
                        {o.orderNumber}
                      </div>
                      <div className="text-[11px] text-[#64748B]">
                        {new Date(o.createdAt).toLocaleDateString('en-IN')}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-[#0F172A]">{o.billing.fullName}</div>
                      <div className="text-xs text-[#64748B]">
                        {o.billing.email} · {o.billing.mobile}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#334155]">
                      <div className="capitalize font-medium">{o.orderType}</div>
                      <div className="text-[#64748B]">
                        {o.items.map((i) => `${i.name} (×${i.quantity})`).join(', ')}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-[#0F172A]">
                      {formatINR(o.totalPaise)}
                    </td>
                    <td className="px-5 py-3.5">
                      <select
                        value={o.status}
                        onChange={(e) => updateOrder(o.id, e.target.value as OrderStatus)}
                        className="h-8 px-2 rounded border border-[#CBD5E1] text-xs font-medium bg-white"
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {o.billing.email && (
                          <Link
                            to={`/admin/gmail?${new URLSearchParams({
                              to: o.billing.email,
                              subject: `Order ${o.orderNumber} Update — Lakshmi Printers`,
                              body: `Dear ${o.billing.fullName},\n\nRegarding your order ${o.orderNumber} (${formatINR(o.totalPaise)}, Status: ${o.status}):\n\nThank you for printing with Lakshmi Printers, Medchal.`,
                            }).toString()}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#CBD5E1] text-xs font-medium text-[#334155] hover:bg-[#F8FAFC]"
                            title="Compose customer email in Gmail"
                          >
                            <Mail className="w-3.5 h-3.5 text-[#0B4A99]" />
                            Email
                          </Link>
                        )}
                        {o.invoiceId ? (
                          <button
                            type="button"
                            onClick={() => openSignedDownload('invoice', o.invoiceId!)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#1A1A5E] text-white text-xs font-medium hover:bg-[#0B4A99]"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            {o.invoiceNumber || 'PDF'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => generateInvoice(o.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#CBD5E1] text-xs font-medium text-[#334155] hover:bg-[#F8FAFC]"
                          >
                            Generate Invoice
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminPaymentsPage() {
  const { overview } = useAdmin();
  const payments = overview?.store.payments || [];

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-[#E2E8F0]">
        <h2 className="text-base font-bold text-[#0F172A]">Payment Transactions ({payments.length})</h2>
        <p className="text-xs text-[#64748B]">
          Razorpay verification status, test/live mode audit, and failure records.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs uppercase tracking-wider text-[#64748B]">
            <tr>
              <th className="px-5 py-3 font-semibold">Date</th>
              <th className="px-5 py-3 font-semibold">Order</th>
              <th className="px-5 py-3 font-semibold">Customer</th>
              <th className="px-5 py-3 font-semibold">Gateway Ref</th>
              <th className="px-5 py-3 font-semibold">Mode · Method</th>
              <th className="px-5 py-3 font-semibold text-right">Amount</th>
              <th className="px-5 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {payments.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-sm text-[#64748B]">
                  No payment records recorded yet.
                </td>
              </tr>
            ) : (
              payments.map((p) => (
                <tr key={p.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-5 py-3 text-xs text-[#64748B]">
                    {new Date(p.createdAt).toLocaleString('en-IN')}
                  </td>
                  <td className="px-5 py-3 font-mono text-xs font-semibold text-[#0F172A]">
                    {p.orderNumber}
                  </td>
                  <td className="px-5 py-3 text-xs text-[#334155]">{p.customerName}</td>
                  <td className="px-5 py-3 font-mono text-[11px] text-[#475569]">
                    <div>{p.razorpayOrderId}</div>
                    {p.razorpayPaymentId && (
                      <div className="text-emerald-700">{p.razorpayPaymentId}</div>
                    )}
                    {p.failureReason && <div className="text-red-600">{p.failureReason}</div>}
                  </td>
                  <td className="px-5 py-3 text-xs text-[#334155]">
                    {p.mode.toUpperCase()} · {p.method}
                  </td>
                  <td className="px-5 py-3 text-right font-semibold tabular-nums">
                    {formatINR(p.amountPaise)}
                  </td>
                  <td className="px-5 py-3 text-xs font-semibold">
                    <span
                      className={
                        p.status === 'captured'
                          ? 'text-emerald-700'
                          : p.status === 'failed'
                            ? 'text-red-700'
                            : 'text-amber-700'
                      }
                    >
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminInvoicesPage() {
  const { overview, openSignedDownload, exportCsv } = useAdmin();
  const [search, setSearch] = useState('');
  const invoices = overview?.store.invoices || [];

  const filtered = invoices.filter((inv) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      inv.invoiceNumber.toLowerCase().includes(q) ||
      inv.buyerName.toLowerCase().includes(q) ||
      inv.orderNumber.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice no, buyer, order..."
            className="h-9 pl-9 pr-3 rounded-lg border border-[#CBD5E1] text-sm w-72"
          />
        </div>
        <button
          type="button"
          onClick={() => exportCsv('invoices')}
          className="h-9 px-3.5 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC] inline-flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" />
          Export Invoices CSV
        </button>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0]">
          <h2 className="text-base font-bold text-[#0F172A]">
            Official Lakshmi Printers Tax Invoices ({filtered.length})
          </h2>
          <p className="text-xs text-[#64748B]">
            Generated directly onto the official Lakshmi Printers GST Tax Invoice PDF template
            (GSTIN: 36BDZPL4407M1ZT).
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs uppercase tracking-wider text-[#64748B]">
              <tr>
                <th className="px-5 py-3 font-semibold">Invoice No & Date</th>
                <th className="px-5 py-3 font-semibold">Buyer</th>
                <th className="px-5 py-3 font-semibold text-right">Taxable</th>
                <th className="px-5 py-3 font-semibold text-right">GST (CGST+SGST / IGST)</th>
                <th className="px-5 py-3 font-semibold text-right">Grand Total</th>
                <th className="px-5 py-3 font-semibold">Email Delivery</th>
                <th className="px-5 py-3 font-semibold text-right">PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-[#64748B]">
                    No Tax Invoices issued yet.
                  </td>
                </tr>
              ) : (
                filtered.map((inv) => (
                  <tr key={inv.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-5 py-3.5">
                      <div className="font-mono text-xs font-bold text-[#0F172A]">
                        {inv.invoiceNumber}
                      </div>
                      <div className="text-[11px] text-[#64748B]">
                        {inv.invoiceDate} · {inv.orderNumber}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-[#0F172A]">{inv.buyerName}</div>
                      <div className="text-xs text-[#64748B]">
                        {inv.buyerState} ({inv.buyerStateCode})
                        {inv.buyerGstin ? ` · GSTIN ${inv.buyerGstin}` : ''}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums text-xs">
                      {formatINR(inv.taxablePaise)}
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums text-xs">
                      {inv.igstPaise > 0
                        ? `IGST ${formatINR(inv.igstPaise)}`
                        : `CGST ${formatINR(inv.cgstPaise)} + SGST ${formatINR(inv.sgstPaise)}`}
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold tabular-nums text-[#0F172A]">
                      {formatINR(inv.totalPaise)}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#475569]">
                      {inv.emailDeliveryStatus}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openSignedDownload('invoice', inv.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#D6231F] hover:bg-[#B81D1A] text-white text-xs font-semibold"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Official PDF
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminQuotationsPage() {
  const { overview, adminFetch, reloadAdmin, openSignedDownload } = useAdmin();
  const { showToast } = useApp();

  const enquiries = overview?.store.enquiries || [];
  const quotations = overview?.store.quotations || [];

  const [selectedEnq, setSelectedEnq] = useState<EnquiryRecord | null>(null);
  const [lineItems, setLineItems] = useState([
    { productId: 'custom-1', name: '', hsnSac: '4911', quantity: 100, unitPriceRupees: 10, gstRatePercent: 18 },
  ]);
  const [transportRupees, setTransportRupees] = useState(0);
  const [validUntil, setValidUntil] = useState(
    new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10)
  );
  const [quoteNotes, setQuoteNotes] = useState(
    '50% advance with artwork sign-off. Delivery within 3–5 business days from proof approval.'
  );
  const [submitting, setSubmitting] = useState(false);

  function openQuoteBuilder(enq: EnquiryRecord) {
    setSelectedEnq(enq);
    setLineItems([
      {
        productId: `custom-${enq.id}`,
        name: `${enq.productName}${enq.material ? ` (${enq.material})` : ''}`,
        hsnSac: overview?.store.settings.defaultPhysicalHsnSac || '4911',
        quantity: enq.quantity || 1,
        unitPriceRupees: 0,
        gstRatePercent: overview?.store.settings.defaultPhysicalGstRate ?? 18,
      },
    ]);
  }

  async function updateEnquiryStatus(id: string, status: EnquiryStatus) {
    const res = await adminFetch(`/api/admin/enquiries/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await reloadAdmin();
      showToast(`Enquiry marked as ${status}`);
    }
  }

  async function createQuotation(sendNow: boolean) {
    if (!selectedEnq) return;
    setSubmitting(true);
    try {
      const payload = {
        enquiryId: selectedEnq.id,
        items: lineItems.map((l) => ({
          productId: l.productId,
          name: l.name,
          hsnSac: l.hsnSac,
          quantity: Number(l.quantity) || 1,
          unitPricePaise: Math.round((Number(l.unitPriceRupees) || 0) * 100),
          gstRatePercent: Number(l.gstRatePercent) || 0,
        })),
        transportPaise: Math.round((Number(transportRupees) || 0) * 100),
        validUntil,
        notes: quoteNotes,
        sendNow,
      };
      const res = await adminFetch('/api/admin/quotations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Could not create quotation');
        return;
      }
      setSelectedEnq(null);
      await reloadAdmin();
      showToast(
        sendNow
          ? `Quotation ${json.quotation.quotationNumber} created and dispatched.`
          : `Draft Quotation ${json.quotation.quotationNumber} saved.`
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function convertQuoteToOrder(quoteId: string) {
    const res = await adminFetch(`/api/admin/quotations/${quoteId}/convert`, {
      method: 'POST',
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || 'Unable to convert quotation.');
      return;
    }
    await reloadAdmin();
    showToast(`Converted to Order ${json.order.orderNumber} + Invoice ${json.invoice.invoiceNumber}`);
  }

  return (
    <div className="space-y-6">
      {/* Quotation Builder Drawer/Card */}
      {selectedEnq && (
        <div className="bg-white border-2 border-[#0B4A99] rounded-xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-[#0F172A]">
                Prepare Quotation for {selectedEnq.referenceNumber} — {selectedEnq.customerName}
              </h3>
              <p className="text-xs text-[#64748B]">
                {selectedEnq.productName} · Qty {selectedEnq.quantity} · {selectedEnq.email} ·{' '}
                {selectedEnq.mobile}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedEnq(null)}
              className="text-xs font-semibold text-[#64748B] hover:text-[#0F172A]"
            >
              Close
            </button>
          </div>

          <div className="space-y-2.5">
            {lineItems.map((item, idx) => (
              <div key={idx} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-end">
                <div className="md:col-span-4">
                  <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                    Particulars / Description
                  </label>
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) =>
                      setLineItems((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x))
                      )
                    }
                    className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-medium text-[#64748B] mb-1">HSN</label>
                  <input
                    type="text"
                    value={item.hsnSac}
                    onChange={(e) =>
                      setLineItems((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, hsnSac: e.target.value } : x))
                      )
                    }
                    className="w-full h-9 px-2.5 rounded-lg border border-[#CBD5E1] text-xs font-mono"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-medium text-[#64748B] mb-1">Qty</label>
                  <input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(e) =>
                      setLineItems((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, quantity: Number(e.target.value) } : x
                        )
                      )
                    }
                    className="w-full h-9 px-2.5 rounded-lg border border-[#CBD5E1] text-xs tabular-nums"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                    Rate (₹/unit)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={item.unitPriceRupees}
                    onChange={(e) =>
                      setLineItems((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, unitPriceRupees: Number(e.target.value) } : x
                        )
                      )
                    }
                    className="w-full h-9 px-2.5 rounded-lg border border-[#CBD5E1] text-xs tabular-nums"
                  />
                </div>
                <div className="md:col-span-1">
                  <label className="block text-[11px] font-medium text-[#64748B] mb-1">GST%</label>
                  <input
                    type="number"
                    min={0}
                    max={28}
                    value={item.gstRatePercent}
                    onChange={(e) =>
                      setLineItems((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, gstRatePercent: Number(e.target.value) } : x
                        )
                      )
                    }
                    className="w-full h-9 px-2 rounded-lg border border-[#CBD5E1] text-xs tabular-nums"
                  />
                </div>
                <div className="md:col-span-1 flex justify-end">
                  {lineItems.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setLineItems((prev) => prev.filter((_, i) => i !== idx))}
                      className="h-9 px-2.5 rounded-lg border border-red-200 text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setLineItems((prev) => [
                  ...prev,
                  {
                    productId: `custom-${Date.now()}`,
                    name: '',
                    hsnSac: '4911',
                    quantity: 1,
                    unitPriceRupees: 0,
                    gstRatePercent: 18,
                  },
                ])
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B4A99]"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Line Item
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                Transport Charges (₹)
              </label>
              <input
                type="number"
                min={0}
                value={transportRupees}
                onChange={(e) => setTransportRupees(Number(e.target.value))}
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">Valid Until</label>
              <input
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">Terms / Notes</label>
              <input
                type="text"
                value={quoteNotes}
                onChange={(e) => setQuoteNotes(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => createQuotation(false)}
              className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC]"
            >
              Save Quotation Draft
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => createQuotation(true)}
              className="px-4 py-2 rounded-lg bg-[#D6231F] hover:bg-[#B81D1A] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              Create PDF & Send via Email / WhatsApp
            </button>
          </div>
        </div>
      )}

      {/* Enquiries Queue */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0]">
          <h2 className="text-base font-bold text-[#0F172A]">
            Printing Enquiries & Quote Requests ({enquiries.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs uppercase tracking-wider text-[#64748B]">
              <tr>
                <th className="px-5 py-3 font-semibold">Ref & Date</th>
                <th className="px-5 py-3 font-semibold">Client</th>
                <th className="px-5 py-3 font-semibold">Specifications & Artwork</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {enquiries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-sm text-[#64748B]">
                    No printing quote requests yet.
                  </td>
                </tr>
              ) : (
                enquiries.map((enq) => (
                  <tr key={enq.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-5 py-3.5">
                      <div className="font-mono text-xs font-bold text-[#0F172A]">
                        {enq.referenceNumber}
                      </div>
                      <div className="text-[11px] text-[#64748B]">
                        {new Date(enq.createdAt).toLocaleDateString('en-IN')}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-[#0F172A]">{enq.customerName}</div>
                      <div className="text-xs text-[#64748B]">
                        {enq.companyName ? `${enq.companyName} · ` : ''}
                        {enq.mobile} · {enq.email}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#334155] space-y-1">
                      <div className="font-semibold">
                        {enq.productName} · Qty {enq.quantity}
                      </div>
                      <div className="text-[#64748B]">
                        {[enq.dimensions, enq.material, enq.printingType, enq.finishingRequirements]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                      {enq.artworkFiles.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {enq.artworkFiles.map((f) => (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => openSignedDownload('artwork', f.id)}
                              className="inline-flex items-center gap-1 text-[11px] text-[#0B4A99] hover:underline"
                            >
                              <Paperclip className="w-3 h-3" />
                              {f.originalName}
                            </button>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <select
                        value={enq.status}
                        onChange={(e) => updateEnquiryStatus(enq.id, e.target.value as EnquiryStatus)}
                        className="h-8 px-2 rounded border border-[#CBD5E1] text-xs bg-white"
                      >
                        {ENQUIRY_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {enq.email && (
                          <Link
                            to={`/admin/gmail?${new URLSearchParams({
                              to: enq.email,
                              subject: `Enquiry ${enq.referenceNumber} — ${enq.productName} | Lakshmi Printers`,
                              body: `Dear ${enq.customerName},\n\nThank you for your printing enquiry (${enq.referenceNumber}) for ${enq.quantity} × ${enq.productName}.\n\nWarm regards,\nLakshmi Printers, Medchal`,
                            }).toString()}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#CBD5E1] text-xs font-medium text-[#334155] hover:bg-[#F8FAFC]"
                            title="Reply via Gmail"
                          >
                            <Mail className="w-3.5 h-3.5 text-[#0B4A99]" />
                            Email
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => openQuoteBuilder(enq)}
                          className="px-3 py-1.5 rounded-md bg-[#1A1A5E] hover:bg-[#0B4A99] text-white text-xs font-semibold"
                        >
                          Build Quotation
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Prepared & Sent Quotations */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0]">
          <h2 className="text-base font-bold text-[#0F172A]">
            Quotations Issued ({quotations.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs uppercase tracking-wider text-[#64748B]">
              <tr>
                <th className="px-5 py-3 font-semibold">Quote No</th>
                <th className="px-5 py-3 font-semibold">Client</th>
                <th className="px-5 py-3 font-semibold text-right">Total (Incl. GST)</th>
                <th className="px-5 py-3 font-semibold">Valid Until</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {quotations.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-sm text-[#64748B]">
                    No quotations created yet.
                  </td>
                </tr>
              ) : (
                quotations.map((q) => (
                  <tr key={q.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#0F172A]">
                      {q.quotationNumber}
                      <div className="font-normal text-[#64748B]">{q.enquiryRef}</div>
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      <div className="font-semibold text-[#0F172A]">{q.customerName}</div>
                      <div className="text-[#64748B]">{q.customerEmail}</div>
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold tabular-nums">
                      {formatINR(q.totalPaise)}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#475569]">{q.validUntil}</td>
                    <td className="px-5 py-3.5 text-xs font-semibold text-[#1A1A5E]">{q.status}</td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        {q.customerEmail && (
                          <Link
                            to={`/admin/gmail?${new URLSearchParams({
                              to: q.customerEmail,
                              subject: `Quotation ${q.quotationNumber} (${formatINR(q.totalPaise)}) — Lakshmi Printers`,
                              body: `Dear ${q.customerName},\n\nPlease review Quotation ${q.quotationNumber} (Total Incl. GST: ${formatINR(q.totalPaise)}, Valid Until: ${q.validUntil}).\n\nReply to confirm artwork approval and advance payment.\n\nWarm regards,\nLakshmi Printers, Medchal`,
                            }).toString()}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#CBD5E1] text-xs font-medium text-[#334155] hover:bg-[#F8FAFC]"
                            title="Follow up via Gmail"
                          >
                            <Mail className="w-3.5 h-3.5 text-[#0B4A99]" />
                            Gmail
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => openSignedDownload('quotation', q.id)}
                          className="px-2.5 py-1.5 rounded-md border border-[#CBD5E1] text-xs font-medium text-[#334155] hover:bg-[#F8FAFC]"
                        >
                          PDF
                        </button>
                        {!q.convertedOrderId && (
                          <button
                            type="button"
                            onClick={() => convertQuoteToOrder(q.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                          >
                            <ArrowRightCircle className="w-3.5 h-3.5" />
                            Convert to Order
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminAppointmentsPage() {
  const { overview, adminFetch, reloadAdmin } = useAdmin();
  const { showToast } = useApp();
  const appointments = overview?.store.appointments || [];

  async function updateAppointment(
    id: string,
    status: 'Confirmed' | 'Completed' | 'Cancelled' | 'Rejected'
  ) {
    const res = await adminFetch(`/api/admin/appointments/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || 'Could not update appointment.');
      return;
    }
    await reloadAdmin();
    showToast(`Appointment updated to ${status}`);
  }

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-[#E2E8F0]">
        <h2 className="text-base font-bold text-[#0F172A]">
          Scheduled Appointments ({appointments.length})
        </h2>
        <p className="text-xs text-[#64748B]">
          Confirming a slot automatically blocks overlapping bookings for the same date & time.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs uppercase tracking-wider text-[#64748B]">
            <tr>
              <th className="px-5 py-3 font-semibold">Ref & Slot</th>
              <th className="px-5 py-3 font-semibold">Client</th>
              <th className="px-5 py-3 font-semibold">Consultation Type</th>
              <th className="px-5 py-3 font-semibold">Status</th>
              <th className="px-5 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {appointments.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-sm text-[#64748B]">
                  No appointment bookings yet.
                </td>
              </tr>
            ) : (
              appointments.map((apt) => (
                <tr key={apt.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-5 py-3.5">
                    <div className="font-mono text-xs font-bold text-[#0F172A]">{apt.bookingRef}</div>
                    <div className="text-xs text-[#0B4A99] flex items-center gap-1 mt-0.5">
                      <Calendar className="w-3 h-3" />
                      {apt.date} · {apt.timeSlot}
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-xs">
                    <div className="font-semibold text-[#0F172A]">{apt.customerName}</div>
                    <div className="text-[#64748B]">
                      {apt.mobile} · {apt.email}
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#334155]">
                    <div className="font-medium">{apt.appointmentType}</div>
                    {apt.requirements && <div className="text-[#64748B]">{apt.requirements}</div>}
                  </td>
                  <td className="px-5 py-3.5 text-xs font-semibold text-[#1A1A5E]">{apt.status}</td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex gap-1.5">
                      {apt.status !== 'Confirmed' && apt.status !== 'Completed' && (
                        <button
                          type="button"
                          onClick={() => updateAppointment(apt.id, 'Confirmed')}
                          className="px-2.5 py-1.5 rounded-md bg-emerald-700 text-white text-xs font-semibold"
                        >
                          Confirm
                        </button>
                      )}
                      {apt.status === 'Confirmed' && (
                        <button
                          type="button"
                          onClick={() => updateAppointment(apt.id, 'Completed')}
                          className="px-2.5 py-1.5 rounded-md bg-[#1A1A5E] text-white text-xs font-semibold"
                        >
                          Complete
                        </button>
                      )}
                      {apt.status !== 'Cancelled' && (
                        <button
                          type="button"
                          onClick={() => updateAppointment(apt.id, 'Cancelled')}
                          className="px-2.5 py-1.5 rounded-md border border-red-200 text-red-600 text-xs font-medium"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminCustomersCrmPage({ defaultTab = 'customers' }: { defaultTab?: 'customers' | 'abandoned' }) {
  const { overview, adminFetch, reloadAdmin, exportCsv } = useAdmin();
  const { showToast } = useApp();
  const [tab, setTab] = useState<'customers' | 'abandoned'>(defaultTab);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerProfile | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [tagsInput, setTagsInput] = useState('');

  const customers = overview?.store.customers || [];
  const abandoned = overview?.store.abandonedCheckouts || [];

  async function saveCustomerNotes() {
    if (!selectedCustomer) return;
    const res = await adminFetch(`/api/admin/collection/customers/${selectedCustomer.uid}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        notes: noteInput,
        tags: tagsInput
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      }),
    });
    if (res.ok) {
      await reloadAdmin();
      showToast('Updated customer CRM profile.');
    }
  }

  async function sendAbandonedReminder(id: string) {
    const res = await adminFetch(`/api/admin/abandoned/${id}/remind`, { method: 'POST' });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || 'Cannot send reminder.');
      return;
    }
    await reloadAdmin();
    showToast(`Reminder processed (Email status: ${json.deliveryStatus}).`);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-[#CBD5E1] bg-white overflow-hidden">
          <button
            type="button"
            onClick={() => setTab('customers')}
            className={`px-4 py-2 text-xs font-semibold ${
              tab === 'customers' ? 'bg-[#1A1A5E] text-white' : 'text-[#334155]'
            }`}
          >
            Customer Directory ({customers.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('abandoned')}
            className={`px-4 py-2 text-xs font-semibold ${
              tab === 'abandoned' ? 'bg-[#1A1A5E] text-white' : 'text-[#334155]'
            }`}
          >
            Abandoned Checkout Recovery ({abandoned.length})
          </button>
        </div>
        <button
          type="button"
          onClick={() => exportCsv('customers')}
          className="h-9 px-3.5 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC] inline-flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" />
          Export Customers CSV
        </button>
      </div>

      {tab === 'customers' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs uppercase tracking-wider text-[#64748B]">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Customer</th>
                    <th className="px-5 py-3 font-semibold">Contact</th>
                    <th className="px-5 py-3 font-semibold">Location & GSTIN</th>
                    <th className="px-5 py-3 font-semibold">Opt-In</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {customers.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-10 text-center text-sm text-[#64748B]">
                        No customers recorded yet.
                      </td>
                    </tr>
                  ) : (
                    customers.map((c) => (
                      <tr
                        key={c.uid}
                        onClick={() => {
                          setSelectedCustomer(c);
                          setNoteInput(c.notes || '');
                          setTagsInput((c.tags || []).join(', '));
                        }}
                        className={`cursor-pointer hover:bg-[#F8FAFC] ${
                          selectedCustomer?.uid === c.uid ? 'bg-[#EFF6FF]/60' : ''
                        }`}
                      >
                        <td className="px-5 py-3">
                          <div className="font-semibold text-[#0F172A]">{c.fullName}</div>
                          {c.company && <div className="text-xs text-[#64748B]">{c.company}</div>}
                        </td>
                        <td className="px-5 py-3 text-xs text-[#334155]">
                          <div>{c.email}</div>
                          <div className="text-[#64748B]">{c.mobile}</div>
                        </td>
                        <td className="px-5 py-3 text-xs text-[#334155]">
                          <div>{[c.city, c.state].filter(Boolean).join(', ') || '—'}</div>
                          {c.gstin && <div className="font-mono text-[#64748B]">{c.gstin}</div>}
                        </td>
                        <td className="px-5 py-3 text-xs text-[#475569]">
                          {c.emailOptIn ? 'Email' : 'No Email'} ·{' '}
                          {c.whatsappOptIn ? 'WhatsApp' : 'No WA'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-4 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-[#0F172A]">Customer CRM Inspector</h3>
            {selectedCustomer ? (
              <div className="space-y-3">
                <div className="text-xs space-y-1 pb-3 border-b border-[#E2E8F0]">
                  <div className="font-bold text-sm text-[#0F172A]">{selectedCustomer.fullName}</div>
                  <div className="text-[#475569]">{selectedCustomer.email}</div>
                  <div className="text-[#475569]">{selectedCustomer.mobile}</div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    CRM Tags (comma separated)
                  </label>
                  <input
                    type="text"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="Corporate, Bulk Repeat, Medchal"
                    className="w-full h-9 px-3 rounded-lg border border-[#CBD5E1] text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Internal Account Notes
                  </label>
                  <textarea
                    rows={4}
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-[#CBD5E1] text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={saveCustomerNotes}
                  className="w-full h-9 rounded-lg bg-[#1A1A5E] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Save CRM Notes
                </button>
              </div>
            ) : (
              <p className="text-xs text-[#64748B]">
                Select any customer row to inspect contact records, update tags, and add internal
                follow-up notes.
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E2E8F0]">
            <h2 className="text-base font-bold text-[#0F172A]">
              Consent-Verified Abandoned Checkouts
            </h2>
            <p className="text-xs text-[#64748B]">
              Only identified customers who explicitly opted into reminders appear here. Reminders
              cancel automatically upon order payment.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs uppercase tracking-wider text-[#64748B]">
                <tr>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Cart Value</th>
                  <th className="px-5 py-3 font-semibold">Consent & Reminders</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {abandoned.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-sm text-[#64748B]">
                      No abandoned checkouts tracked yet.
                    </td>
                  </tr>
                ) : (
                  abandoned.map((ab) => (
                    <tr key={ab.id}>
                      <td className="px-5 py-3 text-xs">
                        <div className="font-semibold text-[#0F172A]">{ab.customerName}</div>
                        <div className="text-[#64748B]">{ab.email}</div>
                      </td>
                      <td className="px-5 py-3 font-semibold tabular-nums text-xs">
                        {formatINR(ab.totalPaise)}
                      </td>
                      <td className="px-5 py-3 text-xs text-[#475569]">
                        {ab.consentGiven ? 'Opt-In Confirmed' : 'No Consent'} · {ab.remindersSent}{' '}
                        sent
                      </td>
                      <td className="px-5 py-3 text-xs font-semibold capitalize">{ab.status}</td>
                      <td className="px-5 py-3 text-right">
                        {ab.status === 'abandoned' && ab.consentGiven && (
                          <button
                            type="button"
                            onClick={() => sendAbandonedReminder(ab.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0B4A99] text-white text-xs font-semibold"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            Send Reminder
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
