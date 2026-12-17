/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublicLayout } from './components/PublicLayout';
import { GMP_QUOTA_EVENT, GoogleMapsWrapper } from './components/maps/GoogleMapsWrapper';

// Public & Customer Pages
import { HomePage } from './pages/HomePage';
import {
  ServicesPage,
  ServiceDetailPage,
  ProductsPage,
  ProductDetailPage,
} from './pages/CatalogPages';
import {
  AboutPage,
  TeamPage,
  IndustriesPage,
  ClientsPage,
  ClientDetailPage,
  PortfolioPage,
  GalleryPage,
  ReviewsPage,
} from './pages/CompanyPages';
import {
  RequestQuotePage,
  AppointmentsPage,
  ContactPage,
  TrackOrderPage,
} from './pages/OperationsPages';
import {
  DownloadsPage,
  BlogPage,
  BlogDetailPage,
  FaqPage,
  PromoBrandPage,
  LegalPolicyPage,
  CustomCmsPage,
} from './pages/ContentAndPromoPages';
import {
  StorePage,
  DigitalProductDetailPage,
  CartPage,
  CheckoutPage,
} from './pages/StoreAndCheckoutPages';
import {
  CustomerLoginPage,
  CustomerRegisterPage,
  CustomerAccountPage,
} from './pages/CustomerAuthAndAccountPages';
import { NotFoundPage } from './pages/NotFoundPage';

