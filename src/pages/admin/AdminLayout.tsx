import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BarChart3,
  FileSpreadsheet,
  FileText,
  Palette,
  BookOpen,
  Printer,
  Package,
  ShoppingBag,
  Download,
  ShoppingCart,
  CreditCard,
  Receipt,
  ClipboardList,
  CalendarClock,
  Users,
  UserCheck,
  Building2,
  Factory,
  Image as ImageIcon,
  Briefcase,
  MessageSquareQuote,
  Bell,
  Settings,
  LogOut,
  ExternalLink,
  RefreshCw,
  Menu,
  X,
  Mail,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { auth } from '../../lib/firebase';
import type { FinancialAnalyticsSummary, DateRangeFilter } from '../../lib/analytics';
import type {
  AbandonedCheckout,
  ActivityLog,
  AppointmentRecord,
  BlogPost,
  BusinessSettings,
  ClientCompany,
  CustomerProfile,
  DigitalProduct,
  DownloadCategory,
  DownloadFile,
  EmployeeProfile,
  EnquiryRecord,
  ExpenseRecord,
  GalleryCategory,
  GalleryImage,
  IndustryItem,
  InvoiceRecord,
  MessageTemplate,
  NotificationLog,
  OrderRecord,
  PageDocument,
  PaymentRecord,
  PhysicalProduct,
  PortfolioProject,
  ProductFileMeta,
  QuotationRecord,
  ServiceItem,
  TestimonialReview,
} from '../../types/domain';

export interface AdminOverviewPayload {
  analytics: FinancialAnalyticsSummary;
  store: {
    settings: BusinessSettings;
    pages: PageDocument[];
    services: ServiceItem[];
    physicalProducts: PhysicalProduct[];
    digitalProducts: DigitalProduct[];
    productFiles: ProductFileMeta[];
    downloadCategories: DownloadCategory[];
    downloadFiles: DownloadFile[];
    downloadLogs: Array<{
      id: string;
      orderId: string;
      productId: string;
      customerId: string;
      customerEmail: string;
      fileName: string;
      downloadedAt: string;
    }>;
    orders: OrderRecord[];
    payments: PaymentRecord[];
    invoices: InvoiceRecord[];
    enquiries: EnquiryRecord[];
    quotations: QuotationRecord[];
    appointments: AppointmentRecord[];
    employees: EmployeeProfile[];
    clients: ClientCompany[];
    industries: IndustryItem[];
    galleryCategories: GalleryCategory[];
    galleryImages: GalleryImage[];
    portfolioProjects: PortfolioProject[];
    reviews: TestimonialReview[];
    blogPosts: BlogPost[];
    customers: CustomerProfile[];
    abandonedCheckouts: AbandonedCheckout[];
    emailTemplates: MessageTemplate[];
    whatsappTemplates: MessageTemplate[];
    notifications: NotificationLog[];
    expenses: ExpenseRecord[];
    activityLogs: ActivityLog[];
  };
  integrations: {
    razorpayConfigured: boolean;
    razorpayWebhookConfigured: boolean;
    resendConfigured: boolean;
    whatsappConfigured: boolean;
    firebaseConfigured: boolean;
  };
}

interface AdminContextValue {
  overview: AdminOverviewPayload | null;
  loading: boolean;
  dateRange: DateRangeFilter;
  setDateRange: (range: DateRangeFilter) => void;
  reloadAdmin: () => Promise<void>;
  adminFetch: (url: string, init?: RequestInit) => Promise<Response>;
  openSignedDownload: (
    resourceType: 'invoice' | 'quotation' | 'artwork' | 'paid_product',
    resourceId: string,
    orderId?: string
  ) => Promise<void>;
  exportCsv: (type: 'orders' | 'invoices' | 'customers') => Promise<void>;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used inside AdminLayout');
  return ctx;
}

