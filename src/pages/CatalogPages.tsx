import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Search, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { PrintSpecimenVisual } from '../components/PrintSpecimenVisual';

export function ServicesPage() {
  const { data } = useApp();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = ['All', ...Array.from(new Set(data.services.map((s) => s.category)))];
  const filtered = data.services.filter((s) => {
    const matchCat = selectedCategory === 'All' || s.category === selectedCategory;
    const q = query.trim().toLowerCase();
    const matchQ =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.shortDescription.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead
        title="Printing & Graphic Design Services | Lakshmi Printers Medchal"
        description="Explore 33+ commercial, offset, digital, signage, sublimation, and industrial printing services at Lakshmi Printers, Medchal. Request a custom quote."
      />
      <Breadcrumbs items={[{ label: 'Services' }]} />

      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-slate-200">
        <div className="max-w-2xl">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950 font-display">
            Commercial &amp; Industrial Printing Services
          </h1>
          <p className="mt-3 text-slate-600">
            Physical printing services are custom quoted based on quantity, paper GSM, size, and finishing. We accept individual and bulk orders across Medchal, Hyderabad, and Telangana.
          </p>
        </div>
        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 33+ services..."
            aria-label="Search printing services"
            className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0B4A99]"
          />
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Service categories">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            role="tab"
            aria-selected={selectedCategory === cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              selectedCategory === cat
                ? 'bg-[#0B4A99] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Zero prices shown for physical printing services */}
      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((srv) => (
          <article
            key={srv.id}
            className="border border-slate-200 rounded-lg bg-white overflow-hidden flex flex-col justify-between"
          >
            <PrintSpecimenVisual
              imageUrl={srv.mainImage}
              title={srv.name}
              category={srv.category}
              subtitle={srv.features[0]}
              variant="physical"
            />
            <div className="p-5 flex-1 flex flex-col justify-between">
              <div>
                <div className="text-xs text-slate-500">{srv.category}</div>
                <h2 className="mt-1 text-lg font-bold text-slate-950 font-display">
                  <Link to={`/services/${srv.slug}`} className="hover:text-[#0B4A99]">
                    {srv.name}
                  </Link>
                </h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{srv.shortDescription}</p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <Link
                  to={`/services/${srv.slug}`}
                  className="text-xs font-semibold text-slate-700 hover:text-[#0B4A99] inline-flex items-center gap-1"
                >
                  <span>Details</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to={`/request-quote?service=${encodeURIComponent(srv.name)}`}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-[#D6231F] rounded hover:bg-[#B11B18] whitespace-nowrap"
                >
                  Request a Quote
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function ServiceDetailPage() {
  const { slug } = useParams();
  const { data } = useApp();
  const service = data.services.find((s) => s.slug === slug);

  if (!service) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <h1 className="text-2xl font-bold font-display">Service not found</h1>
        <Link to="/services" className="mt-4 inline-block text-sm font-semibold text-[#0B4A99] underline">
          Return to all printing services
        </Link>
      </div>
    );
  }

  const related = data.services.filter(
    (s) => s.slug !== service.slug && (service.relatedSlugs.includes(s.slug) || s.category === service.category)
  ).slice(0, 3);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead title={service.seoTitle} description={service.metaDescription} />
      <Breadcrumbs items={[{ label: 'Services', to: '/services' }, { label: service.name }]} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5">
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <PrintSpecimenVisual
              imageUrl={service.mainImage}
              title={service.name}
              category={service.category}
              subtitle="Custom Quoted · Individual & Bulk"
              aspect="4/3"
            />
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="text-xs font-semibold text-[#0B4A99]">{service.category}</div>
          <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold text-slate-950 font-display">
            {service.name}
          </h1>
          <p className="mt-4 text-base text-slate-600 leading-relaxed">{service.description}</p>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="border border-slate-200 rounded-lg p-5">
              <h2 className="text-sm font-bold text-slate-900 font-display">Key Print Specifications</h2>
              <ul className="mt-3 space-y-2.5 text-sm text-slate-700">
                {service.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#0B4A99] mt-0.5 shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="border border-slate-200 rounded-lg p-5">
              <h2 className="text-sm font-bold text-slate-900 font-display">Typical Applications</h2>
              <ul className="mt-3 space-y-2.5 text-sm text-slate-700">
                {service.applications.map((a) => (
                  <li key={a} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-[#D6231F] mt-2 shrink-0" />
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-8 p-5 bg-[#F8F9FB] border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-sm font-bold text-slate-950">Custom Pricing by Specification</div>
              <p className="text-xs text-slate-600 mt-1">
                Share your quantity, dimensions, and artwork for an accurate quotation with GST invoice.
              </p>
            </div>
            <Link
              to={`/request-quote?service=${encodeURIComponent(service.name)}`}
              className="px-5 py-3 text-sm font-semibold text-white bg-[#D6231F] rounded-md hover:bg-[#B11B18] whitespace-nowrap text-center"
            >
              Request a Quote
            </Link>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <div className="mt-14 pt-10 border-t border-slate-200">
          <h2 className="text-xl font-bold text-slate-950 font-display">Related Printing Services</h2>
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            {related.map((r) => (
              <Link
                key={r.id}
                to={`/services/${r.slug}`}
                className="border border-slate-200 rounded-lg p-5 hover:border-[#0B4A99]/50 transition-colors"
              >
                <div className="text-xs text-slate-500">{r.category}</div>
                <div className="mt-1 font-bold text-slate-950 font-display">{r.name}</div>
                <p className="mt-2 text-sm text-slate-600 line-clamp-2">{r.shortDescription}</p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function ProductsPage() {
  const { data } = useApp();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const categories = ['All', ...Array.from(new Set(data.physicalProducts.map((p) => p.category)))];
  const filtered = data.physicalProducts.filter(
    (p) => selectedCategory === 'All' || p.category === selectedCategory
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead
        title="Physical Print Products Catalogue | Lakshmi Printers Medchal"
        description="Browse custom visiting cards, PVC ID cards, GST bill books, corporate brochures, industrial labels, and branded merchandise. Request a custom quote."
      />
      <Breadcrumbs items={[{ label: 'Physical Products' }]} />

      <div className="max-w-2xl pb-8 border-b border-slate-200">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950 font-display">
          Physical Print Products
        </h1>
        <p className="mt-3 text-slate-600">
          Explore paper stocks, sizes, finishes, and customization capabilities. Physical printing products do not list fixed prices — submit a quick quote request for exact rates.
        </p>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors ${
              selectedCategory === cat ? 'bg-[#0B4A99] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
        {filtered.map((prod) => (
          <article key={prod.id} className="border border-slate-200 rounded-lg overflow-hidden bg-white flex flex-col">
            <PrintSpecimenVisual
              imageUrl={prod.mainImage}
              title={prod.name}
              category={prod.category}
              subtitle={prod.sizes[0]}
              variant="physical"
            />
            <div className="p-5 flex-1 flex flex-col justify-between">
              <div>
                <div className="text-xs text-slate-500">{prod.category}</div>
                <h2 className="mt-1 text-lg font-bold text-slate-950 font-display">
                  <Link to={`/products/${prod.slug}`} className="hover:text-[#0B4A99]">
                    {prod.name}
                  </Link>
                </h2>
                <p className="mt-2 text-sm text-slate-600">{prod.description}</p>
                <div className="mt-4 space-y-1 text-xs text-slate-600">
                  <div><strong className="text-slate-900">Materials:</strong> {prod.materials.join(', ')}</div>
                  <div><strong className="text-slate-900">Sizes:</strong> {prod.sizes.join(', ')}</div>
                </div>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <Link to={`/products/${prod.slug}`} className="text-xs font-semibold text-slate-700 hover:text-[#0B4A99]">
                  Full Specifications
                </Link>
                <Link
                  to={`/request-quote?product=${encodeURIComponent(prod.name)}`}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-[#D6231F] rounded hover:bg-[#B11B18] whitespace-nowrap"
                >
                  Request a Quote
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function ProductDetailPage() {
  const { slug } = useParams();
  const { data } = useApp();
  const product = data.physicalProducts.find((p) => p.slug === slug);

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <h1 className="text-2xl font-bold font-display">Product not found</h1>
        <Link to="/products" className="mt-4 inline-block text-sm font-semibold text-[#0B4A99] underline">
          Return to Physical Products
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead
        title={`${product.name} | Lakshmi Printers Medchal`}
        description={product.description}
      />
      <Breadcrumbs items={[{ label: 'Physical Products', to: '/products' }, { label: product.name }]} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5">
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <PrintSpecimenVisual
              imageUrl={product.mainImage}
              title={product.name}
              category={product.category}
              subtitle={product.materials[0]}
              variant="physical"
            />
          </div>
        </div>
        <div className="lg:col-span-7">
          <div className="text-xs font-semibold text-[#0B4A99]">{product.category}</div>
          <h1 className="mt-2 text-3xl font-extrabold text-slate-950 font-display">{product.name}</h1>
          <p className="mt-4 text-slate-600 leading-relaxed">{product.description}</p>

          <dl className="mt-8 border-t border-slate-200 divide-y divide-slate-200 text-sm">
            <div className="py-3.5 grid grid-cols-3 gap-4">
              <dt className="font-semibold text-slate-900">Available Materials</dt>
              <dd className="col-span-2 text-slate-700">{product.materials.join(' · ')}</dd>
            </div>
            <div className="py-3.5 grid grid-cols-3 gap-4">
              <dt className="font-semibold text-slate-900">Sizes &amp; Formats</dt>
              <dd className="col-span-2 text-slate-700">{product.sizes.join(' · ')}</dd>
            </div>
            <div className="py-3.5 grid grid-cols-3 gap-4">
              <dt className="font-semibold text-slate-900">Finishing Options</dt>
              <dd className="col-span-2 text-slate-700">{product.finishes.join(' · ')}</dd>
            </div>
            <div className="py-3.5 grid grid-cols-3 gap-4">
              <dt className="font-semibold text-slate-900">Customizations</dt>
              <dd className="col-span-2 text-slate-700">{product.customizations.join(' · ')}</dd>
            </div>
            {product.minOrderNote && (
              <div className="py-3.5 grid grid-cols-3 gap-4">
                <dt className="font-semibold text-slate-900">Order Volume</dt>
                <dd className="col-span-2 text-slate-700">{product.minOrderNote}</dd>
              </div>
            )}
          </dl>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              to={`/request-quote?product=${encodeURIComponent(product.name)}`}
              className="px-6 py-3.5 text-sm font-semibold text-white bg-[#D6231F] rounded-md hover:bg-[#B11B18]"
            >
              Request a Quote for This Product
            </Link>
            <Link
              to="/appointments"
              className="px-5 py-3.5 text-sm font-semibold text-slate-800 border border-slate-300 rounded-md hover:bg-slate-50"
            >
              Inspect Paper Samples in Medchal
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
