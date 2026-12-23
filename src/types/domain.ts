export interface BusinessSettings {
  businessName: string;
  legalName: string;
  businessType: string;
  businessStructure: string;
  proprietor: string;
  gstin: string;
  stateCode: string;
  stateName: string;
  address: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  website: string;
  workingHours: string;
  logoUrl: string;
  visitingCardUrl: string;
  mapsEmbedUrl: string;
  mapsDirectionsUrl: string;
  serviceAreas: string[];
  socialLinks: {
    facebook?: string;
    instagram?: string;
    linkedin?: string;
    youtube?: string;
  };
  // Admin-editable invoice/tax/bank config (never invented; blank until admin sets)
  invoicePrefix: string;
  nextInvoiceSequence: number;
  defaultDigitalGstRate: number;
  defaultPhysicalGstRate: number;
  defaultDigitalHsnSac: string;
  defaultPhysicalHsnSac: string;
  bankAccountName: string;
  bankAccountNumber: string;
  bankBranch: string;
  bankIfscCode: string;
  // Abandoned checkout automation config
  abandonedCheckout: {
    enabled: boolean;
    reminderDelayMinutes: number;
    maxReminders: number;
    followUpIntervalHours: number;
    emailTemplateId: string;
    whatsappTemplateId: string;
  };
  // Integration status flags (secrets stay strictly in server process.env)
  paymentsEnabled?: boolean;
  googleAnalyticsId?: string;
  googleSearchConsoleTag?: string;
  updatedAt: string;
}

export type SectionType =
  | 'hero'
  | 'intro'
  | 'services'
  | 'products'
  | 'why-choose'
  | 'industries'
  | 'clients'
  | 'portfolio'
  | 'gallery'
  | 'reviews'
  | 'industrial'
  | 'bulk'
  | 'cta'
  | 'marketplace'
  | 'downloads'
  | 'contact'
  | 'map'
  | 'text-image'
  | 'statistics'
  | 'faq'
  | 'custom';

export interface PageSection {
  id: string;
  type: SectionType;
  enabled: boolean;
  order: number;
  heading: string;
  subheading?: string;
  body?: string;
  imageUrl?: string;
  ctaLabel?: string;
  ctaLink?: string;
  secondaryCtaLabel?: string;
  secondaryCtaLink?: string;
  backgroundColor?: string;
  textColor?: string;
  layout?: 'split' | 'centered' | 'grid' | 'banner';
  spacing?: 'compact' | 'normal' | 'spacious';
  items?: Array<{ title: string; description: string; value?: string }>;
}

export interface PageDocument {
  id: string;
  title: string;
  slug: string;
  status: 'draft' | 'published';
  seoTitle: string;
  metaDescription: string;
  isSystemPage?: boolean;
  sections: PageSection[];
  updatedAt: string;
}

export interface ServiceItem {
  id: string;
  name: string;
  slug: string;
  category: string;
  shortDescription: string;
  description: string;
  mainImage?: string;
  additionalImages?: string[];
  features: string[];
  applications: string[];
  relatedSlugs: string[];
  seoTitle: string;
  metaDescription: string;
  status: 'published' | 'draft';
  sortOrder: number;
  updatedAt: string;
}

export interface PhysicalProduct {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  mainImage?: string;
  materials: string[];
  sizes: string[];
  finishes: string[];
  customizations: string[];
  minOrderNote?: string;
  featured: boolean;
  status: 'published' | 'draft';
  updatedAt: string;
}

export interface DigitalProduct {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  previewImage?: string;
  demoNotes?: string;
  formats: string[];
  pricePaise: number;
  discountPricePaise?: number;
  gstRatePercent: number;
  hsnSac: string;
  downloadLimit: number;
  fileCount: number;
  featured: boolean;
  status: 'published' | 'draft';
  seoTitle: string;
  metaDescription: string;
  updatedAt: string;
}

export interface ProductFileMeta {
  id: string;
  productId: string;
  fileName: string;
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface DownloadCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  status: 'published' | 'draft';
}

