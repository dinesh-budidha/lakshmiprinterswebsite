import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Download, ChevronDown, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SeoHead } from '../components/SeoHead';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { FAQ_ITEMS } from '../data/seedData';
import { isSafeHref } from '../lib/security';
import { NotFoundPage } from './NotFoundPage';

export function DownloadsPage() {
  const { category } = useParams();
  const { data, refreshData } = useApp();
  const [search, setSearch] = useState('');
  const activeSlug = category || 'all';

  const files = data.downloadFiles.filter((f) => {
    const matchCat = activeSlug === 'all' || f.categorySlug === activeSlug;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q || f.title.toLowerCase().includes(q) || f.description.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead
        title="Free Printing Resources & Downloads | Lakshmi Printers"
        description="Download free company profiles, CMYK bleed templates, paper GSM reference charts, and order specification sheets from Lakshmi Printers — no registration required."
      />
      <Breadcrumbs items={[{ label: 'Free Downloads' }]} />

      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-slate-200">
        <div className="max-w-2xl">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950 font-display">
            Free Downloads Library
          </h1>
          <p className="mt-3 text-slate-600">
            Complimentary print specifications, bleed guides, company profiles, and reference documents. Free to download without registration. Looking for editable premium templates?{' '}
            <Link to="/store" className="font-semibold text-[#0B4A99] underline">
              Visit the Digital Store
            </Link>
            .
          </p>
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search free resources..."
          aria-label="Search free downloads"
          className="w-full lg:w-72 px-3.5 py-2.5 text-sm border border-slate-300 rounded-md"
        />
      </div>

      {/* Category Links */}
      <div className="mt-6 flex flex-wrap gap-2">
        <Link
          to="/downloads"
          className={`px-3.5 py-2 text-xs font-semibold rounded-md ${
            activeSlug === 'all' ? 'bg-[#0B4A99] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          All Resources
        </Link>
        {data.downloadCategories.map((c) => (
          <Link
            key={c.id}
            to={`/downloads/${c.slug}`}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md ${
              activeSlug === c.slug ? 'bg-[#0B4A99] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {c.name}
          </Link>
        ))}
      </div>

      {files.length === 0 ? (
        <div className="mt-8 p-8 border border-slate-200 rounded-lg bg-[#F8F9FB] text-sm text-slate-600">
          No public downloads are currently listed in this category.
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {files.map((file) => (
            <article key={file.id} className="border border-slate-200 rounded-lg p-6 bg-white flex flex-col justify-between">
              <div>
                <div className="text-xs font-mono text-slate-500">
                  {file.format} · {file.sizeLabel} · Free Public Resource
                </div>
                <h2 className="mt-2 text-lg font-bold text-slate-950 font-display">{file.title}</h2>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{file.description}</p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500 tabular-nums">{file.downloadCount} downloads</span>
                <a
                  href={file.fileUrl}
                  download
                  onClick={() => window.setTimeout(() => refreshData(), 1000)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B4A99] rounded hover:bg-[#1A1A5E]"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function BlogPage() {
  const { data } = useApp();
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead
        title="Printing Blog & Local Pre-Press Guides | Lakshmi Printers Medchal"
        description="Practical guides on CMYK pre-press preparation, commercial offset printing, and industrial print procurement across Medchal and Hyderabad."
      />
      <Breadcrumbs items={[{ label: 'Blog' }]} />
      <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950 font-display">
        Print Guides &amp; Articles
      </h1>
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-8">
        {data.blogPosts.map((post) => (
          <article key={post.id} className="border border-slate-200 rounded-lg p-6 bg-white flex flex-col justify-between">
            <div>
              <div className="text-xs text-slate-500">
                {post.category} · {new Date(post.publishedAt).toLocaleDateString('en-IN')} · {post.author}
              </div>
              <h2 className="mt-2 text-xl font-bold text-slate-950 font-display">
                <Link to={`/blog/${post.slug}`} className="hover:text-[#0B4A99]">{post.title}</Link>
              </h2>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">{post.excerpt}</p>
            </div>
            <div className="mt-5 pt-4 border-t border-slate-100">
              <Link to={`/blog/${post.slug}`} className="text-xs font-semibold text-[#D6231F] inline-flex items-center gap-1">
                <span>Read Article</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function BlogDetailPage() {
  const { slug } = useParams();
  const { data } = useApp();
  const post = data.blogPosts.find((b) => b.slug === slug);

  if (!post) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <h1 className="text-2xl font-bold font-display">Article not found</h1>
        <Link to="/blog" className="mt-4 inline-block text-sm text-[#0B4A99] underline">Back to Blog</Link>
      </div>
    );
  }

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead
        title={post.seoTitle}
        description={post.metaDescription}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: post.title,
          author: { '@type': 'Organization', name: post.author },
          datePublished: post.publishedAt,
        }}
      />
      <Breadcrumbs items={[{ label: 'Blog', to: '/blog' }, { label: post.title }]} />
      <div className="text-xs text-slate-500">
        {post.category} · {new Date(post.publishedAt).toLocaleDateString('en-IN')} · {post.author}
      </div>
      <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold text-slate-950 font-display">{post.title}</h1>
      <div className="mt-8 space-y-4 text-slate-700 leading-relaxed whitespace-pre-line">{post.content}</div>
    </article>
  );
}

export function FaqPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead
        title="Frequently Asked Questions | Lakshmi Printers Medchal"
        description="Answers to common questions about custom printing quotes, artwork formats, GST tax invoices, digital downloads, and working hours."
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: FAQ_ITEMS.map((item) => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: { '@type': 'Answer', text: item.a },
          })),
        }}
      />
      <Breadcrumbs items={[{ label: 'FAQ' }]} />
      <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950 font-display">
        Frequently Asked Questions
      </h1>

      <div className="mt-8 divide-y divide-slate-200 border-t border-b border-slate-200">
        {FAQ_ITEMS.map((item, idx) => (
          <div key={item.q} className="py-4">
            <button
              type="button"
              aria-expanded={openIdx === idx}
              onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
              className="w-full flex items-center justify-between gap-4 text-left py-1"
            >
              <span className="text-base font-semibold text-slate-950 font-display">{item.q}</span>
              <ChevronDown
                className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                  openIdx === idx ? 'rotate-180' : ''
                }`}
              />
            </button>
            {openIdx === idx && (
              <p className="mt-3 text-sm text-slate-600 leading-relaxed pr-8">{item.a}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function PromoBrandPage({ slug }: { slug: '/dg-computers' | '/snatak-dev' }) {
  const { data } = useApp();
  const page = data.pages.find((p) => p.slug === slug);
  const isDg = slug === '/dg-computers';

  const sections = (page?.sections || []).filter((s) => s.enabled).sort((a, b) => a.order - b.order);

  return (
    <div>
      <SeoHead
        title={page?.seoTitle || (isDg ? 'DG Computers – A Complete Solution' : 'snãtak.dev – Technology Startup')}
        description={page?.metaDescription || ''}
      />
      <section className={isDg ? 'bg-[#0F2749] text-white' : 'bg-slate-950 text-white'}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20">
          <div className="text-xs font-mono text-slate-300">
            {isDg ? 'DG COMPUTERS · A COMPLETE SOLUTION' : 'SNÃTAK.DEV · TECHNOLOGY & SOFTWARE ENGINEERING'}
          </div>
          <h1 className="mt-3 text-3xl sm:text-5xl font-extrabold font-display">
            {sections[0]?.heading || (isDg ? 'DG Computers' : 'snãtak.dev')}
          </h1>
          <p className="mt-4 text-lg text-slate-300 max-w-3xl leading-relaxed">
            {sections[0]?.subheading}
          </p>
          <div className="mt-8">
            <Link
              to={sections[0]?.ctaLink && isSafeHref(sections[0].ctaLink) ? sections[0].ctaLink : '/contact'}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#D6231F] rounded-md hover:bg-[#B11B18]"
            >
              <span>{sections[0]?.ctaLabel || 'Get in Touch'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-12">
        {sections.slice(1).map((sec) => (
          <section key={sec.id}>
            <h2 className="text-2xl font-bold text-slate-950 font-display">{sec.heading}</h2>
            {sec.body && <p className="mt-3 text-slate-600 max-w-3xl">{sec.body}</p>}
            {sec.items && sec.items.length > 0 && (
              <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {sec.items.map((item) => (
                  <div key={item.title} className="border border-slate-200 rounded-lg p-6 bg-white">
                    <h3 className="text-base font-bold text-slate-950 font-display">{item.title}</h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.description}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

export function LegalPolicyPage({ type }: { type: 'privacy' | 'terms' | 'refund' | 'shipping' }) {
  const { data } = useApp();
  const { settings } = data;
  const titles = {
    privacy: 'Privacy Policy',
    terms: 'Terms & Conditions',
    refund: 'Refund & Cancellation Policy',
    shipping: 'Shipping & Digital Delivery Policy',
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <SeoHead title={`${titles[type]} | ${settings.businessName}`} description={`${titles[type]} for ${settings.businessName}, Medchal, Telangana.`} />
      <Breadcrumbs items={[{ label: titles[type] }]} />
      <h1 className="text-3xl font-extrabold text-slate-950 font-display">{titles[type]}</h1>
      <div className="mt-6 space-y-4 text-sm text-slate-700 leading-relaxed">
        <p>
          Effective for <strong>{settings.businessName}</strong> (GSTIN: {settings.gstin}), located at {settings.address}.
        </p>
        {type === 'privacy' && (
          <>
            <p>We collect only the customer contact, billing, artwork, and communication consent information necessary to process printing quotations, digital product orders, GST tax invoices, and appointments.</p>
            <p>Customer profiles, orders, invoices, and uploaded artwork are strictly isolated to the account owner and authorized administrator. We never sell customer data or message customers via WhatsApp without documented opt-in consent.</p>
            <p>
              Our interactive studio locator, driving route planner, and address autocomplete features use Google Maps Platform services. By using map and address search features on this site, you agree to be bound by the{' '}
              <a
                href="https://policies.google.com/privacy?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0B4A99] underline"
              >
                Google Privacy Policy
              </a>
              .
            </p>
          </>
        )}
        {type === 'terms' && (
          <>
            <p>Physical printing orders are governed by the approved quotation, artwork proof, and payment terms. Interest rate at 24% per annum applies on overdue B2B credit deliveries after 30 days as stated on our official Tax Invoice. All disputes are subject to Hyderabad Jurisdiction.</p>
            <p>Digital products purchased from our marketplace grant a commercial print license to the verified buyer and may not be redistributed or resold as stock files.</p>
            <p>
              This website integrates Google Maps features and content. Use of interactive maps, route directions, and address autocomplete is subject to the{' '}
              <a
                href="https://maps.google.com/help/terms_maps/?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0B4A99] underline"
              >
                Google Maps/Google Earth Additional Terms of Service
              </a>{' '}
              and the{' '}
              <a
                href="https://policies.google.com/privacy?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0B4A99] underline"
              >
                Google Privacy Policy
              </a>
              .
            </p>
          </>
        )}
        {type === 'refund' && (
          <>
            <p>Goods once printed or sold cannot be taken back unless there is a verified manufacturing or print defect attributable to Lakshmi Printers.</p>
            <p>Digital design templates are delivered instantaneously upon payment verification; refunds apply only if a duplicate payment occurred or a file defect cannot be resolved by our studio team. Contact {settings.email} or +91 {settings.phone}.</p>
          </>
        )}
        {type === 'shipping' && (
          <>
            <p>Digital marketplace purchases unlock automatically inside your Customer Account Dashboard via secure, time-limited download links immediately after Razorpay payment verification.</p>
            <p>Physical printing orders can be collected from our Medchal Checkpost studio (8:30 AM – 10:00 PM) or dispatched via agreed local transport/courier across Hyderabad, Medchal-Malkajgiri, Medak, and other locations.</p>
          </>
        )}
      </div>
    </div>
  );
}

export function CustomCmsPage() {
  const { slug } = useParams();
  const { data } = useApp();
  const page = data.pages.find((p) => p.slug === `/${slug}` || p.slug === slug);

  if (!page) {
    return <NotFoundPage />;
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-12">
      <SeoHead title={page.seoTitle || page.title} description={page.metaDescription || ''} />
      <Breadcrumbs items={[{ label: page.title }]} />
      {page.sections
        .filter((s) => s.enabled)
        .sort((a, b) => a.order - b.order)
        .map((sec) => (
          <section key={sec.id} className="border-b border-slate-200 pb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 font-display">{sec.heading}</h2>
            {sec.subheading && <p className="mt-2 text-slate-600">{sec.subheading}</p>}
            {sec.body && <p className="mt-4 text-slate-700 leading-relaxed whitespace-pre-line">{sec.body}</p>}
          </section>
        ))}
    </div>
  );
}
