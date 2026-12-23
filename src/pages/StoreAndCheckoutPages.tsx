import React, { useState, useMemo } from 'react';
import { Link, useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  ShieldCheck,
  FileDown,
  Lock,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  MessageCircle,
  Download,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { auth } from '../lib/firebase';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { PrintSpecimenVisual } from '../components/PrintSpecimenVisual';
import { DeliveryAddressAutocomplete } from '../components/maps/DeliveryAddressAutocomplete';
import { calculateInvoiceTotals, formatINR, INDIAN_STATES } from '../lib/gst';
import {
  buildCartWhatsAppUrl,
  buildDigitalProductWhatsAppUrl,
  getEffectiveDigitalPricePaise,
  isFreeDigitalProduct,
} from '../lib/whatsapp';
import type { InvoiceRecord, OrderRecord } from '../types/domain';

export function StorePage() {
  const { data, addToCart, startBuyNow } = useApp();
  const navigate = useNavigate();
  const [selectedCat, setSelectedCat] = useState('All');
  const [search, setSearch] = useState('');

  const categories = ['All', ...Array.from(new Set(data.digitalProducts.map((p) => p.category)))];
  const filtered = data.digitalProducts.filter((p) => {
    const matchCat = selectedCat === 'All' || p.category === selectedCat;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) || p.formats.join(' ').toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead
        title="Digital Design Templates Marketplace | Lakshmi Printers"
        description="Purchase and instantly download editable CMYK business card, wedding invitation, brochure, calendar, and stationery templates with GST tax invoices."
      />
      <Breadcrumbs items={[{ label: 'Digital Store' }]} />

      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-slate-200">
        <div className="max-w-2xl">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950 font-display">
            Digital Products Marketplace
          </h1>
          <p className="mt-3 text-slate-600">
            {data.settings.paymentsEnabled
              ? 'Print-ready editable templates in CDR, AI, PSD, PDF, PNG, ZIP, and other formats. Every verified purchase generates an official Lakshmi Printers GST Tax Invoice and unlocks secure downloads in your account.'
              : 'Download ₹0 templates instantly for free. For priced digital files, click Request Price on WhatsApp and we will send pricing & delivery details directly.'}
          </p>
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search templates, CDR, PDF..."
          aria-label="Search digital products"
          className="w-full lg:w-72 px-3.5 py-2.5 text-sm border border-slate-300 rounded-md"
        />
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCat(cat)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md ${
              selectedCat === cat ? 'bg-[#0B4A99] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
        {filtered.map((dp) => {
          const isFree = isFreeDigitalProduct(dp);
          const paymentsEnabled = Boolean(data.settings.paymentsEnabled);
          const hasDiscount =
            !isFree &&
            dp.discountPricePaise &&
            dp.discountPricePaise > 0 &&
            dp.discountPricePaise < dp.pricePaise;
          const activePrice = getEffectiveDigitalPricePaise(dp);
          const whatsappUrl = buildDigitalProductWhatsAppUrl({
            settings: data.settings,
            product: dp,
          });
          return (
            <article key={dp.id} className="border border-slate-200 rounded-lg overflow-hidden bg-white flex flex-col">
              <PrintSpecimenVisual
                imageUrl={dp.previewImage}
                title={dp.name}
                category={dp.category}
                subtitle={dp.formats.join(' / ')}
                variant="digital"
              />
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-slate-500">
                    {dp.category} · {dp.formats.join(', ')}
                  </div>
                  <h2 className="mt-1.5 text-lg font-bold text-slate-950 font-display">
                    <Link to={`/store/${dp.slug}`} className="hover:text-[#0B4A99]">
                      {dp.name}
                    </Link>
                  </h2>
                  <p className="mt-2 text-sm text-slate-600 line-clamp-2">{dp.description}</p>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-100">
                  <div className="flex items-baseline flex-wrap gap-2">
                    <span className={`text-xl font-bold font-mono tabular-nums ${isFree ? 'text-emerald-700' : 'text-slate-950'}`}>
                      {isFree ? 'FREE (₹0)' : formatINR(activePrice)}
                    </span>
                    {hasDiscount && (
                      <span className="text-xs text-slate-400 line-through font-mono tabular-nums">
                        {formatINR(dp.pricePaise)}
                      </span>
                    )}
                    {isFree ? (
                      <span className="text-xs text-emerald-700 font-medium">Instant Download</span>
                    ) : paymentsEnabled ? (
                      <span className="text-xs text-slate-500">+ {dp.gstRatePercent}% GST</span>
                    ) : (
                      <span className="text-xs text-slate-500">Quote on WhatsApp</span>
                    )}
                  </div>
                  {isFree ? (
                    <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                      <a
                        href={`/api/store/${dp.id}/free-download`}
                        download
                        className="px-3 py-2.5 text-xs font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 inline-flex items-center justify-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Free Download</span>
                      </a>
                      <Link
                        to={`/store/${dp.slug}`}
                        className="px-3 py-2.5 text-xs font-semibold text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 inline-flex items-center justify-center"
                      >
                        View Details
                      </Link>
                    </div>
                  ) : !paymentsEnabled ? (
                    <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-2.5 text-xs font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 inline-flex items-center justify-center gap-1.5"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp Quote</span>
                      </a>
                      <Link
                        to={`/store/${dp.slug}`}
                        className="px-3 py-2.5 text-xs font-semibold text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 inline-flex items-center justify-center"
                      >
                        View Details
                      </Link>
                    </div>
                  ) : (
                    <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => addToCart(dp)}
                        className="px-3 py-2.5 text-xs font-semibold text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50 inline-flex items-center justify-center gap-1.5"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span>Add to Cart</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          startBuyNow(dp);
                          navigate('/checkout?mode=buy-now');
                        }}
                        className="px-3 py-2.5 text-xs font-semibold text-white bg-[#D6231F] rounded-md hover:bg-[#B11B18]"
                      >
                        Buy Now
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export function DigitalProductDetailPage() {
  const { slug } = useParams();
  const { data, addToCart, startBuyNow } = useApp();
  const navigate = useNavigate();
  const dp = data.digitalProducts.find((p) => p.slug === slug);

  if (!dp) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <h1 className="text-2xl font-bold font-display">Digital product not found</h1>
        <Link to="/store" className="mt-4 inline-block text-sm text-[#0B4A99] underline">
          Back to Digital Store
        </Link>
      </div>
    );
  }

  const isFree = isFreeDigitalProduct(dp);
  const paymentsEnabled = Boolean(data.settings.paymentsEnabled);
  const hasDiscount =
    !isFree &&
    dp.discountPricePaise &&
    dp.discountPricePaise > 0 &&
    dp.discountPricePaise < dp.pricePaise;
  const activePrice = getEffectiveDigitalPricePaise(dp);
  const pageUrl = typeof window !== 'undefined' ? window.location.href : undefined;
  const whatsappUrl = buildDigitalProductWhatsAppUrl({
    settings: data.settings,
    product: dp,
    pageUrl,
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead
        title={dp.seoTitle || dp.name}
        description={dp.metaDescription || dp.description}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: dp.name,
          description: dp.description,
          offers: {
            '@type': 'Offer',
            price: (activePrice / 100).toFixed(2),
            priceCurrency: 'INR',
            availability: 'https://schema.org/InStock',
          },
        }}
      />
      <Breadcrumbs items={[{ label: 'Digital Store', to: '/store' }, { label: dp.name }]} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-6">
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <PrintSpecimenVisual
              imageUrl={dp.previewImage}
              title={dp.name}
              category={dp.category}
              subtitle={`Includes: ${dp.formats.join(', ')}`}
              variant="digital"
            />
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="text-xs font-semibold text-[#0B4A99]">{dp.category}</div>
          <h1 className="mt-2 text-3xl font-extrabold text-slate-950 font-display">{dp.name}</h1>
          <div className="mt-4 flex items-baseline flex-wrap gap-3">
            <span className={`text-3xl font-extrabold font-mono tabular-nums ${isFree ? 'text-emerald-700' : 'text-slate-950'}`}>
              {isFree ? 'FREE (₹0)' : formatINR(activePrice)}
            </span>
            {hasDiscount && (
              <span className="text-sm text-slate-400 line-through font-mono tabular-nums">
                {formatINR(dp.pricePaise)}
              </span>
            )}
            {isFree ? (
              <span className="text-xs font-semibold text-emerald-700">No payment required</span>
            ) : paymentsEnabled ? (
              <span className="text-xs text-slate-500">+ {dp.gstRatePercent}% GST (Tax Invoice Included)</span>
            ) : (
              <span className="text-xs text-slate-600">DM / Request a Quote on WhatsApp for final pricing</span>
            )}
          </div>

          <p className="mt-4 text-slate-600 leading-relaxed">{dp.description}</p>

          <dl className="mt-6 border-t border-slate-200 divide-y divide-slate-200 text-sm">
            <div className="py-3 flex justify-between">
              <dt className="text-slate-500">Included Formats</dt>
              <dd className="font-mono font-semibold text-slate-900">{dp.formats.join(' · ')}</dd>
            </div>
            <div className="py-3 flex justify-between">
              <dt className="text-slate-500">Download Access</dt>
              <dd className="font-mono text-slate-900 tabular-nums">
                {isFree ? 'Direct free download' : `${dp.downloadLimit} secure downloads`}
              </dd>
            </div>
            <div className="py-3 flex justify-between">
              <dt className="text-slate-500">HSN / SAC</dt>
              <dd className="font-mono text-slate-900">{dp.hsnSac || 'Configured in Invoice'}</dd>
            </div>
            <div className="py-3 flex justify-between">
              <dt className="text-slate-500">Delivery</dt>
              <dd className="text-slate-900 text-right">
                {isFree
                  ? 'Immediate download — click below'
                  : paymentsEnabled
                    ? 'Instant signed links after payment verification'
                    : 'Delivered directly after confirming price on WhatsApp'}
              </dd>
            </div>
          </dl>

          {isFree ? (
            <div className="mt-7 flex flex-col sm:flex-row gap-3">
              <a
                href={`/api/store/${dp.id}/free-download`}
                download
                className="flex-1 py-3.5 px-5 text-sm font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 inline-flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>Download Free File</span>
              </a>
              <Link
                to="/store"
                className="py-3.5 px-5 text-sm font-semibold text-slate-900 border border-slate-300 rounded-md hover:bg-slate-50 inline-flex items-center justify-center"
              >
                Browse More Templates
              </Link>
            </div>
          ) : !paymentsEnabled ? (
            <div className="mt-7 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-3.5 px-5 text-sm font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 inline-flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Request Price on WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => addToCart(dp)}
                  className="py-3.5 px-5 text-sm font-semibold text-slate-900 border border-slate-300 rounded-md hover:bg-slate-50 inline-flex items-center justify-center gap-2"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>Add to Quote Cart</span>
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Opens WhatsApp with the product name, category, formats, and reference price pre-filled. Just tap Send and our team will reply with the final price.
              </p>
            </div>
          ) : (
            <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => addToCart(dp)}
                className="py-3.5 px-5 text-sm font-semibold text-slate-900 border border-slate-300 rounded-md hover:bg-slate-50 inline-flex items-center justify-center gap-2"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Add to Cart</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  startBuyNow(dp);
                  navigate('/checkout?mode=buy-now');
                }}
                className="py-3.5 px-5 text-sm font-semibold text-white bg-[#D6231F] rounded-md hover:bg-[#B11B18]"
              >
                Buy Now
              </button>
            </div>
          )}

          <div className="mt-5 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-[#0B4A99]" />
            <span>
              {isFree
                ? 'Official Lakshmi Printers print-ready digital resource'
                : paymentsEnabled
                  ? 'Razorpay secured checkout · Official Lakshmi Printers GST Tax Invoice PDF'
                  : 'Direct pricing & support from Lakshmi Printers, Medchal via WhatsApp'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CartPage() {
  const { data, cart, updateCartQuantity, removeFromCart, clearBuyNow } = useApp();
  const navigate = useNavigate();
  const paymentsEnabled = Boolean(data.settings.paymentsEnabled);
  const cartWhatsAppUrl = useMemo(
    () =>
      buildCartWhatsAppUrl({
        settings: data.settings,
        items: cart,
      }),
    [cart, data.settings]
  );

  const summary = useMemo(
    () =>
      calculateInvoiceTotals({
        sellerStateCode: '36',
        buyerStateCode: '36',
        items: cart.map((i) => ({
          productId: i.productId,
          name: i.name,
          hsnSac: i.hsnSac,
          quantity: i.quantity,
          unitPricePaise: i.unitPricePaise,
          gstRatePercent: i.gstRatePercent,
        })),
      }),
    [cart]
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead title="Shopping Cart | Lakshmi Printers Digital Store" description="Review digital templates in your cart before checkout." />
      <Breadcrumbs items={[{ label: 'Digital Store', to: '/store' }, { label: 'Cart' }]} />
      <h1 className="text-3xl font-extrabold text-slate-950 font-display">Shopping Cart</h1>

      {cart.length === 0 ? (
        <div className="mt-8 border border-slate-200 rounded-lg p-10 bg-[#F8F9FB] text-center">
          <p className="text-slate-600">Your digital template cart is currently empty.</p>
          <Link to="/store" className="mt-4 inline-block px-5 py-2.5 text-sm font-semibold text-white bg-[#D6231F] rounded-md">
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 divide-y divide-slate-200 border border-slate-200 rounded-lg bg-white">
            {cart.map((item) => (
              <div key={item.productId} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500">{item.category} · {item.formats.join(', ')}</div>
                  <Link to={`/store/${item.slug}`} className="mt-0.5 font-bold text-slate-950 font-display hover:text-[#0B4A99]">
                    {item.name}
                  </Link>
                  <div className="mt-1 text-sm font-mono font-semibold text-slate-800 tabular-nums">
                    {formatINR(item.unitPricePaise)} + {item.gstRatePercent}% GST
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="inline-flex items-center border border-slate-300 rounded-md">
                    <button
                      type="button"
                      aria-label={`Decrease quantity for ${item.name}`}
                      onClick={() => updateCartQuantity(item.productId, item.quantity - 1)}
                      className="p-2 text-slate-700 hover:bg-slate-100"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 text-sm font-mono tabular-nums">{item.quantity}</span>
                    <button
                      type="button"
                      aria-label={`Increase quantity for ${item.name}`}
                      onClick={() => updateCartQuantity(item.productId, item.quantity + 1)}
                      className="p-2 text-slate-700 hover:bg-slate-100"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${item.name}`}
                    onClick={() => removeFromCart(item.productId)}
                    className="p-2 text-slate-400 hover:text-[#D6231F]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4 border border-slate-200 rounded-lg p-6 bg-[#F8F9FB] h-fit">
            <h2 className="text-base font-bold text-slate-950 font-display">Order Summary</h2>
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-600">Taxable Subtotal</dt>
                <dd className="font-mono tabular-nums">{formatINR(summary.taxablePaise)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Estimated GST</dt>
                <dd className="font-mono tabular-nums">{formatINR(summary.taxPaise)}</dd>
              </div>
              <div className="flex justify-between pt-3 border-t border-slate-200 text-base font-bold text-slate-950">
                <dt>Estimated Total</dt>
                <dd className="font-mono tabular-nums">{formatINR(summary.totalPaise)}</dd>
              </div>
            </dl>
            <p className="mt-2 text-xs text-slate-500">
              {paymentsEnabled
                ? 'Final CGST/SGST or IGST totals are recalculated securely on the server from your billing state.'
                : 'Online payments are paused right now. Send this list directly to Lakshmi Printers on WhatsApp to confirm pricing.'}
            </p>
            {paymentsEnabled ? (
              <button
                type="button"
                onClick={() => {
                  clearBuyNow();
                  navigate('/checkout');
                }}
                className="mt-5 w-full py-3 text-sm font-semibold text-white bg-[#D6231F] rounded-md hover:bg-[#B11B18]"
              >
                Proceed to Checkout
              </button>
            ) : (
              <a
                href={cartWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 w-full py-3 text-sm font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 inline-flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Send Quote Request on WhatsApp</span>
              </a>
            )}
            <Link to="/store" className="mt-3 block text-center text-xs font-semibold text-[#0B4A99] hover:underline">
              Continue Shopping
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export function CheckoutPage() {
  const { data, cart, buyNowItem, clearCart, clearBuyNow, user, showToast } = useApp();
  const [searchParams] = useSearchParams();
  const isBuyNow = searchParams.get('mode') === 'buy-now' && Boolean(buyNowItem);
  const checkoutItems = isBuyNow && buyNowItem ? [buyNowItem] : cart;

  const [billing, setBilling] = useState({
    fullName: user?.displayName || '',
    email: user?.email || '',
    mobile: '',
    address: '',
    city: 'Medchal',
    state: 'Telangana',
    stateCode: '36',
    pinCode: '501401',
    country: 'India',
    buyerGstin: '',
    orderNotes: '',
  });
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [pendingOrder, setPendingOrder] = useState<OrderRecord | null>(null);
  const [checkoutSessionToken, setCheckoutSessionToken] = useState<string>('');
  const [razorpayMeta, setRazorpayMeta] = useState<{ configured: boolean; keyId: string; orderId: string; mode: string } | null>(null);
  const [completed, setCompleted] = useState<{ order: OrderRecord; invoice: InvoiceRecord } | null>(null);
  const [paymentError, setPaymentError] = useState('');
  const [busy, setBusy] = useState(false);

  const buildCheckoutHeaders = async (tokenOverride?: string): Promise<Record<string, string>> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const idToken = await auth.currentUser?.getIdToken().catch(() => undefined);
    if (idToken) headers.Authorization = `Bearer ${idToken}`;
    const tok = tokenOverride || checkoutSessionToken;
    if (tok) headers['x-checkout-token'] = tok;
    return headers;
  };

  // Preview calculation (authoritative total is always computed on backend)
  const previewCalc = useMemo(
    () =>
      calculateInvoiceTotals({
        sellerStateCode: data.settings.stateCode || '36',
        buyerStateCode: billing.stateCode,
        items: checkoutItems.map((i) => ({
          productId: i.productId,
          name: i.name,
          hsnSac: i.hsnSac,
          quantity: i.quantity,
          unitPricePaise: i.unitPricePaise,
          gstRatePercent: i.gstRatePercent,
        })),
      }),
    [checkoutItems, billing.stateCode, data.settings.stateCode]
  );

  const handleStateChange = (stateName: string) => {
    const match = INDIAN_STATES.find((s) => s.name === stateName);
    setBilling((b) => ({ ...b, state: stateName, stateCode: match?.code || '36' }));
  };

  // Track abandoned checkout ONLY if customer is signed in AND explicitly gave consent
  const handleSaveAbandonIntent = async () => {
    if (!user?.uid || !auth.currentUser || !marketingConsent || checkoutItems.length === 0) return;
    const headers = await buildCheckoutHeaders();
    await fetch('/api/checkout/abandon', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        customerId: user.uid,
        customerName: billing.fullName,
        email: billing.email || user.email,
        mobile: billing.mobile,
        items: checkoutItems,
        totalPaise: previewCalc.totalPaise,
        consentGiven: true,
      }),
    }).catch(() => {});
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentError('');
    setBusy(true);
    try {
      const customerId = user?.uid || `guest-${billing.email.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
      await handleSaveAbandonIntent();
      const headers = await buildCheckoutHeaders();
      const res = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customerId,
          items: checkoutItems.map((i) => ({ productId: i.productId, quantity: i.quantity })),
          billing,
          marketingConsent,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setPaymentError(json.error || 'Could not initialize order.');
        return;
      }
      const sessionTok = String(json.checkoutSessionToken || '');
      setCheckoutSessionToken(sessionTok);
      setPendingOrder(json.order);
      setRazorpayMeta(json.razorpay);

      // If real Razorpay key is configured, open official Razorpay checkout script
      if (json.razorpay.configured && json.razorpay.keyId) {
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.onload = () => {
          const Rzp = (window as unknown as { Razorpay: new (opts: Record<string, unknown>) => { open: () => void } }).Razorpay;
          const rzp = new Rzp({
            key: json.razorpay.keyId,
            amount: json.razorpay.amountPaise,
            currency: 'INR',
            name: 'LAKSHMI PRINTERS',
            description: `Order ${json.order.orderNumber}`,
            order_id: json.razorpay.orderId,
            prefill: { name: billing.fullName, email: billing.email, contact: billing.mobile },
            theme: { color: '#D6231F' },
            handler: async (resp: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
              const vHeaders = await buildCheckoutHeaders(sessionTok);
              const vRes = await fetch('/api/payments/verify', {
                method: 'POST',
                headers: vHeaders,
                body: JSON.stringify({
                  orderId: json.order.id,
                  razorpayOrderId: resp.razorpay_order_id,
                  razorpayPaymentId: resp.razorpay_payment_id,
                  razorpaySignature: resp.razorpay_signature,
                  checkoutSessionToken: sessionTok,
                }),
              });
              const vJson = await vRes.json();
              if (vRes.ok && vJson.verified) {
                setCompleted({ order: vJson.order, invoice: vJson.invoice });
                if (isBuyNow) clearBuyNow();
                else clearCart();
              } else {
                setPaymentError(vJson.error || 'Payment verification failed.');
              }
            },
          });
          rzp.open();
        };
        document.body.appendChild(script);
      }
    } catch {
      setPaymentError('Network error creating order.');
    } finally {
      setBusy(false);
    }
  };

  const handleTestPaymentOutcome = async (outcome: 'success' | 'failed') => {
    if (!pendingOrder) return;
    setBusy(true);
    setPaymentError('');
    try {
      const headers = await buildCheckoutHeaders();
      const res = await fetch('/api/payments/test-outcome', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          orderId: pendingOrder.id,
          outcome,
          method: 'UPI (Razorpay Test Mode)',
          checkoutSessionToken,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setPaymentError(json.error || 'Payment verification error.');
      } else if (outcome === 'failed' || !json.verified) {
        setPendingOrder(json.order);
        setPaymentError('Payment failed. Order marked as failed and digital files remain strictly locked.');
      } else {
        setCompleted({ order: json.order, invoice: json.invoice });
        if (isBuyNow) clearBuyNow();
        else clearCart();
        showToast(`Order ${json.order.orderNumber} verified & official Tax Invoice generated!`);
      }
    } catch {
      setPaymentError('Unable to verify payment.');
    } finally {
      setBusy(false);
    }
  };

  const triggerSignedDownload = async (
    resourceType: 'invoice' | 'paid_product',
    resourceId: string,
    orderId?: string
  ) => {
    if (!completed) return;
    const headers = await buildCheckoutHeaders();
    const res = await fetch('/api/files/sign-download', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        resourceType,
        resourceId,
        orderId,
        customerId: completed.order.customerId,
        checkoutSessionToken,
      }),
    });
    const json = await res.json();
    if (res.ok && json.url) {
      const a = document.createElement('a');
      a.href = json.url;
      a.download = '';
      document.body.appendChild(a);
      a.click();
      a.remove();
    } else {
      showToast(json.error || 'Download authorization failed.');
    }
  };

  if (completed) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <SeoHead title="Order Verified & Tax Invoice Ready | Lakshmi Printers" description="Your payment is verified and digital files are unlocked." />
        <div className="border border-emerald-200 bg-emerald-50 rounded-lg p-8">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-7 h-7 text-emerald-700 shrink-0 mt-0.5" />
            <div className="flex-1">
              <h1 className="text-2xl font-extrabold text-emerald-950 font-display">
                Payment Verified &amp; Order Confirmed
              </h1>
              <p className="mt-2 text-sm text-emerald-900">
                Order <strong className="font-mono">{completed.order.orderNumber}</strong> · Official Tax Invoice{' '}
                <strong className="font-mono">{completed.invoice.invoiceNumber}</strong> · Paid{' '}
                <strong className="font-mono">{formatINR(completed.order.totalPaise)}</strong>
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => triggerSignedDownload('invoice', completed.invoice.id)}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0B4A99] rounded-md hover:bg-[#1A1A5E]"
                >
                  <FileDown className="w-4 h-4" />
                  <span>Download Official Tax Invoice (PDF)</span>
                </button>
                <Link
                  to="/account"
                  className="px-5 py-3 text-sm font-semibold text-slate-800 bg-white border border-slate-300 rounded-md"
                >
                  Open Customer Dashboard
                </Link>
              </div>

              <div className="mt-8 bg-white border border-emerald-200 rounded-md p-5">
                <h2 className="text-sm font-bold text-slate-900 font-display">
                  Authorized Digital Downloads (5-Minute Signed Links)
                </h2>
                <ul className="mt-3 divide-y divide-slate-100">
                  {completed.order.items.map((item) => (
                    <li key={item.productId} className="py-3 flex items-center justify-between gap-4">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{item.name}</div>
                        <div className="text-xs text-slate-500">Quantity: {item.quantity} · Licensed download</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => triggerSignedDownload('paid_product', item.productId, completed.order.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#D6231F] rounded hover:bg-[#B11B18]"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        <span>Download Files</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (checkoutItems.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold font-display">No items in checkout</h1>
        <Link to="/store" className="mt-4 inline-block px-5 py-2.5 text-sm font-semibold text-white bg-[#D6231F] rounded-md">
          Browse Digital Store
        </Link>
      </div>
    );
  }

  if (!data.settings.paymentsEnabled) {
    const waUrl = buildCartWhatsAppUrl({
      settings: data.settings,
      items: checkoutItems,
    });
    return (
      <div className="max-w-3xl mx-auto px-4 py-14">
        <SeoHead title="Request Quote on WhatsApp | Lakshmi Printers" description="Online payments are currently paused. Request pricing directly on WhatsApp." />
        <Breadcrumbs items={[{ label: 'Digital Store', to: '/store' }, { label: 'WhatsApp Quote' }]} />
        <div className="border border-emerald-200 bg-emerald-50 rounded-lg p-8 space-y-4">
          <h1 className="text-2xl font-extrabold text-emerald-950 font-display">
            Request Pricing on WhatsApp
          </h1>
          <p className="text-sm text-emerald-900 leading-relaxed">
            Online payment checkout is currently paused. Click the button below to open WhatsApp with your selected digital product details pre-filled—just hit Send and our team will share final pricing and file delivery details directly.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-3 text-sm font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 inline-flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Open WhatsApp with Product Details</span>
            </a>
            <Link
              to="/store"
              className="px-5 py-3 text-sm font-semibold text-slate-800 bg-white border border-slate-300 rounded-md"
            >
              Back to Digital Store
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead title="Secure Checkout | Lakshmi Printers" description="Complete your digital template order with Razorpay and receive an official GST tax invoice." />
      <Breadcrumbs items={[{ label: 'Digital Store', to: '/store' }, { label: isBuyNow ? 'Buy Now Checkout' : 'Checkout' }]} />
      <h1 className="text-3xl font-extrabold text-slate-950 font-display">
        {isBuyNow ? 'Express Buy Now Checkout' : 'Secure Checkout'}
      </h1>

      {!user && (
        <div className="mt-6 p-4 border border-[#0B4A99]/30 bg-[#0B4A99]/5 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-slate-800">
            <Lock className="w-4 h-4 text-[#0B4A99] shrink-0" />
            <span>Sign in or register so your purchases, signed downloads, and GST invoices remain saved in your Customer Dashboard.</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link to={`/login?redirect=${encodeURIComponent(isBuyNow ? '/checkout?mode=buy-now' : '/checkout')}`} className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0B4A99] rounded">
              Customer Login
            </Link>
            <Link to={`/register?redirect=${encodeURIComponent(isBuyNow ? '/checkout?mode=buy-now' : '/checkout')}`} className="px-3.5 py-2 text-xs font-semibold text-[#0B4A99] bg-white border border-[#0B4A99] rounded">
              Register
            </Link>
          </div>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7">
          {!pendingOrder ? (
            <form onSubmit={handleCreateOrder} className="border border-slate-200 rounded-lg p-6 bg-white space-y-4">
              <h2 className="text-base font-bold text-[#1A1A5E] font-display">Billing &amp; GST Invoice Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="chk-name" className="block text-xs font-semibold text-slate-700">Full Name / Company Name *</label>
                  <input id="chk-name" required value={billing.fullName} onChange={(e) => setBilling({ ...billing, fullName: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
                </div>
                <div>
                  <label htmlFor="chk-email" className="block text-xs font-semibold text-slate-700">Email Address *</label>
                  <input id="chk-email" type="email" required value={billing.email} onChange={(e) => setBilling({ ...billing, email: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
                </div>
                <div>
                  <label htmlFor="chk-mobile" className="block text-xs font-semibold text-slate-700">Mobile Number *</label>
                  <input id="chk-mobile" required value={billing.mobile} onChange={(e) => setBilling({ ...billing, mobile: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
                </div>
                <div>
                  <label htmlFor="chk-gstin" className="block text-xs font-semibold text-slate-700">Buyer GSTIN (Optional)</label>
                  <input id="chk-gstin" value={billing.buyerGstin} onChange={(e) => setBilling({ ...billing, buyerGstin: e.target.value.toUpperCase() })} placeholder="15-character GSTIN" className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono" />
                </div>
              </div>
              <div>
                <label htmlFor="chk-addr" className="block text-xs font-semibold text-slate-700">Billing Address *</label>
                <DeliveryAddressAutocomplete
                  id="chk-addr"
                  required
                  value={billing.address}
                  onChange={(val) => setBilling((prev) => ({ ...prev, address: val }))}
                  onAddressSelect={(addr) =>
                    setBilling((prev) => ({
                      ...prev,
                      address: addr.streetAddress || addr.formattedAddress,
                      city: addr.city || prev.city,
                      state: addr.stateName || prev.state,
                      stateCode: addr.stateCode || prev.stateCode,
                      pinCode: addr.pinCode || prev.pinCode,
                      country: addr.country || prev.country,
                    }))
                  }
                  placeholder="Start typing billing street, locality, or PIN code..."
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="chk-city" className="block text-xs font-semibold text-slate-700">City *</label>
                  <input id="chk-city" required value={billing.city} onChange={(e) => setBilling({ ...billing, city: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
                </div>
                <div>
                  <label htmlFor="chk-state" className="block text-xs font-semibold text-slate-700">State (GST Place of Supply) *</label>
                  <select id="chk-state" value={billing.state} onChange={(e) => handleStateChange(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white">
                    {INDIAN_STATES.map((s) => (
                      <option key={s.code} value={s.name}>{s.name} ({s.code})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="chk-pin" className="block text-xs font-semibold text-slate-700">PIN Code *</label>
                  <input id="chk-pin" required value={billing.pinCode} onChange={(e) => setBilling({ ...billing, pinCode: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono" />
                </div>
              </div>
              <div>
                <label htmlFor="chk-notes" className="block text-xs font-semibold text-slate-700">Order Notes (Optional)</label>
                <input id="chk-notes" value={billing.orderNotes} onChange={(e) => setBilling({ ...billing, orderNotes: e.target.value })} className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
              </div>
              <label className="flex items-start gap-2.5 text-xs text-slate-600 pt-1">
                <input
                  type="checkbox"
                  checked={marketingConsent}
                  onChange={(e) => setMarketingConsent(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  I consent to receive order, invoice, and checkout reminder notifications via Email / WhatsApp from Lakshmi Printers.
                </span>
              </label>

              {paymentError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded text-sm text-[#D6231F] flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{paymentError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3.5 text-sm font-semibold text-white bg-[#D6231F] rounded-md hover:bg-[#B11B18] disabled:opacity-60 inline-flex items-center justify-center gap-2"
              >
                <CreditCard className="w-4 h-4" />
                <span>{busy ? 'Creating Secure Order...' : `Proceed to Razorpay Payment (${formatINR(previewCalc.totalPaise)})`}</span>
              </button>
            </form>
          ) : (
            <div className="border border-slate-200 rounded-lg p-6 bg-white space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <div className="text-xs font-mono text-slate-500">Pending Order Created Server-Side</div>
                  <h2 className="text-xl font-bold text-[#1A1A5E] font-mono">{pendingOrder.orderNumber}</h2>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">Payable Amount</div>
                  <div className="text-xl font-extrabold text-slate-950 font-mono tabular-nums">
                    {formatINR(pendingOrder.totalPaise)}
                  </div>
                </div>
              </div>

              <div className="p-4 bg-[#F8F9FB] border border-slate-200 rounded-md text-xs text-slate-700 space-y-1.5">
                <div><strong>Razorpay Order ID:</strong> <span className="font-mono">{razorpayMeta?.orderId}</span></div>
                <div>
                  <strong>Gateway Status:</strong>{' '}
                  {razorpayMeta?.configured
                    ? `Connected (${razorpayMeta.mode.toUpperCase()} mode)`
                    : 'Razorpay API keys not configured in server secrets yet — Test Mode verification panel active below.'}
                </div>
              </div>

              {paymentError && (
                <div className="p-3.5 bg-red-50 border border-red-200 rounded text-sm text-[#D6231F]">
                  {paymentError}
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleTestPaymentOutcome('success')}
                  className="px-5 py-3 text-sm font-semibold text-white bg-[#0B4A99] rounded-md hover:bg-[#1A1A5E] disabled:opacity-60"
                >
                  {busy ? 'Verifying Signature...' : 'Complete Verified Payment (Test Mode)'}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleTestPaymentOutcome('failed')}
                  className="px-5 py-3 text-sm font-semibold text-[#D6231F] border border-[#D6231F] rounded-md hover:bg-red-50 disabled:opacity-60"
                >
                  Simulate Failed Payment
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Paid digital downloads never unlock until server-side HMAC signature verification succeeds.
              </p>
            </div>
          )}
        </div>

        {/* Server-Consistent GST Order Summary */}
        <div className="lg:col-span-5 border border-slate-200 rounded-lg p-6 bg-[#F8F9FB] h-fit">
          <h2 className="text-base font-bold text-slate-950 font-display">Tax &amp; Order Breakdown</h2>
          <ul className="mt-4 divide-y divide-slate-200 text-sm">
            {checkoutItems.map((item) => (
              <li key={item.productId} className="py-3 flex justify-between gap-3">
                <div>
                  <div className="font-semibold text-slate-900">{item.name}</div>
                  <div className="text-xs text-slate-500">Qty {item.quantity} × {formatINR(item.unitPricePaise)}</div>
                </div>
                <div className="font-mono font-semibold text-slate-900 tabular-nums shrink-0">
                  {formatINR(item.unitPricePaise * item.quantity)}
                </div>
              </li>
            ))}
          </ul>

          <dl className="mt-4 pt-4 border-t border-slate-200 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-600">Taxable Value</dt>
              <dd className="font-mono tabular-nums">{formatINR(previewCalc.taxablePaise)}</dd>
            </div>
            {previewCalc.isIntraState ? (
              <>
                <div className="flex justify-between">
                  <dt className="text-slate-600">CGST (Telangana Intra-State)</dt>
                  <dd className="font-mono tabular-nums">{formatINR(previewCalc.cgstPaise)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-600">SGST (Telangana Intra-State)</dt>
                  <dd className="font-mono tabular-nums">{formatINR(previewCalc.sgstPaise)}</dd>
                </div>
              </>
            ) : (
              <div className="flex justify-between">
                <dt className="text-slate-600">IGST (Inter-State Supply)</dt>
                <dd className="font-mono tabular-nums">{formatINR(previewCalc.igstPaise)}</dd>
              </div>
            )}
            {previewCalc.roundOffPaise !== 0 && (
              <div className="flex justify-between">
                <dt className="text-slate-600">Round Off</dt>
                <dd className="font-mono tabular-nums">
                  {previewCalc.roundOffPaise > 0 ? '+' : ''}
                  {formatINR(previewCalc.roundOffPaise)}
                </dd>
              </div>
            )}
            <div className="flex justify-between pt-3 border-t border-slate-300 text-base font-bold text-slate-950">
              <dt>Final Payable Total</dt>
              <dd className="font-mono tabular-nums">{formatINR(previewCalc.totalPaise)}</dd>
            </div>
          </dl>
          <div className="mt-3 text-xs text-slate-500">
            In words: {previewCalc.amountInWords}
          </div>
        </div>
      </div>
    </div>
  );
}