const NAV_GROUPS = [
  {
    label: 'Executive',
    items: [
      { to: '/admin', label: 'Overview', icon: LayoutDashboard },
      { to: '/admin/analytics', label: 'Financial Analytics', icon: BarChart3 },
      { to: '/admin/reports', label: 'Reports & Exports', icon: FileSpreadsheet },
    ],
  },
  {
    label: 'Website & CMS',
    items: [
      { to: '/admin/pages', label: 'Pages Manager', icon: FileText },
      { to: '/admin/page-editor', label: 'Visual Page Editor', icon: Palette },
      { to: '/admin/blog', label: 'Blog & Local SEO', icon: BookOpen },
    ],
  },
  {
    label: 'Print Catalog & Store',
    items: [
      { to: '/admin/services', label: 'Printing Services', icon: Printer },
      { to: '/admin/products', label: 'Physical Products', icon: Package },
      { to: '/admin/store', label: 'Digital Store', icon: ShoppingBag },
      { to: '/admin/downloads', label: 'Free Downloads', icon: Download },
    ],
  },
  {
    label: 'Orders & Billing',
    items: [
      { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
      { to: '/admin/payments', label: 'Payments', icon: CreditCard },
      { to: '/admin/invoices', label: 'Official Tax Invoices', icon: Receipt },
    ],
  },
  {
    label: 'Sales & CRM',
    items: [
      { to: '/admin/quotations', label: 'Enquiries & Quotes', icon: ClipboardList },
      { to: '/admin/gmail', label: 'Gmail Inbox & Dispatch', icon: Mail },
      { to: '/admin/appointments', label: 'Appointments', icon: CalendarClock },
      { to: '/admin/customers', label: 'Customers', icon: Users },
      { to: '/admin/crm', label: 'CRM & Recovery', icon: UserCheck },
    ],
  },
  {
    label: 'Brand Showcase',
    items: [
      { to: '/admin/employees', label: 'Team & Staff', icon: Users },
      { to: '/admin/clients', label: 'Clients Showcase', icon: Building2 },
      { to: '/admin/industries', label: 'Industries Served', icon: Factory },
      { to: '/admin/gallery', label: 'Photo Gallery', icon: ImageIcon },
      { to: '/admin/portfolio', label: 'Portfolio Projects', icon: Briefcase },
      { to: '/admin/reviews', label: 'Reviews Moderation', icon: MessageSquareQuote },
    ],
  },
  {
    label: 'System',
    items: [
      { to: '/admin/notifications', label: 'Templates & Logs', icon: Bell },
      { to: '/admin/settings', label: 'Business & GST Settings', icon: Settings },
    ],
  },
];

export function AdminLayout() {
  const { adminToken, adminEmail, setAdminSession, logoutAdmin, data, refreshData, showToast } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const [overview, setOverview] = useState<AdminOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState<DateRangeFilter>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const adminFetch = useCallback(
    async (url: string, init?: RequestInit) => {
      const headers = new Headers(init?.headers || {});
      if (adminToken) {
        headers.set('Authorization', `Bearer ${adminToken}`);
      }
      let res = await fetch(url, { ...init, headers });
      if (res.status === 401 && auth.currentUser) {
        try {
          const freshIdToken = await auth.currentUser.getIdToken(true);
          const sessionRes = await fetch('/api/admin/google-session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idToken: freshIdToken }),
          });
          if (sessionRes.ok) {
            const sessionJson = (await sessionRes.json()) as { token?: string; adminEmail?: string };
            if (sessionJson.token) {
              setAdminSession(sessionJson.token, sessionJson.adminEmail);
              const retryHeaders = new Headers(init?.headers || {});
              retryHeaders.set('Authorization', `Bearer ${sessionJson.token}`);
              res = await fetch(url, { ...init, headers: retryHeaders });
            }
          }
        } catch {
          // Fall through to logout below
        }
      }
      if (res.status === 401) {
        await logoutAdmin();
        navigate('/admin/login', { replace: true });
      }
      return res;
    },
    [adminToken, setAdminSession, logoutAdmin, navigate]
  );

  const reloadAdmin = useCallback(async () => {
    if (!adminToken) return;
    setLoading(true);
    try {
      const res = await adminFetch(`/api/admin/overview?range=${encodeURIComponent(dateRange)}`);
      if (res.ok) {
        const json = (await res.json()) as AdminOverviewPayload;
        setOverview(json);
      }
    } finally {
      setLoading(false);
    }
  }, [adminFetch, adminToken, dateRange]);

  useEffect(() => {
    if (adminToken) {
      reloadAdmin();
    }
  }, [adminToken, reloadAdmin]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  if (!adminToken) {
    return <Navigate to="/admin/login" replace />;
  }

  async function openSignedDownload(
    resourceType: 'invoice' | 'quotation' | 'artwork' | 'paid_product',
    resourceId: string,
    orderId?: string
  ) {
    const res = await adminFetch('/api/files/sign-download', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resourceType, resourceId, orderId }),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || 'Could not generate download link.');
      return;
    }
    const a = document.createElement('a');
    a.href = json.url;
    a.download = '';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function exportCsv(type: 'orders' | 'invoices' | 'customers') {
    const res = await adminFetch(`/api/admin/export/${type}`);
    if (!res.ok) {
      showToast('Unable to export CSV report.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lakshmi-printers-${type}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Exported lakshmi-printers-${type}.csv`);
  }

  async function handleSignOut() {
    await logoutAdmin();
    navigate('/admin/login', { replace: true });
  }

  const currentNavLabel =
    NAV_GROUPS.flatMap((g) => g.items).find((i) => i.to === location.pathname)?.label ||
    'Admin Console';

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0F172A] text-slate-200">
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800 shrink-0">
        <Link to="/admin" className="flex items-center gap-2.5 min-w-0">
          <div className="bg-white rounded p-1 shrink-0">
            <img
              src={data.settings.logoUrl}
              alt="Lakshmi Printers"
              className="h-7 w-auto object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-white truncate">Lakshmi Printers</div>
            <div className="text-[11px] text-slate-400 truncate">Business Console</div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 text-slate-400 hover:text-white"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] font-medium transition-colors ${
                      active
                        ? 'bg-[#D6231F] text-white'
                        : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-800 shrink-0 space-y-2">
        <div className="px-2 py-1 text-xs text-slate-400 truncate">
          Signed in: <span className="text-slate-200">{adminEmail || 'Administrator'}</span>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <AdminContext.Provider
      value={{
        overview,
        loading,
        dateRange,
        setDateRange,
        reloadAdmin,
        adminFetch,
        openSignedDownload,
        exportCsv,
      }}
    >
      <div className="min-h-screen bg-[#F6F8FB] flex">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
          {sidebarContent}
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="w-64 h-full shadow-2xl">{sidebarContent}</div>
            <div
              className="flex-1 bg-slate-900/60"
              onClick={() => setMobileMenuOpen(false)}
            />
          </div>
        )}

        {/* Main Workspace */}
        <div className="flex-1 min-w-0 flex flex-col">
          <header className="h-16 bg-white border-b border-[#E2E8F0] px-3 sm:px-4 lg:px-8 flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-30">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-md border border-[#E2E8F0] text-[#334155] shrink-0"
                aria-label="Open admin menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="min-w-0 flex-1">
                <div className="hidden sm:block text-xs text-[#64748B] truncate">
                  Admin Console / {currentNavLabel}
                </div>
                <h1 className="text-sm sm:text-base font-bold text-[#0F172A] truncate">
                  {currentNavLabel}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={async () => {
                  await reloadAdmin();
                  await refreshData();
                  showToast('Synced latest store & public website data');
                }}
                aria-label="Refresh console data"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md border border-[#CBD5E1] text-xs font-medium text-[#334155] hover:bg-[#F8FAFC]"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md bg-[#1A1A5E] hover:bg-[#0B4A99] text-white text-xs font-semibold"
              >
                <span className="sm:hidden">Site</span>
                <span className="hidden sm:inline">View Live Site</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </header>

          <main className="flex-1 p-4 lg:p-8 max-w-[1440px] w-full mx-auto">
            {loading && !overview ? (
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-10 text-center text-sm text-[#64748B]">
                Loading Lakshmi Printers business console...
              </div>
            ) : (
              <Outlet />
            )}
          </main>
        </div>
      </div>
    </AdminContext.Provider>
  );
}
