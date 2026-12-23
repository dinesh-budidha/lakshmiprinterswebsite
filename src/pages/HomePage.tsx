import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Phone,
  Mail,
  MapPin,
  Clock,
  Download,
  ShoppingCart,
  Factory,
  Layers,
  Star,
  Calendar,
  FileCheck2,
  ExternalLink,
  MessageCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SeoHead } from '../components/SeoHead';
import { PrintSpecimenVisual } from '../components/PrintSpecimenVisual';
import { LakshmiStudioMap } from '../components/maps/LakshmiStudioMap';
import { formatINR } from '../lib/gst';
import { isSafeHref } from '../lib/security';
import {
  buildDigitalProductWhatsAppUrl,
  getEffectiveDigitalPricePaise,
  isFreeDigitalProduct,
} from '../lib/whatsapp';
import type { PageSection } from '../types/domain';

function SafeLink({
  to,
  className,
  children,
}: {
  to?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const href = to && isSafeHref(to) ? to : '/request-quote';
  if (href.startsWith('http')) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link to={href} className={className}>
      {children}
    </Link>
  );
}

export function HomePage() {
  const { data, addToCart, startBuyNow } = useApp();
  const navigate = useNavigate();
  const { settings } = data;
  const homePage = data.pages.find((p) => p.slug === '/' || p.id === 'page-home');
  const sections = (homePage?.sections || [])
    .filter((s) => s.enabled)
    .sort((a, b) => a.order - b.order);

  const renderSection = (sec: PageSection) => {
    switch (sec.type) {
      case 'hero':
        return (
          <section
            key={sec.id}
            style={sec.backgroundColor ? { backgroundColor: sec.backgroundColor } : undefined}
            className="border-b border-slate-200 bg-white"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-20">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
                <div className="lg:col-span-7 flex flex-col justify-center">
                  <div className="text-xs font-medium text-[#0B4A99] tracking-wide flex flex-wrap items-center gap-2">
                    <span>Medchal, Telangana</span>
                    <span aria-hidden="true">·</span>
                    <span>GSTIN {settings.gstin}</span>
                    <span aria-hidden="true">·</span>
                    <span>Open 8:30 AM – 10:00 PM Daily</span>
                  </div>
                  <h1 className="mt-4 text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-950 font-display leading-[1.12]">
                    {sec.heading}
                  </h1>
                  {sec.subheading && (
                    <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                      {sec.subheading}
                    </p>
                  )}
                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <SafeLink
                      to={sec.ctaLink || '/request-quote'}
                      className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#D6231F] rounded-md hover:bg-[#B11B18] transition-colors whitespace-nowrap"
                    >
                      <span>{sec.ctaLabel || 'Request a Quote'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </SafeLink>
                    {sec.secondaryCtaLabel && (
                      <SafeLink
                        to={sec.secondaryCtaLink || '/store'}
                        className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#0B4A99] bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
                      >
                        <span>{sec.secondaryCtaLabel}</span>
                      </SafeLink>
                    )}
                  </div>
                </div>

                {/* Authoritative Official Visiting Card Showcase */}
                <div className="lg:col-span-5 flex flex-col justify-between border border-slate-200 rounded-lg bg-[#F8F9FB] p-6">
                  <div>
                    <div className="text-xs font-medium text-slate-500 mb-3">
                      Official Corporate Identity · {settings.proprietor}
                    </div>
                    <div className="bg-white border border-slate-200 rounded overflow-hidden shadow-xs">
                      <img
                        src={sec.imageUrl || settings.visitingCardUrl}
                        alt="Lakshmi Printers Official Visiting Card"
                        width={640}
                        height={384}
                        fetchPriority="high"
                        referrerPolicy="no-referrer"
                        className="w-full h-auto object-cover"
                      />
                    </div>
                  </div>
                  <div className="mt-5 pt-4 border-t border-slate-200 grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <div className="text-slate-500">Direct Desk</div>
                      <a
                        href={`tel:${settings.phone}`}
                        className="mt-0.5 block font-mono font-semibold text-slate-900 hover:text-[#D6231F] tabular-nums"
                      >
                        +91 {settings.phone}
                      </a>
                    </div>
                    <div>
                      <div className="text-slate-500">Order Coverage</div>
                      <div className="mt-0.5 font-medium text-slate-900">Medchal · Hyderabad · Medak</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Full-width Operational Strip */}
              <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
                <div>
                  <div className="text-2xl font-bold font-display text-[#1A1A5E] tabular-nums">
                    {data.services.length}+
                  </div>
                  <div className="mt-1 text-sm text-slate-600">Commercial &amp; Industrial Print Services</div>
                </div>
                <div>
                  <div className="text-2xl font-bold font-display text-[#1A1A5E] tabular-nums">
                    7 Days
                  </div>
                  <div className="mt-1 text-sm text-slate-600">Open 8:30 AM – 10:00 PM All Week</div>
                </div>
                <div>
                  <div className="text-2xl font-bold font-display text-[#1A1A5E] tabular-nums">
                    Individual &amp; Bulk
                  </div>
                  <div className="mt-1 text-sm text-slate-600">Short-Run Digital to High-Volume Offset</div>
                </div>
                <div>
                  <div className="text-2xl font-bold font-display text-[#1A1A5E] tabular-nums">
                    GST Registered
                  </div>
                  <div className="mt-1 text-sm text-slate-600">Official B2B Tax Invoicing (Telangana)</div>
                </div>
              </div>
            </div>
          </section>
        );

      case 'intro':
        return (
          <section key={sec.id} className="bg-[#F8F9FB] border-b border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-7">
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 font-display">
                  {sec.heading}
                </h2>
                <p className="mt-4 text-base text-slate-600 leading-relaxed">{sec.body}</p>
                <div className="mt-6 flex flex-wrap gap-6 text-sm text-slate-700">
                  <Link to="/about" className="font-semibold text-[#0B4A99] hover:underline inline-flex items-center gap-1.5">
                    <span>About Lakshmi Printers</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link to="/appointments" className="font-semibold text-slate-800 hover:text-[#D6231F] inline-flex items-center gap-1.5">
                    <Calendar className="w-4 h-4" />
                    <span>Schedule a Print Consultation</span>
                  </Link>
                </div>
              </div>
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6">
                <div className="text-sm font-semibold text-slate-900 font-display">Primary Service Coverage</div>
                <p className="mt-2 text-sm text-slate-600">
                  Serving businesses, factories, schools, hospitals, and individuals across:
                </p>
                <div className="mt-4 grid grid-cols-2 gap-y-2 gap-x-4 text-sm text-slate-800">
                  {settings.serviceAreas.map((area) => (
                    <div key={area} className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-[#D6231F] shrink-0" aria-hidden="true" />
                      <span>{area}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        );

      case 'services':
        return (
          <section key={sec.id} className="bg-white border-b border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="max-w-2xl">
                  <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 font-display">
                    {sec.heading}
                  </h2>
                  {sec.subheading && <p className="mt-2 text-slate-600">{sec.subheading}</p>}
                </div>
                <SafeLink
                  to={sec.ctaLink || '/services'}
                  className="text-sm font-semibold text-[#0B4A99] hover:text-[#1A1A5E] inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <span>{sec.ctaLabel || 'View All Services'}</span>
                  <ArrowRight className="w-4 h-4" />
                </SafeLink>
              </div>

              <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {data.services.slice(0, 8).map((srv, idx) => (
                  <div
                    key={srv.id}
                    className="border border-slate-200 rounded-lg bg-white p-5 flex flex-col justify-between hover:border-[#0B4A99]/50 transition-colors"
                  >
                    <div>
                      <div className="text-xs font-mono text-slate-400">
                        {String(idx + 1).padStart(2, '0')} · {srv.category}
                      </div>
                      <h3 className="mt-2 text-base font-bold text-slate-950 font-display">
                        <Link to={`/services/${srv.slug}`} className="hover:text-[#0B4A99]">
                          {srv.name}
                        </Link>
                      </h3>
                      <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-3">
                        {srv.shortDescription}
                      </p>
                    </div>
                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
                      <Link to={`/services/${srv.slug}`} className="text-slate-600 hover:text-slate-900">
                        Specifications
                      </Link>
                      <Link
                        to={`/request-quote?service=${encodeURIComponent(srv.name)}`}
                        className="text-[#D6231F] hover:text-[#B11B18]"
                      >
                        Request a Quote
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );

      case 'products':
        return (
          <section key={sec.id} className="bg-[#F8F9FB] border-b border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="max-w-2xl">
                  <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 font-display">
                    {sec.heading}
                  </h2>
                  {sec.subheading && <p className="mt-2 text-slate-600">{sec.subheading}</p>}
                </div>
                <SafeLink
                  to={sec.ctaLink || '/products'}
                  className="text-sm font-semibold text-[#0B4A99] hover:underline inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <span>{sec.ctaLabel || 'All Physical Products'}</span>
                  <ArrowRight className="w-4 h-4" />
                </SafeLink>
              </div>

              {/* Physical products NEVER display prices — always Request a Quote */}
              <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
                {data.physicalProducts.slice(0, 6).map((prod) => (
                  <article
                    key={prod.id}
                    className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col"
                  >
                    <PrintSpecimenVisual
                      imageUrl={prod.mainImage}
                      title={prod.name}
                      category={prod.category}
                      subtitle={prod.materials[0]}
                      variant="physical"
                    />
                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="text-xs text-slate-500">{prod.category}</div>
                        <h3 className="mt-1 text-base font-bold text-slate-950 font-display">
                          <Link to={`/products/${prod.slug}`} className="hover:text-[#0B4A99]">
                            {prod.name}
                          </Link>
                        </h3>
                        <p className="mt-2 text-sm text-slate-600 line-clamp-2">{prod.description}</p>
                        <div className="mt-3 text-xs text-slate-500">
                          Stocks: {prod.materials.slice(0, 2).join(' · ')}
                        </div>
                      </div>
                      <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                        <Link
                          to={`/products/${prod.slug}`}
                          className="text-xs font-semibold text-slate-700 hover:text-[#0B4A99]"
                        >
                          View Specs
                        </Link>
                        <Link
                          to={`/request-quote?product=${encodeURIComponent(prod.name)}`}
                          className="px-3.5 py-2 text-xs font-semibold text-white bg-[#D6231F] rounded hover:bg-[#B11B18] transition-colors whitespace-nowrap"
                        >
                          Request a Quote
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        );

      case 'why-choose':
        return (
          <section key={sec.id} className="bg-white border-b border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 font-display max-w-2xl">
                {sec.heading}
              </h2>
              <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                {(sec.items || []).map((item, i) => (
                  <div key={item.title} className="border-t-2 border-[#0B4A99] pt-5">
                    <div className="text-xs font-mono text-[#D6231F] font-semibold">
                      {String(i + 1).padStart(2, '0')}
                    </div>
                    <h3 className="mt-2 text-base font-bold text-slate-950 font-display">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );

      case 'industries':
        return (
          <section key={sec.id} className="bg-[#0B2D5C] text-white border-b border-[#092347]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="max-w-2xl">
                  <h2 className="text-2xl sm:text-3xl font-bold font-display">{sec.heading}</h2>
                  {sec.subheading && <p className="mt-2 text-slate-300">{sec.subheading}</p>}
                </div>
                <SafeLink
                  to={sec.ctaLink || '/industries'}
                  className="text-sm font-semibold text-white underline hover:text-slate-200 whitespace-nowrap"
                >
                  {sec.ctaLabel || 'All 12 Industries'}
                </SafeLink>
              </div>
              <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                {data.industries.map((ind) => (
                  <Link
                    key={ind.id}
                    to="/industries"
                    className="p-4 rounded-md bg-white/[0.06] border border-white/10 hover:bg-white/[0.12] transition-colors"
                  >
                    <div className="text-sm font-semibold font-display">{ind.name}</div>
                    <div className="mt-1.5 text-xs text-slate-300 line-clamp-2">
                      {ind.commonPrintItems.slice(0, 2).join(' · ')}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        );

      case 'industrial':
      case 'bulk':
        return (
          <section
            key={sec.id}
            className={sec.type === 'industrial' ? 'bg-white border-b border-slate-200' : 'bg-[#F8F9FB] border-b border-slate-200'}
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
              <div className="max-w-3xl">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0B4A99]">
                  {sec.type === 'industrial' ? <Factory className="w-4 h-4" /> : <Layers className="w-4 h-4" />}
                  <span>{sec.type === 'industrial' ? 'Industrial & Plant Supply' : 'High-Volume B2B Orders'}</span>
                </div>
                <h2 className="mt-2 text-2xl font-bold text-slate-950 font-display">{sec.heading}</h2>
                <p className="mt-3 text-slate-600 leading-relaxed">{sec.body}</p>
              </div>
              <SafeLink
                to={sec.ctaLink || '/request-quote'}
                className="px-5 py-3 text-sm font-semibold text-white bg-[#0B4A99] rounded-md hover:bg-[#1A1A5E] transition-colors whitespace-nowrap shrink-0"
              >
                {sec.ctaLabel || 'Request a Quote'}
              </SafeLink>
            </div>
          </section>
        );

      case 'marketplace':
        return (
          <section key={sec.id} className="bg-white border-b border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="max-w-2xl">
                  <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 font-display">
                    {sec.heading}
                  </h2>
                  {sec.subheading && <p className="mt-2 text-slate-600">{sec.subheading}</p>}
                </div>
                <SafeLink
                  to={sec.ctaLink || '/store'}
                  className="text-sm font-semibold text-[#0B4A99] hover:underline inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <span>{sec.ctaLabel || 'Explore Digital Store'}</span>
                  <ArrowRight className="w-4 h-4" />
                </SafeLink>
              </div>

              {/* Digital marketplace ALWAYS displays clear INR prices */}
              <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
                {data.digitalProducts.slice(0, 3).map((dp) => {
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
                    <article
                      key={dp.id}
                      className="border border-slate-200 rounded-lg overflow-hidden bg-white flex flex-col"
                    >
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
                          <h3 className="mt-1.5 text-base font-bold text-slate-950 font-display">
                            <Link to={`/store/${dp.slug}`} className="hover:text-[#0B4A99]">
                              {dp.name}
                            </Link>
                          </h3>
                          <p className="mt-2 text-sm text-slate-600 line-clamp-2">{dp.description}</p>
                        </div>
                        <div className="mt-5 pt-4 border-t border-slate-100">
                          <div className="flex items-baseline flex-wrap gap-2">
                            <span className={`text-lg font-bold font-mono tabular-nums ${isFree ? 'text-emerald-700' : 'text-slate-950'}`}>
                              {isFree ? 'FREE (₹0)' : formatINR(activePrice)}
                            </span>
                            {hasDiscount && (
                              <span className="text-xs text-slate-400 line-through font-mono tabular-nums">
                                {formatINR(dp.pricePaise)}
                              </span>
                            )}
                            {isFree ? (
                              <span className="text-xs text-emerald-700 font-medium">Free Download</span>
                            ) : paymentsEnabled ? (
                              <span className="text-xs text-slate-500">+ GST</span>
                            ) : (
                              <span className="text-xs text-slate-500">Quote on WhatsApp</span>
                            )}
                          </div>
                          {isFree ? (
                            <div className="mt-3 grid grid-cols-2 gap-2.5">
                              <a
                                href={`/api/store/${dp.id}/free-download`}
                                download
                                className="px-3 py-2 text-xs font-semibold text-white bg-emerald-700 rounded hover:bg-emerald-800 transition-colors inline-flex items-center justify-center gap-1.5"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>Free Download</span>
                              </a>
                              <Link
                                to={`/store/${dp.slug}`}
                                className="px-3 py-2 text-xs font-semibold text-slate-800 border border-slate-300 rounded hover:bg-slate-50 transition-colors inline-flex items-center justify-center"
                              >
                                View Details
                              </Link>
                            </div>
                          ) : !paymentsEnabled ? (
                            <div className="mt-3 grid grid-cols-2 gap-2.5">
                              <a
                                href={whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-3 py-2 text-xs font-semibold text-white bg-emerald-700 rounded hover:bg-emerald-800 transition-colors inline-flex items-center justify-center gap-1.5"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>WhatsApp Quote</span>
                              </a>
                              <Link
                                to={`/store/${dp.slug}`}
                                className="px-3 py-2 text-xs font-semibold text-slate-800 border border-slate-300 rounded hover:bg-slate-50 transition-colors inline-flex items-center justify-center"
                              >
                                View Details
                              </Link>
                            </div>
                          ) : (
                            <div className="mt-3 grid grid-cols-2 gap-2.5">
                              <button
                                type="button"
                                onClick={() => addToCart(dp)}
                                className="px-3 py-2 text-xs font-semibold text-slate-800 border border-slate-300 rounded hover:bg-slate-50 transition-colors inline-flex items-center justify-center gap-1.5"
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
                                className="px-3 py-2 text-xs font-semibold text-white bg-[#D6231F] rounded hover:bg-[#B11B18] transition-colors"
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
          </section>
        );

      case 'downloads':
        return (
          <section key={sec.id} className="bg-[#F8F9FB] border-b border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="max-w-2xl">
                  <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 font-display">
                    {sec.heading}
                  </h2>
                  {sec.subheading && <p className="mt-2 text-slate-600">{sec.subheading}</p>}
                </div>
                <SafeLink
                  to={sec.ctaLink || '/downloads'}
                  className="text-sm font-semibold text-[#0B4A99] hover:underline inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <span>{sec.ctaLabel || 'All Free Downloads'}</span>
                  <ArrowRight className="w-4 h-4" />
                </SafeLink>
              </div>
              <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
                {data.downloadFiles.slice(0, 3).map((file) => (
                  <div key={file.id} className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
                    <div>
                      <div className="text-xs font-mono text-slate-500">
                        {file.format} · {file.sizeLabel} · Free
                      </div>
                      <h3 className="mt-2 text-base font-bold text-slate-950 font-display">{file.title}</h3>
                      <p className="mt-2 text-sm text-slate-600 line-clamp-2">{file.description}</p>
                    </div>
                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs text-slate-500 tabular-nums">
                        {file.downloadCount} downloads
                      </span>
                      <a
                        href={file.fileUrl}
                        download
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B4A99] hover:text-[#D6231F]"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Free</span>
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );

      case 'clients':
        return (
          <section key={sec.id} className="bg-white border-b border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="max-w-2xl">
                  <h2 className="text-2xl font-bold text-slate-950 font-display">{sec.heading}</h2>
                  {sec.subheading && <p className="mt-2 text-sm text-slate-600">{sec.subheading}</p>}
                </div>
                <Link to="/clients" className="text-sm font-semibold text-[#0B4A99] hover:underline whitespace-nowrap">
                  View Client Directory
                </Link>
              </div>
              {data.clients.length > 0 ? (
                <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                  {data.clients.slice(0, 10).map((c) => (
                    <Link
                      key={c.id}
                      to={`/clients/${c.slug}`}
                      className="border border-slate-200 rounded-lg p-4 hover:border-[#0B4A99]/50 transition-colors"
                    >
                      <div className="text-sm font-bold text-slate-900 font-display">{c.companyName}</div>
                      <div className="mt-1 text-xs text-slate-500">{c.industry} · {c.location}</div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="mt-6 border border-slate-200 rounded-lg bg-[#F8F9FB] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-sm text-slate-600">
                    Lakshmi Printers publishes client logos and partnership profiles strictly with client authorization. Corporate procurement teams can download our official company profile or request samples directly.
                  </p>
                  <Link
                    to="/downloads/company-profiles"
                    className="px-4 py-2 text-xs font-semibold text-[#0B4A99] border border-[#0B4A99] rounded hover:bg-[#0B4A99] hover:text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    Company Profile PDF
                  </Link>
                </div>
              )}
            </div>
          </section>
        );

      case 'gallery':
        return (
          <section key={sec.id} className="bg-[#F8F9FB] border-b border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
              <div className="flex items-end justify-between gap-4">
                <h2 className="text-2xl font-bold text-slate-950 font-display">{sec.heading}</h2>
                <Link to="/gallery" className="text-sm font-semibold text-[#0B4A99] hover:underline whitespace-nowrap">
                  Open Gallery
                </Link>
              </div>
              <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
                {data.galleryImages.slice(0, 4).map((img) => (
                  <figure key={img.id} className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                    <div className="aspect-[16/10] bg-slate-50 flex items-center justify-center p-4 overflow-hidden">
                      <img
                        src={img.imageUrl}
                        alt={img.title}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <figcaption className="p-4 border-t border-slate-100">
                      <div className="text-sm font-semibold text-slate-900">{img.title}</div>
                      <div className="mt-1 text-xs text-slate-600">{img.description}</div>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </section>
        );

      case 'portfolio':
        if (data.portfolioProjects.length === 0) return null;
        return (
          <section key={sec.id} className="bg-white border-b border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
              <div className="flex items-end justify-between gap-4">
                <h2 className="text-2xl font-bold text-slate-950 font-display">{sec.heading}</h2>
                <Link to="/portfolio" className="text-sm font-semibold text-[#0B4A99] hover:underline">
                  View Portfolio
                </Link>
              </div>
              <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
                {data.portfolioProjects.slice(0, 3).map((proj) => (
                  <div key={proj.id} className="border border-slate-200 rounded-lg p-5">
                    <div className="text-xs text-slate-500">{proj.category} · {proj.completionDate}</div>
                    <h3 className="mt-1.5 text-base font-bold text-slate-950 font-display">{proj.title}</h3>
                    <p className="mt-2 text-sm text-slate-600 line-clamp-3">{proj.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );

      case 'reviews':
        return (
          <section key={sec.id} className="bg-white border-b border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-950 font-display">{sec.heading}</h2>
                  {sec.subheading && <p className="mt-1.5 text-sm text-slate-600">{sec.subheading}</p>}
                </div>
                <Link
                  to="/reviews"
                  className="text-sm font-semibold text-[#0B4A99] hover:underline whitespace-nowrap"
                >
                  Submit or View Reviews
                </Link>
              </div>
              {data.reviews.length > 0 ? (
                <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
                  {data.reviews.slice(0, 3).map((rev) => (
                    <div key={rev.id} className="border border-slate-200 rounded-lg p-5">
                      <div className="flex items-center gap-1 text-amber-500" aria-label={`${rev.rating} out of 5 stars`}>
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star key={i} className="w-4 h-4 fill-current" />
                        ))}
                      </div>
                      <p className="mt-3 text-sm text-slate-700 leading-relaxed">“{rev.review}”</p>
                      <div className="mt-4 text-xs text-slate-500">
                        <span className="font-semibold text-slate-900">{rev.customerName}</span>
                        {rev.company ? ` · ${rev.company}` : ''}
                        {rev.verifiedPurchase ? ' · Verified Customer' : ''}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-6 border border-slate-200 rounded-lg p-6 bg-[#F8F9FB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-sm text-slate-600">
                    Have you printed with Lakshmi Printers? Share your honest experience — all submitted reviews are moderated before publishing.
                  </p>
                  <Link
                    to="/reviews"
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#0B4A99] rounded hover:bg-[#1A1A5E] whitespace-nowrap"
                  >
                    Write a Review
                  </Link>
                </div>
              )}
            </div>
          </section>
        );

      case 'cta':
        return (
          <section key={sec.id} className="bg-[#1A1A5E] text-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="max-w-2xl">
                <h2 className="text-2xl sm:text-3xl font-bold font-display">{sec.heading}</h2>
                {sec.subheading && <p className="mt-3 text-slate-300">{sec.subheading}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-4 shrink-0">
                <SafeLink
                  to={sec.ctaLink || '/request-quote'}
                  className="px-6 py-3.5 text-sm font-semibold text-white bg-[#D6231F] rounded-md hover:bg-[#B11B18] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <FileCheck2 className="w-4 h-4" />
                  <span>{sec.ctaLabel || 'Request a Custom Quote'}</span>
                </SafeLink>
                {sec.secondaryCtaLabel && (
                  <SafeLink
                    to={sec.secondaryCtaLink || '/appointments'}
                    className="px-6 py-3.5 text-sm font-semibold text-white border border-white/30 rounded-md hover:bg-white/10 transition-colors whitespace-nowrap"
                  >
                    {sec.secondaryCtaLabel}
                  </SafeLink>
                )}
              </div>
            </div>
          </section>
        );

      case 'map':
      case 'contact':
        return (
          <section key={sec.id} className="bg-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-5 flex flex-col justify-center">
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 font-display">
                  {sec.heading}
                </h2>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed">{settings.address}</p>

                <dl className="mt-6 space-y-4 text-sm">
                  <div className="flex items-start gap-3">
                    <Phone className="w-4 h-4 mt-0.5 text-[#D6231F] shrink-0" />
                    <div>
                      <dt className="text-xs text-slate-500">Phone &amp; WhatsApp</dt>
                      <dd className="font-mono font-semibold text-slate-900 tabular-nums">
                        <a href={`tel:${settings.phone}`}>+91 {settings.phone}</a>
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Mail className="w-4 h-4 mt-0.5 text-[#0B4A99] shrink-0" />
                    <div>
                      <dt className="text-xs text-slate-500">Official Email</dt>
                      <dd className="font-medium text-slate-900">
                        <a href={`mailto:${settings.email}`}>{settings.email}</a>
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Clock className="w-4 h-4 mt-0.5 text-[#0B4A99] shrink-0" />
                    <div>
                      <dt className="text-xs text-slate-500">Working Hours</dt>
                      <dd className="font-medium text-slate-900">{settings.workingHours}</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 mt-0.5 text-[#D6231F] shrink-0" />
                    <div>
                      <dt className="text-xs text-slate-500">Directions</dt>
                      <dd>
                        <a
                          href={settings.mapsDirectionsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-[#0B4A99] hover:underline inline-flex items-center gap-1"
                        >
                          <span>Open in Google Maps</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </dd>
                    </div>
                  </div>
                </dl>
              </div>
              <div className="lg:col-span-7">
                <LakshmiStudioMap settings={settings} heightClass="h-[340px] sm:h-[420px]" />
              </div>
            </div>
          </section>
        );

      default:
        return (
          <section key={sec.id} className="bg-white border-b border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
              <h2 className="text-2xl font-bold text-slate-950 font-display">{sec.heading}</h2>
              {sec.subheading && <p className="mt-2 text-slate-600 max-w-3xl">{sec.subheading}</p>}
              {sec.body && <p className="mt-4 text-slate-700 leading-relaxed max-w-3xl">{sec.body}</p>}
              {sec.items && sec.items.length > 0 && (
                <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {sec.items.map((item) => (
                    <div key={item.title} className="border border-slate-200 rounded-lg p-5">
                      <h3 className="text-base font-bold text-slate-900 font-display">{item.title}</h3>
                      <p className="mt-2 text-sm text-slate-600">{item.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        );
    }
  };

  return (
    <>
      <SeoHead
        title={homePage?.seoTitle || 'Lakshmi Printers – Multi-Colour Designing & Printing Solutions'}
        description={
          homePage?.metaDescription ||
          'Complete printing, graphic designing, corporate branding, industrial printing, and digital templates from Lakshmi Printers, Medchal, Telangana.'
        }
      />
      {sections.map(renderSection)}
    </>
  );
}