export interface DownloadFile {
  id: string;
  title: string;
  description: string;
  categorySlug: string;
  thumbnailUrl?: string;
  fileUrl: string;
  storageKey?: string;
  format: string;
  sizeLabel: string;
  downloadCount: number;
  status: 'published' | 'draft';
  uploadedAt: string;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  category: string;
  formats: string[];
  unitPricePaise: number;
  gstRatePercent: number;
  hsnSac: string;
  quantity: number;
}

export interface BillingAddress {
  fullName: string;
  email: string;
  mobile: string;
  address: string;
  city: string;
  state: string;
  stateCode: string;
  pinCode: string;
  country: string;
  buyerGstin?: string;
  orderNotes?: string;
}

export interface OrderLineItem {
  productId: string;
  name: string;
  hsnSac: string;
  quantity: number;
  unitPricePaise: number;
  gstRatePercent: number;
  taxablePaise: number;
  taxPaise: number;
  lineTotalPaise: number;
}

export type OrderStatus =
  | 'pending'
  | 'paid'
  | 'failed'
  | 'processing'
  | 'ready'
  | 'completed'
  | 'refunded'
  | 'cancelled';

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerId: string;
  billing: BillingAddress;
  orderType: 'digital' | 'physical';
  status: OrderStatus;
  items: OrderLineItem[];
  subtotalPaise: number;
  discountPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  taxPaise: number;
  transportPaise: number;
  roundOffPaise: number;
  totalPaise: number;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  invoiceId?: string;
  invoiceNumber?: string;
  downloadCountUsed?: Record<string, number>;
  trackingNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  amountPaise: number;
  method: string;
  mode: 'live' | 'test';
  status: 'pending' | 'captured' | 'failed' | 'refunded';
  failureReason?: string;
  createdAt: string;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  orderId: string;
  orderNumber: string;
  customerId: string;
  invoiceDate: string;
  buyerName: string;
  buyerAddress: string;
  buyerState: string;
  buyerStateCode: string;
  buyerGstin?: string;
  consigneeName?: string;
  consigneeAddress?: string;
  poNumber?: string;
  dcNumber?: string;
  transportMode?: string;
  vehicleNumber?: string;
  items: OrderLineItem[];
  taxablePaise: number;
  discountPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  roundOffPaise: number;
  transportPaise: number;
  totalPaise: number;
  amountInWords: string;
  paymentReference?: string;
  sellerSnapshot: {
    businessName: string;
    gstin: string;
    address: string;
    bankAccountName: string;
    bankAccountNumber: string;
    bankBranch: string;
    bankIfscCode: string;
  };
  emailDeliveryStatus: 'sent' | 'not_configured' | 'failed' | 'pending';
  issuedAt: string;
}

export type EnquiryStatus =
  | 'New'
  | 'Under Review'
  | 'Awaiting Information'
  | 'Quotation Prepared'
  | 'Sent'
  | 'Accepted'
  | 'Rejected'
  | 'Converted to Order'
  | 'Closed';

export interface EnquiryRecord {
  id: string;
  referenceNumber: string;
  customerId?: string;
  customerName: string;
  companyName?: string;
  email: string;
  mobile: string;
  productName: string;
  quantity: number;
  dimensions?: string;
  material?: string;
  printingType?: string;
  colorRequirements?: string;
  finishingRequirements?: string;
  designRequirements?: string;
  deliveryAddress?: string;
  city?: string;
  pinCode?: string;
  mapLocation?: string;
  preferredDeliveryDate?: string;
  instructions?: string;
  artworkFiles: Array<{ id: string; originalName: string; sizeBytes: number; mimeType: string }>;
  internalNotes?: string;
  status: EnquiryStatus;
  createdAt: string;
  updatedAt: string;
}

