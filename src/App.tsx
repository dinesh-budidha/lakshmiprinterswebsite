/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublicLayout } from './components/PublicLayout';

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

// Private Admin Pages (Zero public links point here)
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminPagesManager, AdminVisualPageEditor } from './pages/admin/AdminVisualBuilder';
import {
  AdminOrdersPage,
  AdminPaymentsPage,
  AdminInvoicesPage,
  AdminQuotationsPage,
  AdminAppointmentsPage,
  AdminCustomersCrmPage,
} from './pages/admin/AdminCommerceAndCrm';
import {
  AdminServicesPage,
  AdminPhysicalProductsPage,
  AdminDigitalStorePage,
  AdminFreeDownloadsPage,
  AdminBrandCollectionPage,
} from './pages/admin/AdminCatalogAndContent';
import {
  AdminOverviewPage,
  AdminAnalyticsPage,
  AdminReportsPage,
  AdminNotificationsPage,
  AdminSettingsPage,
} from './pages/admin/AdminAnalyticsAndSettings';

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
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            {/* Private Administrator Routes — isolated from PublicLayout */}
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin" element={<AdminLayout />}>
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
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}
