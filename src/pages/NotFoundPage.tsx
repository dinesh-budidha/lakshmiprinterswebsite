import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Home, Printer, ShoppingBag, FileText, PhoneCall } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';

export function NotFoundPage() {
  const { pathname } = useLocation();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
      <SeoHead
        title="404 Page Not Found | Lakshmi Printers"
        description="The requested page could not be found on Lakshmi Printers."
      />
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="cmyk-rule h-1.5" />
        <div className="p-8 sm:p-12 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-50 border border-red-200 text-xs font-mono font-semibold text-[#D6231F]">
            ERROR 404 · PAGE NOT FOUND
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950 font-display tracking-tight">
            We couldn&apos;t find that page
          </h1>

          <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto leading-relaxed">
            The route <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 text-xs font-mono">{pathname}</code> does
            not exist or has moved. Choose one of our key printing and storefront sections below.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#D6231F] rounded-lg hover:bg-[#B11B18] transition-colors"
            >
              <Home className="w-4 h-4" />
              Return to Homepage
            </Link>
            <button
              type="button"
              onClick={() => window.history.back()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Go Back
            </button>
          </div>

          <div className="pt-6 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3 text-left text-xs">
            <Link
              to="/services"
              className="p-3 rounded-lg border border-slate-200 hover:border-[#0B4A99] hover:bg-slate-50 transition-colors"
            >
              <Printer className="w-4 h-4 text-[#0B4A99] mb-1.5" />
              <div className="font-semibold text-slate-900">Printing Services</div>
              <div className="text-slate-500">Offset &amp; digital print</div>
            </Link>
            <Link
              to="/store"
              className="p-3 rounded-lg border border-slate-200 hover:border-[#0B4A99] hover:bg-slate-50 transition-colors"
            >
              <ShoppingBag className="w-4 h-4 text-[#D6231F] mb-1.5" />
              <div className="font-semibold text-slate-900">Digital Store</div>
              <div className="text-slate-500">Ready CDR &amp; PSD files</div>
            </Link>
            <Link
              to="/request-quote"
              className="p-3 rounded-lg border border-slate-200 hover:border-[#0B4A99] hover:bg-slate-50 transition-colors"
            >
              <FileText className="w-4 h-4 text-[#1A1A5E] mb-1.5" />
              <div className="font-semibold text-slate-900">Request a Quote</div>
              <div className="text-slate-500">Custom bulk orders</div>
            </Link>
            <Link
              to="/contact"
              className="p-3 rounded-lg border border-slate-200 hover:border-[#0B4A99] hover:bg-slate-50 transition-colors"
            >
              <PhoneCall className="w-4 h-4 text-emerald-700 mb-1.5" />
              <div className="font-semibold text-slate-900">Contact Studio</div>
              <div className="text-slate-500">Medchal Checkpost</div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
