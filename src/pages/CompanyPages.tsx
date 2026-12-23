import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Star, Building2, CheckCircle2, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';

export function AboutPage() {
  const { data } = useApp();
  const { settings } = data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead
        title="About Lakshmi Printers | Multi-Colour Printing in Medchal, Telangana"
        description="Learn about Lakshmi Printers, founded by Budidha Ashok Goud in Medchal, Telangana. Serving commercial, institutional, and industrial printing needs."
      />
      <Breadcrumbs items={[{ label: 'About Us' }]} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-12 border-b border-slate-200">
        <div className="lg:col-span-7">
          <div className="text-xs font-semibold text-[#0B4A99]">
            Sole Proprietorship · GSTIN {settings.gstin}
          </div>
          <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold text-slate-950 font-display">
            About Lakshmi Printers
          </h1>
          <p className="mt-4 text-base text-slate-600 leading-relaxed">
            Lakshmi Printers is a dedicated multi-colour designing, printing, branding, and promotional solutions provider located at Medchal Checkpost, Kistapur Road, Near NH-44, Telangana. We serve individuals, schools, colleges, manufacturing units, factories, hospitals, clinics, corporate businesses, government offices, and event organizers.
          </p>
          <p className="mt-4 text-base text-slate-600 leading-relaxed">
            Whether a business needs an urgent batch of executive visiting cards, a factory requires recurring industrial labels and GST delivery challan books, or an institution needs thousands of student PVC ID cards, we deliver calibrated colour reproduction and reliable turnaround seven days a week.
          </p>
        </div>
        <div className="lg:col-span-5">
          <div className="border border-slate-200 rounded-lg p-5 bg-[#F8F9FB]">
            <img
              src={settings.visitingCardUrl}
              alt="Lakshmi Printers Official Visiting Card"
              referrerPolicy="no-referrer"
              className="w-full rounded border border-slate-200 bg-white"
            />
            <div className="mt-4 text-sm">
              <div className="font-bold text-slate-950 font-display">{settings.proprietor}</div>
              <div className="text-xs text-slate-600">Founder &amp; Proprietor, {settings.businessName}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="py-12 grid grid-cols-1 md:grid-cols-3 gap-8 border-b border-slate-200">
        <div>
          <h2 className="text-lg font-bold text-[#1A1A5E] font-display">Our Vision</h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            To serve as the most dependable commercial, institutional, and industrial printing headquarters for Medchal, Hyderabad, and surrounding Telangana districts.
          </p>
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#1A1A5E] font-display">Our Mission</h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Deliver crisp CMYK multi-colour fidelity, transparent GST-compliant quotations, flexible short-run and bulk capacity, and attentive customer support every single day.
          </p>
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#1A1A5E] font-display">Core Values</h2>
          <ul className="mt-2 space-y-1.5 text-sm text-slate-600">
            <li>· Print precision &amp; pre-press inspection</li>
            <li>· Honest schedules &amp; accountable fulfilment</li>
            <li>· Respect for client brand colour standards</li>
            <li>· Equal care for individual &amp; bulk orders</li>
          </ul>
        </div>
      </div>

      <div className="py-12 grid grid-cols-1 md:grid-cols-2 gap-10">
        <div>
          <h2 className="text-xl font-bold text-slate-950 font-display">Founder &amp; Proprietor</h2>
          <div className="mt-4 border border-slate-200 rounded-lg p-6">
            <div className="text-lg font-bold text-slate-950 font-display">{settings.proprietor}</div>
            <div className="text-xs font-semibold text-[#D6231F] mt-0.5">Founder &amp; Proprietor</div>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Leading Lakshmi Printers in Medchal with hands-on oversight of pre-press workflows, offset &amp; digital print quality, corporate procurement quotations, and institutional partnerships.
            </p>
            <div className="mt-4 flex flex-wrap gap-4 text-xs font-mono text-slate-700">
              <span>Phone: +91 {settings.phone}</span>
              <span>Email: {settings.email}</span>
            </div>
          </div>
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-950 font-display">Geographic Coverage</h2>
          <p className="mt-4 text-sm text-slate-600 leading-relaxed">
            Primary walk-in and delivery coverage spans Medchal, Medchal-Malkajgiri, Hyderabad, and selected industrial and institutional locations in Medak district. Orders from other cities are accepted via phone, WhatsApp, email, and online quote requests.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/team" className="px-4 py-2.5 text-sm font-semibold text-[#0B4A99] border border-[#0B4A99] rounded-md hover:bg-[#0B4A99] hover:text-white transition-colors">
              Meet Our Team
            </Link>
            <Link to="/request-quote" className="px-4 py-2.5 text-sm font-semibold text-white bg-[#D6231F] rounded-md hover:bg-[#B11B18]">
              Request a Quote
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TeamPage() {
  const { data } = useApp();
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead
        title="Leadership & Team | Lakshmi Printers Medchal"
        description="Meet Founder & Proprietor Budidha Ashok Goud and the printing specialists at Lakshmi Printers, Medchal."
      />
      <Breadcrumbs items={[{ label: 'Leadership & Team' }]} />
      <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950 font-display">
        Leadership &amp; Team
      </h1>
      <p className="mt-3 text-slate-600 max-w-2xl">
        Lakshmi Printers is led by Founder &amp; Proprietor Budidha Ashok Goud. Additional team profiles are maintained directly through our administrative directory.
      </p>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
        {data.employees.map((emp) => (
          <article key={emp.id} className="border border-slate-200 rounded-lg p-6 bg-white flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-4">
                {emp.photoUrl ? (
                  <img
                    src={emp.photoUrl}
                    alt={emp.name}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-md object-cover border border-slate-200"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-md bg-[#1A1A5E] text-white font-display font-bold text-xl flex items-center justify-center shrink-0">
                    {emp.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
                  </div>
                )}
                <div>
                  <h2 className="text-lg font-bold text-slate-950 font-display">{emp.name}</h2>
                  <div className="text-xs font-semibold text-[#D6231F]">{emp.designation}</div>
                  <div className="text-xs text-slate-500">{emp.department}</div>
                </div>
              </div>
              <p className="mt-4 text-sm text-slate-600 leading-relaxed">{emp.biography}</p>
              {emp.skills.length > 0 && (
                <div className="mt-4 text-xs text-slate-600">
                  <strong className="text-slate-900">Focus:</strong> {emp.skills.join(' · ')}
                </div>
              )}
            </div>
            {(emp.contactEmail || emp.contactPhone) && (
              <div className="mt-5 pt-4 border-t border-slate-100 text-xs font-mono text-slate-600 space-y-1">
                {emp.contactPhone && <div>Tel: {emp.contactPhone}</div>}
                {emp.contactEmail && <div>{emp.contactEmail}</div>}
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}

export function IndustriesPage() {
  const { data } = useApp();
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead
        title="Industries We Serve | Lakshmi Printers Medchal & Hyderabad"
        description="Dedicated printing solutions for manufacturing, factories, automobile, schools, colleges, healthcare, hospitals, government offices, corporate, retail, and events."
      />
      <Breadcrumbs items={[{ label: 'Industries We Serve' }]} />
      <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950 font-display">
        Industries &amp; Institutions We Serve
      </h1>
      <p className="mt-3 text-slate-600 max-w-2xl">
        Tailored commercial and industrial printing workflows engineered for the documentation, branding, and signage demands of 12 key sectors.
      </p>

      <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {data.industries.map((ind) => (
          <article key={ind.id} className="border border-slate-200 rounded-lg p-6 bg-white flex flex-col justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#1A1A5E] font-display">{ind.name}</h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{ind.description}</p>
              <div className="mt-4 text-xs text-slate-500">
                Common Supply: <span className="text-slate-800 font-medium">{ind.commonPrintItems.join(' · ')}</span>
              </div>
            </div>
            <div className="mt-5 pt-4 border-t border-slate-100">
              <Link
                to={`/request-quote?product=${encodeURIComponent(`${ind.name} Printing Package`)}`}
                className="text-xs font-semibold text-[#D6231F] hover:underline inline-flex items-center gap-1"
              >
                <span>Request Industry Quotation</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function ClientsPage() {
  const { data } = useApp();
  const [industry, setIndustry] = useState('All');
  const industries = ['All', ...data.industries.map((i) => i.name)];
  const filtered = data.clients.filter((c) => industry === 'All' || c.industry === industry);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead
        title="Our Clients | Lakshmi Printers Medchal & Hyderabad"
        description="Organizations, institutions, and factories served by Lakshmi Printers across Medchal, Hyderabad, and Telangana."
      />
      <Breadcrumbs items={[{ label: 'Our Clients' }]} />
      <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950 font-display">Our Clients</h1>
      <p className="mt-3 text-slate-600 max-w-2xl">
        We showcase client logos, company profiles, and project case studies strictly with explicit client permission.
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        {industries.map((ind) => (
          <button
            key={ind}
            type="button"
            onClick={() => setIndustry(ind)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
              industry === ind ? 'bg-[#0B4A99] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {ind}
          </button>
        ))}
      </div>

      {filtered.length > 0 ? (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((client) => (
            <Link
              key={client.id}
              to={`/clients/${client.slug}`}
              className="border border-slate-200 rounded-lg p-6 hover:border-[#0B4A99] transition-colors bg-white flex flex-col"
            >
              {client.logoUrl && (
                <div className="mb-4 h-20 w-full rounded-md bg-slate-50 border border-slate-100 flex items-center justify-center p-2 overflow-hidden">
                  <img
                    src={client.logoUrl}
                    alt={`${client.companyName} logo`}
                    className="max-h-full max-w-full object-contain"
                    loading="lazy"
                  />
                </div>
              )}
              <div className="text-xs text-slate-500">{client.industry} · {client.location}</div>
              <h2 className="mt-1 text-lg font-bold text-slate-950 font-display">{client.companyName}</h2>
              <p className="mt-2 text-sm text-slate-600 line-clamp-3">{client.description}</p>
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-8 border border-slate-200 rounded-lg p-8 bg-[#F8F9FB]">
          <Building2 className="w-8 h-8 text-[#0B4A99]" />
          <h2 className="mt-3 text-lg font-bold text-slate-950 font-display">
            Authorized Client Profiles Published Upon Permission
          </h2>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl">
            Lakshmi Printers serves manufacturing plants, educational institutions, hospitals, government departments, and commercial enterprises across Medchal-Malkajgiri, Hyderabad, and Medak. We never invent or display unauthorized partner logos.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/request-quote" className="px-4 py-2.5 text-sm font-semibold text-white bg-[#D6231F] rounded-md">
              Request Corporate Vendor Quote
            </Link>
            <Link to="/downloads/company-profiles" className="px-4 py-2.5 text-sm font-semibold text-[#0B4A99] border border-[#0B4A99] rounded-md">
              Download Company Profile
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export function ClientDetailPage() {
  const { slug } = useParams();
  const { data } = useApp();
  const client = data.clients.find((c) => c.slug === slug);

  if (!client) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <h1 className="text-2xl font-bold font-display">Client profile not found</h1>
        <Link to="/clients" className="mt-4 inline-block text-sm text-[#0B4A99] underline">
          Return to Our Clients
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead title={`${client.companyName} – Client Profile | Lakshmi Printers`} description={client.description} />
      <Breadcrumbs items={[{ label: 'Our Clients', to: '/clients' }, { label: client.companyName }]} />
      <div className="flex flex-col sm:flex-row sm:items-center gap-6">
        {client.logoUrl && (
          <div className="h-24 w-48 shrink-0 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center p-3 overflow-hidden">
            <img
              src={client.logoUrl}
              alt={`${client.companyName} logo`}
              className="max-h-full max-w-full object-contain"
            />
          </div>
        )}
        <div>
          <div className="text-xs font-semibold text-[#0B4A99]">{client.industry} · {client.location}</div>
          <h1 className="mt-2 text-3xl font-extrabold text-slate-950 font-display">{client.companyName}</h1>
        </div>
      </div>
      <p className="mt-4 text-slate-600 leading-relaxed">{client.description}</p>
      {client.partnershipDescription && (
        <div className="mt-6 p-5 bg-[#F8F9FB] border border-slate-200 rounded-lg text-sm text-slate-700">
          {client.partnershipDescription}
        </div>
      )}
      {client.servicesSupplied.length > 0 && (
        <div className="mt-6">
          <h2 className="text-sm font-bold text-slate-900">Services Supplied</h2>
          <p className="mt-1 text-sm text-slate-600">{client.servicesSupplied.join(' · ')}</p>
        </div>
      )}
    </div>
  );
}

export function PortfolioPage() {
  const { data } = useApp();
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead
        title="Printing Portfolio & Case Studies | Lakshmi Printers"
        description="Selected printing, signage, stationery, and branding work delivered by Lakshmi Printers, Medchal."
      />
      <Breadcrumbs items={[{ label: 'Portfolio' }]} />
      <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950 font-display">Portfolio</h1>
      <p className="mt-3 text-slate-600 max-w-2xl">
        Documented commercial and institutional print deliveries curated directly by the Lakshmi Printers team.
      </p>

      {data.portfolioProjects.length > 0 ? (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {data.portfolioProjects.map((proj) => (
            <article key={proj.id} className="border border-slate-200 rounded-lg p-6 bg-white">
              <div className="text-xs text-slate-500">{proj.category} · {proj.completionDate}</div>
              <h2 className="mt-1.5 text-lg font-bold text-slate-950 font-display">{proj.title}</h2>
              {proj.clientName && <div className="text-xs text-[#0B4A99] mt-1">Client: {proj.clientName}</div>}
              <p className="mt-3 text-sm text-slate-600">{proj.description}</p>
              <div className="mt-4 text-xs text-slate-500">
                Supplied: {proj.servicesSupplied.join(' · ')}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-8 border border-slate-200 rounded-lg p-8 bg-[#F8F9FB]">
          <h2 className="text-lg font-bold text-slate-950 font-display">Project Case Studies Managed by Admin</h2>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl">
            Visit our Medchal studio to inspect physical paper stock swatches, lamination samples, PVC ID cards, and offset press proofs, or explore our visual gallery.
          </p>
          <div className="mt-5 flex gap-3">
            <Link to="/gallery" className="px-4 py-2.5 text-sm font-semibold text-[#0B4A99] border border-[#0B4A99] rounded-md">
              Open Visual Gallery
            </Link>
            <Link to="/appointments" className="px-4 py-2.5 text-sm font-semibold text-white bg-[#D6231F] rounded-md">
              Book Studio Sample Review
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export function GalleryPage() {
  const { data } = useApp();
  const [cat, setCat] = useState('all');
  const filtered = data.galleryImages.filter((g) => cat === 'all' || g.categorySlug === cat);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead
        title="Gallery | Lakshmi Printers Medchal"
        description="Official brand assets, print specimens, and uploaded studio photographs from Lakshmi Printers."
      />
      <Breadcrumbs items={[{ label: 'Gallery' }]} />
      <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950 font-display">Gallery</h1>

      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCat('all')}
          className={`px-3.5 py-2 text-xs font-semibold rounded-md ${
            cat === 'all' ? 'bg-[#0B4A99] text-white' : 'bg-slate-100 text-slate-700'
          }`}
        >
          All Categories
        </button>
        {data.galleryCategories.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCat(c.slug)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md ${
              cat === c.slug ? 'bg-[#0B4A99] text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((img) => (
          <figure key={img.id} className="border border-slate-200 rounded-lg overflow-hidden bg-white">
            <div className="aspect-[4/3] bg-slate-50 flex items-center justify-center p-4 overflow-hidden">
              <img
                src={img.imageUrl}
                alt={img.title}
                referrerPolicy="no-referrer"
                className="max-h-full max-w-full object-contain"
              />
            </div>
            <figcaption className="p-4 border-t border-slate-100">
              <div className="text-sm font-bold text-slate-950 font-display">{img.title}</div>
              <p className="mt-1 text-xs text-slate-600">{img.description}</p>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

export function ReviewsPage() {
  const { data, showToast } = useApp();
  const [customerName, setCustomerName] = useState('');
  const [company, setCompany] = useState('');
  const [rating, setRating] = useState(5);
  const [review, setReview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerName, company, rating, review }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Could not submit review.');
      } else {
        setSubmitted(true);
        setCustomerName('');
        setCompany('');
        setReview('');
        showToast('Thank you! Your review has been submitted for moderation.');
      }
    } catch {
      setError('Network error submitting review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead
        title="Customer Reviews | Lakshmi Printers Medchal"
        description="Read approved client reviews and submit your honest feedback for Lakshmi Printers."
      />
      <Breadcrumbs items={[{ label: 'Customer Reviews' }]} />
      <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950 font-display">Customer Reviews</h1>
      <p className="mt-3 text-slate-600 max-w-2xl">
        Lakshmi Printers never fabricates ratings or testimonials. Only genuine customer submissions approved by our team appear publicly.
      </p>

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-5">
          {data.reviews.length > 0 ? (
            data.reviews.map((rev) => (
              <article key={rev.id} className="border border-slate-200 rounded-lg p-6 bg-white">
                <div className="flex items-center gap-1 text-amber-500">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} className="w-4 h-4 fill-current" />
                  ))}
                </div>
                <p className="mt-3 text-slate-700 leading-relaxed">“{rev.review}”</p>
                <div className="mt-4 text-xs text-slate-500">
                  <strong className="text-slate-900">{rev.customerName}</strong>
                  {rev.company ? ` · ${rev.company}` : ''}
                  {rev.verifiedPurchase ? ' · Verified Purchase' : ''}
                </div>
              </article>
            ))
          ) : (
            <div className="border border-slate-200 rounded-lg p-8 bg-[#F8F9FB] text-sm text-slate-600">
              No public customer reviews have been published yet. Be the first to share your experience with Lakshmi Printers using the form alongside.
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <div className="border border-slate-200 rounded-lg p-6 bg-white">
            <h2 className="text-lg font-bold text-slate-950 font-display">Submit Your Review</h2>
            {submitted ? (
              <div className="mt-4 p-4 bg-emerald-50 border border-emerald-200 rounded-md text-sm text-emerald-900 flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Review submitted for moderation</div>
                  <p className="mt-1 text-xs">Once verified by our administrator, it will appear on this page.</p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                <div>
                  <label htmlFor="rev-name" className="block text-xs font-semibold text-slate-700">
                    Your Name *
                  </label>
                  <input
                    id="rev-name"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="rev-company" className="block text-xs font-semibold text-slate-700">
                    Company / Institution (Optional)
                  </label>
                  <input
                    id="rev-company"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="rev-rating" className="block text-xs font-semibold text-slate-700">
                    Rating *
                  </label>
                  <select
                    id="rev-rating"
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  >
                    <option value={5}>5 Stars — Excellent</option>
                    <option value={4}>4 Stars — Very Good</option>
                    <option value={3}>3 Stars — Good</option>
                    <option value={2}>2 Stars — Fair</option>
                    <option value={1}>1 Star — Needs Improvement</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="rev-text" className="block text-xs font-semibold text-slate-700">
                    Your Experience *
                  </label>
                  <textarea
                    id="rev-text"
                    required
                    minLength={10}
                    rows={4}
                    value={review}
                    onChange={(e) => setReview(e.target.value)}
                    placeholder="Tell us about your print quality, delivery, or design experience..."
                    className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                {error && <p className="text-xs text-[#D6231F] font-medium">{error}</p>}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-[#D6231F] rounded-md hover:bg-[#B11B18] disabled:opacity-60"
                >
                  {submitting ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