export interface QuotationRecord {
  id: string;
  quotationNumber: string;
  enquiryId: string;
  enquiryRef: string;
  customerId?: string;
  customerName: string;
  companyName?: string;
  customerEmail: string;
  customerMobile: string;
  customerStateCode: string;
  items: OrderLineItem[];
  subtotalPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  transportPaise: number;
  roundOffPaise: number;
  totalPaise: number;
  validUntil: string;
  notes?: string;
  status: 'Quotation Prepared' | 'Sent' | 'Accepted' | 'Rejected' | 'Converted to Order' | 'Closed';
  convertedOrderId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppointmentRecord {
  id: string;
  bookingRef: string;
  customerId?: string;
  customerName: string;
  email: string;
  mobile: string;
  appointmentType: string;
  date: string;
  timeSlot: string;
  requirements: string;
  adminNotes?: string;
  status: 'Pending' | 'Confirmed' | 'Rescheduled' | 'Completed' | 'Cancelled' | 'Rejected';
  createdAt: string;
  updatedAt: string;
}

export interface EmployeeProfile {
  id: string;
  name: string;
  photoUrl?: string;
  designation: string;
  department: string;
  biography: string;
  skills: string[];
  responsibilities: string[];
  joiningYear?: number;
  contactEmail?: string;
  contactPhone?: string;
  sortOrder: number;
  active: boolean;
}

export interface IndustryItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  commonPrintItems: string[];
  sortOrder: number;
}

export interface ClientCompany {
  id: string;
  companyName: string;
  slug: string;
  logoUrl?: string;
  industry: string;
  description: string;
  location: string;
  website?: string;
  servicesSupplied: string[];
  projectPhotos: string[];
  partnershipDescription?: string;
  permissionConfirmed: boolean;
  featured: boolean;
  status: 'published' | 'draft';
}

export interface GalleryCategory {
  id: string;
  name: string;
  slug: string;
  sortOrder: number;
}

export interface GalleryImage {
  id: string;
  title: string;
  description: string;
  categorySlug: string;
  imageUrl: string;
  featured: boolean;
  sortOrder: number;
  status: 'published' | 'draft';
  uploadedAt: string;
}

export interface PortfolioProject {
  id: string;
  title: string;
  clientName?: string;
  category: string;
  description: string;
  images: string[];
  servicesSupplied: string[];
  completionDate: string;
  featured: boolean;
  status: 'published' | 'draft';
}

export interface TestimonialReview {
  id: string;
  customerName: string;
  company?: string;
  rating: number;
  review: string;
  photoUrl?: string;
  verifiedPurchase: boolean;
  status: 'Pending' | 'Approved' | 'Rejected';
  createdAt: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  category: string;
  tags: string[];
  excerpt: string;
  content: string;
  featuredImage?: string;
  author: string;
  seoTitle: string;
  metaDescription: string;
  status: 'published' | 'draft';
  publishedAt: string;
  updatedAt: string;
}

export interface CustomerProfile {
  uid: string;
  fullName: string;
  email: string;
  mobile: string;
  company?: string;
  gstin?: string;
  address?: string;
  city?: string;
  state?: string;
  stateCode?: string;
  pinCode?: string;
  country?: string;
  savedAddresses?: Array<{
    id: string;
    label: string;
    address: string;
    city: string;
    state: string;
    pinCode: string;
  }>;
  tags: string[];
  notes: string;
  whatsappOptIn: boolean;
  emailOptIn: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AbandonedCheckout {
  id: string;
  customerId: string;
  customerName: string;
  email: string;
  mobile: string;
  items: CartItem[];
  totalPaise: number;
  consentGiven: boolean;
  status: 'abandoned' | 'recovered' | 'cancelled';
  remindersSent: number;
  lastReminderAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MessageTemplate {
  id: string;
  key: string;
  name: string;
  channel: 'email' | 'whatsapp';
  subject?: string;
  body: string;
  enabled: boolean;
  updatedAt: string;
}

export interface NotificationLog {
  id: string;
  channel: 'email' | 'whatsapp';
  templateKey: string;
  recipient: string;
  subject?: string;
  status: 'sent' | 'delivered' | 'failed' | 'not_configured';
  detail?: string;
  createdAt: string;
}

export interface ExpenseRecord {
  id: string;
  title: string;
  category: string;
  amountPaise: number;
  date: string;
  notes?: string;
}

export interface ActivityLog {
  id: string;
  actor: string;
  action: string;
  module: string;
  detail: string;
  createdAt: string;
}
