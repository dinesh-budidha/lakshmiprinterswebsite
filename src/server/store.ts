import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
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
  PaymentRecord,
  PageDocument,
  PhysicalProduct,
  PortfolioProject,
  ProductFileMeta,
  QuotationRecord,
  ServiceItem,
  TestimonialReview,
} from '../types/domain';
import {
  DEFAULT_BUSINESS_SETTINGS,
  INITIAL_BLOG_POSTS,
  INITIAL_DIGITAL_PRODUCTS,
  INITIAL_DOWNLOAD_CATEGORIES,
  INITIAL_DOWNLOAD_FILES,
  INITIAL_EMAIL_TEMPLATES,
  INITIAL_EMPLOYEES,
  INITIAL_GALLERY_CATEGORIES,
  INITIAL_GALLERY_IMAGES,
  INITIAL_INDUSTRIES,
  INITIAL_PAGES,
  INITIAL_PHYSICAL_PRODUCTS,
  INITIAL_SERVICES,
  INITIAL_WHATSAPP_TEMPLATES,
} from '../data/seedData';

export interface DownloadLog {
  id: string;
  orderId: string;
  productId: string;
  customerId: string;
  customerEmail: string;
  fileName: string;
  downloadedAt: string;
}

export interface ServerDatabase {
  settings: BusinessSettings;
  pages: PageDocument[];
  services: ServiceItem[];
  physicalProducts: PhysicalProduct[];
  digitalProducts: DigitalProduct[];
  productFiles: ProductFileMeta[];
  downloadCategories: DownloadCategory[];
  downloadFiles: DownloadFile[];
  downloadLogs: DownloadLog[];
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
  processedWebhookEvents: string[];
  adminAuth: {
    claimed: boolean;
    adminEmail: string;
    passwordSalt?: string;
    passwordHash?: string;
  };
  counters: {
    orderSeq: number;
    invoiceSeq: number;
    enquirySeq: number;
    quotationSeq: number;
    appointmentSeq: number;
  };
}

export const DATA_DIR = process.env.LP_DATA_DIR
  ? path.resolve(process.env.LP_DATA_DIR)
  : path.resolve(process.cwd(), 'data');
export const STORE_FILE = path.join(DATA_DIR, 'store.json');
export const PUBLIC_UPLOAD_DIR = path.join(DATA_DIR, 'storage', 'public');
export const PRIVATE_UPLOAD_DIR = path.join(DATA_DIR, 'storage', 'private');
export const PRIVATE_INVOICE_DIR = path.join(DATA_DIR, 'storage', 'invoices');

for (const dir of [DATA_DIR, PUBLIC_UPLOAD_DIR, PRIVATE_UPLOAD_DIR, PRIVATE_INVOICE_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

function createInitialState(): ServerDatabase {
  return {
    settings: structuredClone(DEFAULT_BUSINESS_SETTINGS),
    pages: structuredClone(INITIAL_PAGES),
    services: structuredClone(INITIAL_SERVICES),
    physicalProducts: structuredClone(INITIAL_PHYSICAL_PRODUCTS),
    digitalProducts: structuredClone(INITIAL_DIGITAL_PRODUCTS),
    productFiles: [],
    downloadCategories: structuredClone(INITIAL_DOWNLOAD_CATEGORIES),
    downloadFiles: structuredClone(INITIAL_DOWNLOAD_FILES),
    downloadLogs: [],
    orders: [],
    payments: [],
    invoices: [],
    enquiries: [],
    quotations: [],
    appointments: [],
    employees: structuredClone(INITIAL_EMPLOYEES),
    clients: [],
    industries: structuredClone(INITIAL_INDUSTRIES),
    galleryCategories: structuredClone(INITIAL_GALLERY_CATEGORIES),
    galleryImages: structuredClone(INITIAL_GALLERY_IMAGES),
    portfolioProjects: [],
    reviews: [],
    blogPosts: structuredClone(INITIAL_BLOG_POSTS),
    customers: [],
    abandonedCheckouts: [],
    emailTemplates: structuredClone(INITIAL_EMAIL_TEMPLATES),
    whatsappTemplates: structuredClone(INITIAL_WHATSAPP_TEMPLATES),
    notifications: [],
    expenses: [],
    activityLogs: [],
    processedWebhookEvents: [],
    adminAuth: {
      claimed: false,
      adminEmail: process.env.ADMIN_EMAIL || 'dineshgoudb@gmail.com',
    },
    counters: {
      orderSeq: 1,
      invoiceSeq: 1,
      enquirySeq: 1,
      quotationSeq: 1,
      appointmentSeq: 1,
    },
  };
}

let dbCache: ServerDatabase | null = null;

export function getStore(): ServerDatabase {
  if (dbCache) return dbCache;
  if (fs.existsSync(STORE_FILE)) {
    try {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<ServerDatabase>;
      const defaults = createInitialState();
      dbCache = {
        ...defaults,
        ...parsed,
        settings: { ...defaults.settings, ...(parsed.settings || {}) },
        adminAuth: { ...defaults.adminAuth, ...(parsed.adminAuth || {}) },
        counters: { ...defaults.counters, ...(parsed.counters || {}) },
      };
      return dbCache;
    } catch {
      dbCache = createInitialState();
      saveStore();
      return dbCache;
    }
  }
  dbCache = createInitialState();
  saveStore();
  return dbCache;
}

export function saveStore(): void {
  if (!dbCache) return;
  const tmpFile = `${STORE_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(dbCache, null, 2), 'utf8');
  fs.renameSync(tmpFile, STORE_FILE);
}

export function appendActivityLog(actor: string, action: string, module: string, detail: string): void {
  const store = getStore();
  store.activityLogs.unshift({
    id: `act-${crypto.randomUUID().slice(0, 8)}`,
    actor,
    action,
    module,
    detail,
    createdAt: new Date().toISOString(),
  });
  if (store.activityLogs.length > 250) {
    store.activityLogs.length = 250;
  }
  saveStore();
}

export function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const h = crypto.scryptSync(password, s, 64).toString('hex');
  return { salt: s, hash: h };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const { hash } = hashPassword(password, salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// In-memory admin session token store (server-verified Bearer token; never written to localStorage)
const adminSessions = new Map<string, { email: string; expiresAt: number }>();

export function issueAdminSession(email: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  adminSessions.set(token, {
    email,
    expiresAt: Date.now() + 8 * 60 * 60 * 1000, // 8 hours
  });
  return token;
}

export function validateAdminSession(token: string | undefined): { valid: boolean; email?: string } {
  if (!token) return { valid: false };
  const sess = adminSessions.get(token);
  if (!sess) return { valid: false };
  if (Date.now() > sess.expiresAt) {
    adminSessions.delete(token);
    return { valid: false };
  }
  return { valid: true, email: sess.email };
}

export function revokeAdminSession(token: string | undefined): void {
  if (token) adminSessions.delete(token);
}

export function resolveSafeFilePath(baseDir: string, relativeName: string): string | null {
  const cleanName = path.basename(relativeName);
  const resolved = path.resolve(baseDir, cleanName);
  if (!resolved.startsWith(path.resolve(baseDir) + path.sep)) {
    return null;
  }
  return resolved;
}
