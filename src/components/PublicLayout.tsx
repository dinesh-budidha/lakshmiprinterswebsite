import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShoppingBag, User, Menu, X, ChevronDown, Phone, Mail, MapPin, Clock } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { data, cartCount, user } = useApp();
  const { settings } = data;
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [companyMenuOpen, setCompanyMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setCompanyMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setCompanyMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCompanyMenuOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* Subtle 3px official CMYK print-registration rule */}
      <div className="h-[3px] w-full cmyk-rule" aria-hidden="true" />

      {/* Strict 3-Zone Top Bar Contract (NO admin links, NO subtitle badges) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6 lg:gap-8">
          {/* Zone 1: Brand Wordmark with Exact Official LP Logo */}
          <Link
            to="/"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#0B4A99] rounded"
          >
            <img
              src={settings.logoUrl}
              alt="Lakshmi Printers LP Logo"
              className="h-9 w-9 object-contain shrink-0"
              referrerPolicy="no-referrer"
            />
            <span className="text-lg font-extrabold tracking-tight text-[#D6231F] font-display">
              LAKSHMI PRINTERS
            </span>
          </Link>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-700"
          >
            <Link
              to="/services"
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                isActive('/services')
                  ? 'border-[#D6231F] text-[#1A1A5E]'
                  : 'border-transparent hover:text-[#1A1A5E] hover:border-slate-300'
              }`}
            >
              Services
            </Link>
            <Link
              to="/products"
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                isActive('/products')
                  ? 'border-[#D6231F] text-[#1A1A5E]'
                  : 'border-transparent hover:text-[#1A1A5E] hover:border-slate-300'
              }`}
            >
              Products
            </Link>
            <Link
              to="/store"
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                isActive('/store')
                  ? 'border-[#D6231F] text-[#1A1A5E]'
                  : 'border-transparent hover:text-[#1A1A5E] hover:border-slate-300'
              }`}
            >
              Digital Store
            </Link>
            <Link
              to="/downloads"
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                isActive('/downloads')
                  ? 'border-[#D6231F] text-[#1A1A5E]'
                  : 'border-transparent hover:text-[#1A1A5E] hover:border-slate-300'
              }`}
            >
              Downloads
            </Link>

            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                aria-expanded={companyMenuOpen}
                aria-controls="company-dropdown-menu"
                onClick={() => setCompanyMenuOpen((v) => !v)}
                className="flex items-center gap-1 whitespace-nowrap shrink-0 py-1 text-slate-700 hover:text-[#1A1A5E] focus-visible:outline-2 focus-visible:outline-[#0B4A99] rounded transition-colors"
              >
                <span>Company</span>
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              </button>
              {companyMenuOpen && (
                <div
                  id="company-dropdown-menu"
                  className="absolute left-0 top-full mt-2 w-64 bg-white border border-slate-200 rounded-lg shadow-lg py-2 z-50 grid grid-cols-1"
                >
                  {[
                    { to: '/about', label: 'About Lakshmi Printers' },
                    { to: '/team', label: 'Leadership & Team' },
                    { to: '/industries', label: 'Industries We Serve' },
                    { to: '/clients', label: 'Our Clients' },
                    { to: '/portfolio', label: 'Portfolio' },
                    { to: '/gallery', label: 'Gallery' },
                    { to: '/reviews', label: 'Customer Reviews' },
                    { to: '/appointments', label: 'Book Appointment' },
                    { to: '/track-order', label: 'Track Order / Quote' },
                    { to: '/blog', label: 'Blog & Print Guides' },
                    { to: '/faq', label: 'FAQ' },
                    { to: '/contact', label: 'Contact & Location' },
                  ].map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      className="px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 hover:text-[#0B4A99] transition-colors"
                    >
                      {item.label}
                    </Link>
                  ))}
                  <div className="my-1 border-t border-slate-100" />
                  <Link
                    to="/dg-computers"
                    className="px-4 py-2 text-sm font-medium text-[#0B4A99] hover:bg-slate-50"
                  >
                    DG Computers
                  </Link>
                  <Link
                    to="/snatak-dev"
                    className="px-4 py-2 text-sm font-medium text-[#1A1A5E] hover:bg-slate-50"
                  >
                    snãtak.dev
                  </Link>
                </div>
              )}
            </div>
          </nav>

          {/* Zone 3: Utility Icons + Single Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/cart"
              aria-label={`Shopping cart (${cartCount} items)`}
              className="relative p-2 text-slate-700 hover:text-[#1A1A5E] rounded-md hover:bg-slate-100 transition-colors"
            >
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D6231F] text-white text-[11px] font-semibold tabular-nums flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>

            <Link
              to={user ? '/account' : '/login'}
              aria-label={user ? 'Customer Account Dashboard' : 'Customer Login'}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-2 text-sm font-medium text-slate-700 hover:text-[#1A1A5E] rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              <User className="w-4 h-4" />
              <span>{user ? 'Account' : 'Login'}</span>
            </Link>

            <Link
              to="/request-quote"
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-[#D6231F] rounded-md hover:bg-[#B11B18] transition-colors whitespace-nowrap shrink-0"
            >
              Request a Quote
            </Link>

            <button
              type="button"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden p-2.5 text-slate-700 hover:bg-slate-100 rounded-md min-w-[44px] min-h-[44px] flex items-center justify-center"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <nav
            aria-label="Mobile Navigation"
            className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 max-h-[80vh] overflow-y-auto"
          >
            <div className="grid grid-cols-2 gap-2 text-sm font-medium">
              {[
                { to: '/', label: 'Home' },
                { to: '/services', label: 'Services' },
                { to: '/products', label: 'Physical Products' },
                { to: '/store', label: 'Digital Store' },
                { to: '/downloads', label: 'Free Downloads' },
                { to: '/industries', label: 'Industries' },
                { to: '/clients', label: 'Clients' },
                { to: '/portfolio', label: 'Portfolio' },
                { to: '/gallery', label: 'Gallery' },
                { to: '/reviews', label: 'Reviews' },
                { to: '/about', label: 'About Us' },
                { to: '/team', label: 'Team' },
                { to: '/appointments', label: 'Appointments' },
                { to: '/track-order', label: 'Track Order' },
                { to: '/blog', label: 'Blog' },
                { to: '/faq', label: 'FAQ' },
                { to: '/contact', label: 'Contact' },
                { to: user ? '/account' : '/login', label: user ? 'My Account' : 'Customer Login' },
                { to: '/dg-computers', label: 'DG Computers' },
                { to: '/snatak-dev', label: 'snãtak.dev' },
              ].map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="px-3 py-2.5 rounded-md text-slate-700 hover:bg-slate-50 hover:text-[#0B4A99] min-h-[44px] flex items-center"
                >
                  {link.label}
                </Link>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-slate-200">
              <Link
                to="/request-quote"
                className="w-full py-3 px-4 text-center block text-sm font-semibold text-white bg-[#D6231F] rounded-md"
              >
                Request a Custom Printing Quote
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Authoritative Corporate Navy Footer (ZERO admin links exposed) */}
      <footer className="bg-[#0B2D5C] text-slate-200 border-t border-[#092347]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
            {/* Column 1: Official Identity */}
            <div>
              <div className="flex items-center gap-3 bg-white rounded-md p-2.5 w-fit">
                <img
                  src={settings.logoUrl}
                  alt="Lakshmi Printers Logo"
                  className="h-9 w-9 object-contain"
                  referrerPolicy="no-referrer"
                />
                <span className="font-display font-extrabold text-[#D6231F] text-base tracking-tight">
                  {settings.businessName}
                </span>
              </div>
              <p className="mt-4 text-sm text-slate-300 leading-relaxed">
                {settings.businessType}. Commercial offset, digital, corporate, and industrial printing solutions serving Medchal, Medchal-Malkajgiri, Hyderabad, and Telangana.
              </p>
              <div className="mt-4 text-xs font-mono text-slate-300 space-y-1">
                <div>GSTIN: {settings.gstin}</div>
                <div>Proprietor: {settings.proprietor}</div>
              </div>
            </div>

            {/* Column 2: Services & Products */}
            <div>
              <h3 className="text-sm font-semibold text-white font-display">Printing &amp; Marketplace</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
                <li><Link to="/services" className="hover:text-white transition-colors">All 33 Printing Services</Link></li>
                <li><Link to="/products" className="hover:text-white transition-colors">Physical Print Products</Link></li>
                <li><Link to="/industries" className="hover:text-white transition-colors">Industries We Serve</Link></li>
                <li><Link to="/store" className="hover:text-white transition-colors">Digital Templates Store</Link></li>
                <li><Link to="/downloads" className="hover:text-white transition-colors">Free Downloads Library</Link></li>
                <li><Link to="/request-quote" className="hover:text-white transition-colors">Request a Quote</Link></li>
                <li><Link to="/appointments" className="hover:text-white transition-colors">Book an Appointment</Link></li>
              </ul>
            </div>

            {/* Column 3: Company & Partner Pages */}
            <div>
              <h3 className="text-sm font-semibold text-white font-display">Company &amp; Policies</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
                <li><Link to="/about" className="hover:text-white transition-colors">About Lakshmi Printers</Link></li>
                <li><Link to="/team" className="hover:text-white transition-colors">Leadership &amp; Team</Link></li>
                <li><Link to="/clients" className="hover:text-white transition-colors">Our Clients</Link></li>
                <li><Link to="/portfolio" className="hover:text-white transition-colors">Portfolio &amp; Gallery</Link></li>
                <li><Link to="/reviews" className="hover:text-white transition-colors">Customer Reviews</Link></li>
                <li><Link to="/blog" className="hover:text-white transition-colors">Blog &amp; Pre-Press Guides</Link></li>
                <li><Link to="/track-order" className="hover:text-white transition-colors">Track Order / Quotation</Link></li>
                <li><Link to="/faq" className="hover:text-white transition-colors">Frequently Asked Questions</Link></li>
              </ul>
            </div>

            {/* Column 4: Official Contact */}
            <div>
              <h3 className="text-sm font-semibold text-white font-display">Medchal Studio Contact</h3>
              <ul className="mt-4 space-y-3 text-sm text-slate-300">
                <li className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 mt-0.5 text-slate-400 shrink-0" />
                  <span>{settings.address}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                  <a href={`tel:${settings.phone}`} className="hover:text-white font-mono tabular-nums">
                    +91 {settings.phone}
                  </a>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                  <a href={`mailto:${settings.email}`} className="hover:text-white break-all">
                    {settings.email}
                  </a>
                </li>
                <li className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 mt-0.5 text-slate-400 shrink-0" />
                  <span>{settings.workingHours}</span>
                </li>
              </ul>
              <div className="mt-5 pt-4 border-t border-white/10 text-xs text-slate-300 space-y-1.5">
                <div className="font-medium text-white">Associated Initiatives</div>
                <div className="flex items-center gap-4">
                  <Link to="/dg-computers" className="underline hover:text-white">DG Computers</Link>
                  <Link to="/snatak-dev" className="underline hover:text-white">snãtak.dev</Link>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-300">
            <div>© {new Date().getFullYear()} {settings.businessName}. All rights reserved.</div>
            <div className="flex flex-wrap items-center gap-4">
              <Link to="/privacy-policy" className="hover:text-white">Privacy Policy</Link>
              <Link to="/terms" className="hover:text-white">Terms &amp; Conditions</Link>
              <Link to="/refund-policy" className="hover:text-white">Refund Policy</Link>
              <Link to="/shipping-policy" className="hover:text-white">Shipping &amp; Delivery</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