// Private Admin Pages (Lazy-loaded so public visitors never download admin or chart bundles)
const AdminLoginPage = lazy(() =>
  import('./pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminLayout = lazy(() =>
  import('./pages/admin/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);
const AdminPagesManager = lazy(() =>
  import('./pages/admin/AdminVisualBuilder').then((m) => ({ default: m.AdminPagesManager }))
);
const AdminVisualPageEditor = lazy(() =>
  import('./pages/admin/AdminVisualBuilder').then((m) => ({ default: m.AdminVisualPageEditor }))
);
const AdminOrdersPage = lazy(() =>
  import('./pages/admin/AdminCommerceAndCrm').then((m) => ({ default: m.AdminOrdersPage }))
);
const AdminPaymentsPage = lazy(() =>
  import('./pages/admin/AdminCommerceAndCrm').then((m) => ({ default: m.AdminPaymentsPage }))
);
const AdminInvoicesPage = lazy(() =>
  import('./pages/admin/AdminCommerceAndCrm').then((m) => ({ default: m.AdminInvoicesPage }))
);
const AdminQuotationsPage = lazy(() =>
  import('./pages/admin/AdminCommerceAndCrm').then((m) => ({ default: m.AdminQuotationsPage }))
);
const AdminAppointmentsPage = lazy(() =>
  import('./pages/admin/AdminCommerceAndCrm').then((m) => ({ default: m.AdminAppointmentsPage }))
);
const AdminCustomersCrmPage = lazy(() =>
  import('./pages/admin/AdminCommerceAndCrm').then((m) => ({ default: m.AdminCustomersCrmPage }))
);
const AdminServicesPage = lazy(() =>
  import('./pages/admin/AdminCatalogAndContent').then((m) => ({ default: m.AdminServicesPage }))
);
const AdminPhysicalProductsPage = lazy(() =>
  import('./pages/admin/AdminCatalogAndContent').then((m) => ({ default: m.AdminPhysicalProductsPage }))
);
const AdminDigitalStorePage = lazy(() =>
  import('./pages/admin/AdminCatalogAndContent').then((m) => ({ default: m.AdminDigitalStorePage }))
);
const AdminFreeDownloadsPage = lazy(() =>
  import('./pages/admin/AdminCatalogAndContent').then((m) => ({ default: m.AdminFreeDownloadsPage }))
);
const AdminBrandCollectionPage = lazy(() =>
  import('./pages/admin/AdminCatalogAndContent').then((m) => ({ default: m.AdminBrandCollectionPage }))
);
const AdminOverviewPage = lazy(() =>
  import('./pages/admin/AdminAnalyticsAndSettings').then((m) => ({ default: m.AdminOverviewPage }))
);
const AdminAnalyticsPage = lazy(() =>
  import('./pages/admin/AdminAnalyticsAndSettings').then((m) => ({ default: m.AdminAnalyticsPage }))
);
const AdminReportsPage = lazy(() =>
  import('./pages/admin/AdminAnalyticsAndSettings').then((m) => ({ default: m.AdminReportsPage }))
);
const AdminNotificationsPage = lazy(() =>
  import('./pages/admin/AdminAnalyticsAndSettings').then((m) => ({ default: m.AdminNotificationsPage }))
);
const AdminSettingsPage = lazy(() =>
  import('./pages/admin/AdminAnalyticsAndSettings').then((m) => ({ default: m.AdminSettingsPage }))
);
const AdminGmailPage = lazy(() =>
  import('./pages/admin/AdminGmailPage').then((m) => ({ default: m.AdminGmailPage }))
);

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function PublicShell() {
  return (
    <PublicLayout>
      <Outlet />
    </PublicLayout>
  );
}

export default function App() {
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener(GMP_QUOTA_EVENT, handleQuotaExceeded);
    return () => window.removeEventListener(GMP_QUOTA_EVENT, handleQuotaExceeded);
  }, []);

  return (
    <ErrorBoundary>
      <AppProvider>
        <GoogleMapsWrapper>
          {mapsQuotaExceeded && (
            <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
              <span>
                Google Maps Platform quota reached. If you are the app owner, visit{' '}
                <a
                  href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-semibold text-amber-950 hover:text-amber-800"
                >
                  maps developer site
                </a>{' '}
                for instructions to update your account.
              </span>
            </div>
          )}
          <BrowserRouter>
            <ScrollToTop />
            <Routes>
            {/* Private Administrator Routes — isolated from PublicLayout & code-split */}
            <Route
              path="/admin/login"
              element={
                <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm text-slate-500">Loading...</div>}>
                  <AdminLoginPage />
                </Suspense>
              }
            />
            <Route
              path="/admin"
              element={
                <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm text-slate-500">Loading Business Console...</div>}>
                  <AdminLayout />
                </Suspense>
              }
            >
              <Route index element={<AdminOverviewPage />} />
              <Route path="pages" element={<AdminPagesManager />} />
              <Route path="page-editor" element={<AdminVisualPageEditor />} />
              <Route path="services" element={<AdminServicesPage />} />
              <Route path="products" element={<AdminPhysicalProductsPage />} />
              <Route path="store" element={<AdminDigitalStorePage />} />
              <Route path="downloads" element={<AdminFreeDownloadsPage />} />
              <Route path="orders" element={<AdminOrdersPage />} />
              <Route path="payments" element={<AdminPaymentsPage />} />
              <Route path="invoices" element={<AdminInvoicesPage />} />
              <Route path="customers" element={<AdminCustomersCrmPage defaultTab="customers" />} />
              <Route path="crm" element={<AdminCustomersCrmPage defaultTab="abandoned" />} />
              <Route path="quotations" element={<AdminQuotationsPage />} />
              <Route path="gmail" element={<AdminGmailPage />} />
              <Route path="appointments" element={<AdminAppointmentsPage />} />
              <Route path="employees" element={<AdminBrandCollectionPage mode="employees" />} />
              <Route path="clients" element={<AdminBrandCollectionPage mode="clients" />} />
              <Route path="industries" element={<AdminBrandCollectionPage mode="industries" />} />
              <Route path="gallery" element={<AdminBrandCollectionPage mode="gallery" />} />
              <Route path="portfolio" element={<AdminBrandCollectionPage mode="portfolio" />} />
              <Route path="reviews" element={<AdminBrandCollectionPage mode="reviews" />} />
              <Route path="blog" element={<AdminBrandCollectionPage mode="blog" />} />
              <Route path="analytics" element={<AdminAnalyticsPage />} />
              <Route path="reports" element={<AdminReportsPage />} />
              <Route path="notifications" element={<AdminNotificationsPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Route>

            {/* Public Website & Customer Storefront Routes */}
            <Route element={<PublicShell />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/team" element={<TeamPage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/services/:slug" element={<ServiceDetailPage />} />
              <Route path="/products" element={<ProductsPage />} />
              <Route path="/products/:slug" element={<ProductDetailPage />} />
              <Route path="/industries" element={<IndustriesPage />} />
              <Route path="/clients" element={<ClientsPage />} />
              <Route path="/clients/:slug" element={<ClientDetailPage />} />
              <Route path="/portfolio" element={<PortfolioPage />} />
              <Route path="/gallery" element={<GalleryPage />} />
              <Route path="/reviews" element={<ReviewsPage />} />

              {/* Free Downloads Library (No Login Required) */}
              <Route path="/downloads" element={<DownloadsPage />} />
              <Route path="/downloads/:category" element={<DownloadsPage />} />

              {/* Paid Digital Store & Checkout */}
              <Route path="/store" element={<StorePage />} />
              <Route path="/store/:slug" element={<DigitalProductDetailPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />

              {/* Customer Operations & Accounts */}
              <Route path="/request-quote" element={<RequestQuotePage />} />
              <Route path="/appointments" element={<AppointmentsPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/track-order" element={<TrackOrderPage />} />
              <Route path="/login" element={<CustomerLoginPage />} />
              <Route path="/register" element={<CustomerRegisterPage />} />
              <Route path="/account" element={<CustomerAccountPage />} />

              {/* Editorial & Legal */}
              <Route path="/blog" element={<BlogPage />} />
              <Route path="/blog/:slug" element={<BlogDetailPage />} />
              <Route path="/faq" element={<FaqPage />} />
              <Route path="/privacy-policy" element={<LegalPolicyPage type="privacy" />} />
              <Route path="/terms" element={<LegalPolicyPage type="terms" />} />
              <Route path="/refund-policy" element={<LegalPolicyPage type="refund" />} />
              <Route path="/shipping-policy" element={<LegalPolicyPage type="shipping" />} />

              {/* Separate Promotional Partner Pages (Outside LP service catalog) */}
              <Route path="/dg-computers" element={<PromoBrandPage slug="/dg-computers" />} />
              <Route path="/snatak-dev" element={<PromoBrandPage slug="/snatak-dev" />} />

              {/* Dynamic Admin-Created CMS Pages */}
              <Route path="/:slug" element={<CustomCmsPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
          </BrowserRouter>
        </GoogleMapsWrapper>
      </AppProvider>
    </ErrorBoundary>
  );
}
