import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import multer from 'multer';
import { z } from 'zod';
import {
  getStore,
  saveStore,
  appendActivityLog,
  hashPassword,
  verifyPassword,
  issueAdminSession,
  validateAdminSession,
  revokeAdminSession,
  hasPersistentAdminSessionSecret,
  PUBLIC_UPLOAD_DIR,
  PRIVATE_UPLOAD_DIR,
  PRIVATE_INVOICE_DIR,
  resolveSafeFilePath,
} from './store.js';
import { calculateInvoiceTotals, formatINR, formatSequentialInvoiceNumber } from '../lib/gst.js';
import {
  validateUploadedFile,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
  createSignedDownloadToken,
  verifySignedDownloadToken,
  createCheckoutSessionToken,
  verifyCheckoutSessionToken,
  sanitizeDownloadFilename,
  isSafeHref,
} from '../lib/security.js';
import { generateOfficialInvoicePdf, generateQuotationPdf, generateResourcePdf } from '../lib/invoicePdf.js';
import { computeBusinessAnalytics, type DateRangeFilter } from '../lib/analytics.js';
import type { InvoiceRecord, OrderRecord, PaymentRecord, QuotationRecord } from '../types/domain';

const DOWNLOAD_SIGNING_SECRET =
  process.env.DOWNLOAD_SIGNING_SECRET || crypto.randomBytes(32).toString('hex');
const AUTHORIZED_ADMIN_EMAILS = new Set([
  (process.env.ADMIN_EMAIL || 'dineshgoudb@gmail.com').toLowerCase(),
  'dineshgoudb@gmail.com',
  'lakshmiprinters7977@gmail.com',
]);

// Simple in-memory rate limiter for sensitive routes with bounded memory pruning
const rateHits = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (process.env.NODE_ENV === 'test' && process.env.DISABLE_RATE_LIMIT_IN_TEST === '1') {
      return next();
    }
    const ip = req.ip || 'local';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    if (rateHits.size > 1000) {
      for (const [k, v] of rateHits.entries()) {
        if (now > v.resetAt) rateHits.delete(k);
      }
    }
    const cur = rateHits.get(key);
    if (!cur || now > cur.resetAt) {
      rateHits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (cur.count >= maxRequests) {
      return res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
    }
    cur.count += 1;
    return next();
  };
}

function getBearerToken(req: express.Request): string | undefined {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return undefined;
  return authHeader.slice(7).trim();
}

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

let cachedFirebaseApiKey: string | null = null;
function getFirebaseApiKey(): string {
  if (cachedFirebaseApiKey) return cachedFirebaseApiKey;
  const envKey = (process.env.FIREBASE_API_KEY || process.env.VITE_FIREBASE_API_KEY || '').trim();
  if (envKey) {
    cachedFirebaseApiKey = envKey;
    return envKey;
  }
  const candidates = [path.resolve(process.cwd(), 'firebase-applet-config.json')];
  try {
    candidates.push(fileURLToPath(new URL('../../firebase-applet-config.json', import.meta.url)));
  } catch {
    // ignore
  }
  for (const configPath of candidates) {
    try {
      if (fs.existsSync(configPath)) {
        const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8')) as { apiKey?: string };
        if (parsed.apiKey) {
          cachedFirebaseApiKey = parsed.apiKey;
          return cachedFirebaseApiKey;
        }
      }
    } catch {
      // try next path
    }
  }
  return '';
}

async function verifyFirebaseIdToken(idToken: string | undefined): Promise<VerifiedFirebaseUser | null> {
  if (!idToken) return null;
  // Support deterministic local test verifier ONLY when explicitly injected in unit tests
  if (process.env.NODE_ENV === 'test' && idToken.startsWith('test-fb:')) {
    const parts = idToken.split(':');
    if (parts.length >= 3) {
      return {
        uid: parts[1],
        email: parts[2].toLowerCase(),
        emailVerified: parts[3] !== 'unverified',
      };
    }
  }
  const apiKey = getFirebaseApiKey();
  if (!apiKey) return null;
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return null;
    const json = (await resp.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const u = json.users?.[0];
    if (!u?.localId) return null;
    return {
      uid: u.localId,
      email: (u.email || '').toLowerCase(),
      emailVerified: Boolean(u.emailVerified),
    };
  } catch {
    return null;
  }
}

async function verifyAdminAccessToken(token: string | undefined): Promise<{ valid: boolean; email?: string }> {
  const sessionCheck = validateAdminSession(token);
  if (sessionCheck.valid) {
    return sessionCheck;
  }
  if (!token || token.startsWith('lpadm.')) {
    return { valid: false };
  }
  const fbUser = await verifyFirebaseIdToken(token);
  if (fbUser && fbUser.emailVerified && AUTHORIZED_ADMIN_EMAILS.has(fbUser.email)) {
    return { valid: true, email: fbUser.email };
  }
  return { valid: false };
}

async function authorizeRequestOwnership(
  req: express.Request,
  expectedCustomerId?: string,
  expectedOrderId?: string
): Promise<{ ok: boolean; actorType: 'admin' | 'firebase' | 'checkout' | 'none'; uid?: string; email?: string }> {
  const bearer = getBearerToken(req);
  const adminCheck = await verifyAdminAccessToken(bearer);
  if (adminCheck.valid) {
    return { ok: true, actorType: 'admin', uid: 'admin', email: adminCheck.email };
  }

  const checkoutHeader =
    (req.headers['x-checkout-token'] as string | undefined) ||
    (typeof req.body?.checkoutSessionToken === 'string' ? req.body.checkoutSessionToken : undefined);
  if (checkoutHeader) {
    const chk = verifyCheckoutSessionToken(checkoutHeader, DOWNLOAD_SIGNING_SECRET);
    if (
      chk.valid &&
      chk.payload &&
      (!expectedCustomerId || chk.payload.customerId === expectedCustomerId) &&
      (!expectedOrderId || chk.payload.orderId === expectedOrderId)
    ) {
      return { ok: true, actorType: 'checkout', uid: chk.payload.customerId };
    }
  }

  const fbUser = await verifyFirebaseIdToken(bearer);
  if (fbUser && (!expectedCustomerId || fbUser.uid === expectedCustomerId)) {
    return { ok: true, actorType: 'firebase', uid: fbUser.uid, email: fbUser.email };
  }

  return { ok: false, actorType: 'none' };
}

async function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  try {
    const token = getBearerToken(req);
    const check = await verifyAdminAccessToken(token);
    if (!check.valid) {
      return res.status(401).json({ error: 'Administrator authentication required.' });
    }
    (req as express.Request & { adminEmail?: string }).adminEmail = check.email;
    return next();
  } catch {
    return res.status(401).json({ error: 'Administrator authentication required.' });
  }
}

const URL_FIELDS = new Set([
  'ctaLink',
  'secondaryCtaLink',
  'imageUrl',
  'mainImage',
  'previewImage',
  'logoUrl',
  'visitingCardUrl',
  'mapsEmbedUrl',
  'mapsDirectionsUrl',
  'fileUrl',
  'featuredImage',
  'photoUrl',
  'website',
]);

function sanitizeUntrustedLinksDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeUntrustedLinksDeep(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (URL_FIELDS.has(k) && typeof v === 'string' && v.trim() !== '') {
        out[k] = isSafeHref(v) ? v.trim() : '';
      } else {
        out[k] = sanitizeUntrustedLinksDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

async function dispatchNotification(params: {
  channel: 'email' | 'whatsapp';
  templateKey: string;
  recipient: string;
  subject?: string;
  body: string;
  attachmentBase64?: string;
  attachmentName?: string;
}): Promise<'sent' | 'not_configured' | 'failed'> {
  const store = getStore();
  let status: 'sent' | 'not_configured' | 'failed' = 'not_configured';
  let detail = '';

  if (params.channel === 'email') {
    const resendKey = process.env.RESEND_API_KEY;
    if (!resendKey) {
      status = 'not_configured';
      detail = 'RESEND_API_KEY is not configured in server environment variables.';
    } else {
      try {
        const resp = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: process.env.EMAIL_FROM || 'Lakshmi Printers <onboarding@resend.dev>',
            to: [params.recipient],
            subject: params.subject || 'Lakshmi Printers Notification',
            text: params.body,
            ...(params.attachmentBase64 && params.attachmentName
              ? { attachments: [{ filename: params.attachmentName, content: params.attachmentBase64 }] }
              : {}),
          }),
        });
        status = resp.ok ? 'sent' : 'failed';
        detail = resp.ok ? 'Accepted by Resend API' : `Resend HTTP ${resp.status}`;
      } catch (err) {
        status = 'failed';
        detail = err instanceof Error ? err.message : 'Email network error';
      }
    }
  } else {
    const waToken = process.env.WHATSAPP_ACCESS_TOKEN;
    const waPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const waVersion = process.env.WHATSAPP_API_VERSION || 'v20.0';
    if (!waToken || !waPhoneId) {
      status = 'not_configured';
      detail = 'WHATSAPP_ACCESS_TOKEN or WHATSAPP_PHONE_NUMBER_ID is not configured.';
    } else {
      try {
        const cleanTo = params.recipient.replace(/[^0-9]/g, '');
        const resp = await fetch(
          `https://graph.facebook.com/${waVersion}/${waPhoneId}/messages`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${waToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              messaging_product: 'whatsapp',
              to: cleanTo.length === 10 ? `91${cleanTo}` : cleanTo,
              type: 'text',
              text: { body: params.body },
            }),
          }
        );
        status = resp.ok ? 'sent' : 'failed';
        detail = resp.ok ? 'Accepted by WhatsApp Cloud API' : `WhatsApp HTTP ${resp.status}`;
      } catch (err) {
        status = 'failed';
        detail = err instanceof Error ? err.message : 'WhatsApp network error';
      }
    }
  }

  store.notifications.unshift({
    id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
    channel: params.channel,
    templateKey: params.templateKey,
    recipient: params.recipient,
    subject: params.subject,
    status,
    detail,
    createdAt: new Date().toISOString(),
  });
  if (store.notifications.length > 300) store.notifications.length = 300;
  saveStore();
  return status;
}

async function issueOfficialInvoiceForOrder(order: OrderRecord, paymentRef?: string): Promise<InvoiceRecord> {
  const store = getStore();
  // Idempotent: if invoice already exists for this order, return it unchanged
  if (order.invoiceId) {
    const existing = store.invoices.find((inv) => inv.id === order.invoiceId);
    if (existing) return existing;
  }

  const seq = store.counters.invoiceSeq++;
  const now = new Date();
  const invoiceNumber = formatSequentialInvoiceNumber(store.settings.invoicePrefix || 'LP', seq, now);
  const invoiceDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
  const fullBuyerAddress = [
    order.billing.address,
    order.billing.city,
    order.billing.state,
    order.billing.pinCode,
    order.billing.country,
  ]
    .filter(Boolean)
    .join(', ');

  const calc = calculateInvoiceTotals({
    items: order.items.map((i) => ({
      productId: i.productId,
      name: i.name,
      hsnSac: i.hsnSac,
      quantity: i.quantity,
      unitPricePaise: i.unitPricePaise,
      gstRatePercent: i.gstRatePercent,
    })),
    sellerStateCode: store.settings.stateCode || '36',
    buyerStateCode: order.billing.stateCode || '36',
    discountPaise: order.discountPaise,
    transportPaise: order.transportPaise,
  });

  const invoice: InvoiceRecord = {
    id: `inv-${crypto.randomUUID().slice(0, 10)}`,
    invoiceNumber,
    orderId: order.id,
    orderNumber: order.orderNumber,
    customerId: order.customerId,
    invoiceDate,
    buyerName: order.billing.fullName,
    buyerAddress: fullBuyerAddress,
    buyerState: order.billing.state || 'Telangana',
    buyerStateCode: order.billing.stateCode || '36',
    buyerGstin: order.billing.buyerGstin || '',
    consigneeName: order.billing.fullName,
    consigneeAddress: fullBuyerAddress,
    poNumber: order.orderNumber,
    transportMode: order.orderType === 'digital' ? 'Digital Delivery' : 'Local / Dispatch',
    items: calc.items,
    taxablePaise: calc.taxablePaise,
    discountPaise: calc.discountPaise,
    cgstPaise: calc.cgstPaise,
    sgstPaise: calc.sgstPaise,
    igstPaise: calc.igstPaise,
    roundOffPaise: calc.roundOffPaise,
    transportPaise: calc.transportPaise,
    totalPaise: calc.totalPaise,
    amountInWords: calc.amountInWords,
    paymentReference: paymentRef || order.razorpayPaymentId || '',
    sellerSnapshot: {
      businessName: store.settings.businessName,
      gstin: store.settings.gstin,
      address: store.settings.address,
      bankAccountName: store.settings.bankAccountName,
      bankAccountNumber: store.settings.bankAccountNumber,
      bankBranch: store.settings.bankBranch,
      bankIfscCode: store.settings.bankIfscCode,
    },
    emailDeliveryStatus: 'pending',
    issuedAt: now.toISOString(),
  };

  // Generate and store permanent official PDF snapshot
  const pdfBytes = await generateOfficialInvoicePdf(invoice);
  const pdfPath = resolveSafeFilePath(PRIVATE_INVOICE_DIR, `${invoice.id}.pdf`);
  if (pdfPath) {
    fs.writeFileSync(pdfPath, Buffer.from(pdfBytes));
  }

  // Send customer & admin notifications
  const custEmailStatus = await dispatchNotification({
    channel: 'email',
    templateKey: 'invoice_delivery',
    recipient: order.billing.email,
    subject: `Official Tax Invoice ${invoice.invoiceNumber} – Lakshmi Printers`,
    body: `Dear ${order.billing.fullName},\n\nThank you for your order ${order.orderNumber}. Your official GST Tax Invoice ${invoice.invoiceNumber} for ${formatINR(invoice.totalPaise)} is attached and also available in your Lakshmi Printers account dashboard.`,
    attachmentBase64: Buffer.from(pdfBytes).toString('base64'),
    attachmentName: `${invoice.invoiceNumber.replace(/\//g, '-')}.pdf`,
  });
  invoice.emailDeliveryStatus = custEmailStatus;

  await dispatchNotification({
    channel: 'email',
    templateKey: 'invoice_delivery',
    recipient: store.settings.email,
    subject: `[Admin Copy] Tax Invoice ${invoice.invoiceNumber} Issued`,
    body: `Invoice ${invoice.invoiceNumber} issued to ${invoice.buyerName} (${order.billing.email}) for ${formatINR(invoice.totalPaise)}. Order: ${order.orderNumber}.`,
  });

  store.invoices.unshift(invoice);
  store.settings.nextInvoiceSequence = store.counters.invoiceSeq;
  order.invoiceId = invoice.id;
  order.invoiceNumber = invoice.invoiceNumber;
  order.updatedAt = now.toISOString();
  saveStore();
  return invoice;
}

function upsertCustomerInCrm(params: {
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
  whatsappOptIn?: boolean;
  emailOptIn?: boolean;
}) {
  const store = getStore();
  const now = new Date().toISOString();
  const existing = store.customers.find(
    (c) => c.uid === params.uid || c.email.toLowerCase() === params.email.toLowerCase()
  );
  if (existing) {
    existing.fullName = params.fullName || existing.fullName;
    existing.mobile = params.mobile || existing.mobile;
    if (params.company !== undefined) existing.company = params.company;
    if (params.gstin !== undefined) existing.gstin = params.gstin;
    if (params.address !== undefined) existing.address = params.address;
    if (params.city !== undefined) existing.city = params.city;
    if (params.state !== undefined) existing.state = params.state;
    if (params.stateCode !== undefined) existing.stateCode = params.stateCode;
    if (params.pinCode !== undefined) existing.pinCode = params.pinCode;
    if (params.country !== undefined) existing.country = params.country;
    if (params.whatsappOptIn !== undefined) existing.whatsappOptIn = params.whatsappOptIn;
    if (params.emailOptIn !== undefined) existing.emailOptIn = params.emailOptIn;
    existing.updatedAt = now;
  } else {
    store.customers.unshift({
      uid: params.uid,
      fullName: params.fullName,
      email: params.email,
      mobile: params.mobile,
      company: params.company || '',
      gstin: params.gstin || '',
      address: params.address || '',
      city: params.city || '',
      state: params.state || 'Telangana',
      stateCode: params.stateCode || '36',
      pinCode: params.pinCode || '',
      country: params.country || 'India',
      tags: [],
      notes: '',
      whatsappOptIn: Boolean(params.whatsappOptIn),
      emailOptIn: params.emailOptIn ?? true,
      createdAt: now,
      updatedAt: now,
    });
  }
  saveStore();
}

export function createApiApp(): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Baseline security headers (iframe-compatible for AI Studio preview; Google popup-safe COOP)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    res.setHeader(
      'Content-Security-Policy',
      "frame-ancestors 'self' https://aistudio.google.com https://*.google.com https://*.googleusercontent.com; object-src 'none'; base-uri 'self'"
    );
    next();
  });

  // Raw body capture for Razorpay webhook signature verification
  app.use(
    express.json({
      limit: '2mb',
      verify: (req, _res, buf) => {
        (req as express.Request & { rawBody?: string }).rawBody = buf.toString('utf8');
      },
    })
  );

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, status: 'healthy', service: 'lakshmi-printers', timestamp: new Date().toISOString() });
  });

  // Serve public uploaded assets safely
  app.use('/uploads', express.static(PUBLIC_UPLOAD_DIR, { dotfiles: 'deny', index: false }));

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 25 * 1024 * 1024, files: 5 },
  });

  // ---------------------------------------------------------------------------
  // SEO: Dynamic XML Sitemap & Robots.txt
  // ---------------------------------------------------------------------------
  app.get('/robots.txt', (_req, res) => {
    const baseUrl = process.env.APP_URL || 'https://lakshmiprinters.in';
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /admin/',
        'Disallow: /api/',
        'Disallow: /account',
        `Sitemap: ${baseUrl.replace(/\/$/, '')}/sitemap.xml`,
      ].join('\n')
    );
  });

  app.get('/sitemap.xml', (_req, res) => {
    const store = getStore();
    const base = (process.env.APP_URL || 'https://lakshmiprinters.in').replace(/\/$/, '');
    const staticPaths = [
      '/',
      '/about',
      '/team',
      '/services',
      '/products',
      '/industries',
      '/clients',
      '/portfolio',
      '/gallery',
      '/reviews',
      '/downloads',
      '/store',
      '/request-quote',
      '/appointments',
      '/contact',
      '/track-order',
      '/blog',
      '/faq',
      '/dg-computers',
      '/snatak-dev',
      '/privacy-policy',
      '/terms',
      '/refund-policy',
      '/shipping-policy',
    ];
    const dynamicPaths = [
      ...store.services.filter((s) => s.status === 'published').map((s) => `/services/${s.slug}`),
      ...store.physicalProducts.filter((p) => p.status === 'published').map((p) => `/products/${p.slug}`),
      ...store.digitalProducts.filter((d) => d.status === 'published').map((d) => `/store/${d.slug}`),
      ...store.blogPosts.filter((b) => b.status === 'published').map((b) => `/blog/${b.slug}`),
      ...store.clients.filter((c) => c.status === 'published').map((c) => `/clients/${c.slug}`),
    ];
    const urls = [...new Set([...staticPaths, ...dynamicPaths])];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url><loc>${base}${u}</loc></url>`)
      .join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  });

  // ---------------------------------------------------------------------------
  // PUBLIC BOOTSTRAP & CATALOG ENDPOINTS (Never expose private settings or PII!)
  // ---------------------------------------------------------------------------
  app.get('/api/public/bootstrap', (_req, res) => {
    const store = getStore();
    const {
      bankAccountNumber: _ban,
      bankIfscCode: _ifsc,
      abandonedCheckout: _ac,
      ...publicSettings
    } = store.settings;

    res.json({
      settings: {
        ...publicSettings,
        paymentsEnabled: Boolean(store.settings.paymentsEnabled),
      },
      pages: store.pages.filter((p) => p.status === 'published'),
      services: store.services
        .filter((s) => s.status === 'published')
        .sort((a, b) => a.sortOrder - b.sortOrder),
      physicalProducts: store.physicalProducts.filter((p) => p.status === 'published'),
      digitalProducts: store.digitalProducts.filter((d) => d.status === 'published'),
      downloadCategories: store.downloadCategories
        .filter((c) => c.status === 'published')
        .sort((a, b) => a.sortOrder - b.sortOrder),
      downloadFiles: store.downloadFiles.filter((f) => f.status === 'published'),
      industries: store.industries.sort((a, b) => a.sortOrder - b.sortOrder),
      clients: store.clients.filter((c) => c.status === 'published'),
      employees: store.employees.filter((e) => e.active).sort((a, b) => a.sortOrder - b.sortOrder),
      galleryCategories: store.galleryCategories.sort((a, b) => a.sortOrder - b.sortOrder),
      galleryImages: store.galleryImages
        .filter((g) => g.status === 'published')
        .sort((a, b) => a.sortOrder - b.sortOrder),
      portfolioProjects: store.portfolioProjects.filter((p) => p.status === 'published'),
      reviews: store.reviews.filter((r) => r.status === 'Approved'),
      blogPosts: store.blogPosts.filter((b) => b.status === 'published'),
      integrations: {
        razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
        razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
        razorpayMode: (process.env.RAZORPAY_KEY_ID || '').startsWith('rzp_live_') ? 'live' : 'test',
      },
    });
  });

  // Free public downloads (NO login required; streams real PDF or uploaded file and increments counter)
  app.get('/api/downloads/:id/file', async (req, res) => {
    const store = getStore();
    const file = store.downloadFiles.find((f) => f.id === req.params.id && f.status === 'published');
    if (!file) {
      return res.status(404).json({ error: 'Downloadable resource not found.' });
    }
    file.downloadCount += 1;
    saveStore();

    if (file.storageKey) {
      const safePath = resolveSafeFilePath(PUBLIC_UPLOAD_DIR, file.storageKey);
      if (safePath && fs.existsSync(safePath)) {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="${sanitizeDownloadFilename(path.basename(file.storageKey), 'resource.bin')}"`
        );
        return res.sendFile(safePath);
      }
    }

    // Generate clean branded PDF resource dynamically for starter library documents
    const pdfBytes = await generateResourcePdf({
      title: file.title,
      subtitle: file.description,
      settings: store.settings,
      sections: [
        {
          heading: '1. About Lakshmi Printers (Medchal, Telangana)',
          body: `${store.settings.businessName} (${store.settings.businessType}) is a sole proprietorship founded by ${store.settings.proprietor}. GSTIN: ${store.settings.gstin}. Location: ${store.settings.address}. Open ${store.settings.workingHours}.`,
        },
        {
          heading: '2. Resource Overview',
          body: file.description,
        },
        {
          heading: '3. Artwork & Print Submission Standards',
          body: 'Submit files in CMYK colour mode at 300 DPI with 3mm bleed on all edges and fonts converted to outlines/curves. Supported upload formats: PDF, CDR, PSD, AI, JPG, and PNG up to 25 MB.',
        },
        {
          heading: '4. Contact for Custom Printing Quotations',
          body: `Call or WhatsApp: ${store.settings.phone} | Email: ${store.settings.email} | Website: ${store.settings.website}. Physical printing is custom quoted based on quantity, paper GSM, and finishing.`,
        },
      ],
    });
    const safeName = `${file.id}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    return res.send(Buffer.from(pdfBytes));
  });

  // Free (₹0) Digital Store Product Direct Download (no payment/login required; strictly rejects priced products)
  app.get('/api/store/:id/free-download', rateLimit(30, 60_000), async (req, res) => {
    const store = getStore();
    const product = store.digitalProducts.find(
      (p) => p.id === req.params.id && p.status === 'published'
    );
    if (!product) {
      return res.status(404).json({ error: 'Digital product not found.' });
    }
    if (product.pricePaise > 0) {
      return res.status(403).json({
        error: 'This digital product is priced. Please request pricing on WhatsApp or complete checkout.',
      });
    }

    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const uploadedMeta = store.productFiles.find((pf) => pf.productId === product.id);
    store.downloadLogs.unshift({
      id: `dlog-${crypto.randomUUID().slice(0, 8)}`,
      orderId: 'FREE-0',
      productId: product.id,
      customerId: 'public-free',
      customerEmail: 'free-download',
      fileName: uploadedMeta?.fileName || `${product.slug}.pdf`,
      downloadedAt: new Date().toISOString(),
    });
    if (store.downloadLogs.length > 500) store.downloadLogs.length = 500;
    saveStore();

    if (uploadedMeta) {
      const safePath = resolveSafeFilePath(PRIVATE_UPLOAD_DIR, uploadedMeta.storageKey);
      if (safePath && fs.existsSync(safePath)) {
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="${sanitizeDownloadFilename(uploadedMeta.fileName, 'template.bin')}"`
        );
        return res.sendFile(safePath);
      }
    }

    const pdfBytes = await generateResourcePdf({
      title: `Free Digital Template: ${product.name}`,
      subtitle: `${product.category} · Included Formats: ${product.formats.join(', ')}`,
      settings: store.settings,
      sections: [
        {
          heading: '1. About This Free Resource',
          body: product.description || 'Complimentary digital design resource from Lakshmi Printers.',
        },
        {
          heading: '2. Print & Usage Support',
          body: `Need custom design modifications or bulk printing? Contact Lakshmi Printers on WhatsApp at +91 ${store.settings.phone} or email ${store.settings.email}.`,
        },
      ],
    });
    const safePackName = sanitizeDownloadFilename(`${product.slug}-free.pdf`, 'free-template.pdf');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safePackName}"`);
    return res.send(Buffer.from(pdfBytes));
  });

  // Public Printing Enquiry / Request a Quote submission
  const enquirySchema = z.object({
    customerId: z.string().max(128).optional(),
    customerName: z.string().trim().min(2).max(120),
    companyName: z.string().trim().max(160).optional(),
    email: z.string().trim().email().max(150),
    mobile: z.string().trim().min(7).max(25),
    productName: z.string().trim().min(2).max(140),
    quantity: z.coerce.number().int().min(1).max(10000000),
    dimensions: z.string().max(120).optional(),
    material: z.string().max(120).optional(),
    printingType: z.string().max(120).optional(),
    colorRequirements: z.string().max(120).optional(),
    finishingRequirements: z.string().max(200).optional(),
    designRequirements: z.string().max(200).optional(),
    deliveryAddress: z.string().max(400).optional(),
    city: z.string().max(80).optional(),
    pinCode: z.string().max(12).optional(),
    mapLocation: z.string().max(300).optional(),
    preferredDeliveryDate: z.string().max(30).optional(),
    instructions: z.string().max(3000).optional(),
    artworkFiles: z
      .array(
        z.object({
          id: z.string().max(120),
          originalName: z.string().max(200),
          sizeBytes: z.number(),
          mimeType: z.string().max(100),
        })
      )
      .max(5)
      .optional(),
  });

  app.post('/api/enquiries', rateLimit(20, 60_000), async (req, res) => {
    const parsed = enquirySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please complete all required enquiry fields accurately.', details: parsed.error.flatten() });
    }
    // Verify uploaded artwork IDs genuinely exist in private upload storage (prevents path/id spoofing)
    const verifiedArtworkFiles: Array<{ id: string; originalName: string; sizeBytes: number; mimeType: string }> = [];
    for (const af of parsed.data.artworkFiles || []) {
      const safePath = resolveSafeFilePath(PRIVATE_UPLOAD_DIR, af.id);
      if (!safePath || !fs.existsSync(safePath)) {
        return res.status(400).json({ error: `Uploaded artwork reference "${af.id}" could not be verified.` });
      }
      verifiedArtworkFiles.push({
        id: path.basename(safePath),
        originalName: sanitizeDownloadFilename(af.originalName, path.basename(safePath)),
        sizeBytes: fs.statSync(safePath).size,
        mimeType: af.mimeType,
      });
    }

    // Bind customerId only from verified Firebase ID token if caller provides a signed-in account UID
    const fbUser = await verifyFirebaseIdToken(getBearerToken(req));
    const resolvedCustomerId = fbUser ? fbUser.uid : `lead-${crypto.randomUUID().slice(0, 8)}`;

    const store = getStore();
    const seq = store.counters.enquirySeq++;
    const now = new Date().toISOString();
    const referenceNumber = `LPQ-${new Date().getFullYear()}-${String(seq).padStart(4, '0')}`;
    const record = {
      id: `enq-${crypto.randomUUID().slice(0, 10)}`,
      referenceNumber,
      ...parsed.data,
      customerId: resolvedCustomerId,
      artworkFiles: verifiedArtworkFiles,
      status: 'New' as const,
      createdAt: now,
      updatedAt: now,
    };
    store.enquiries.unshift(record);
    upsertCustomerInCrm({
      uid: resolvedCustomerId,
      fullName: parsed.data.customerName,
      email: parsed.data.email,
      mobile: parsed.data.mobile,
      company: parsed.data.companyName,
      address: parsed.data.deliveryAddress,
      city: parsed.data.city,
      pinCode: parsed.data.pinCode,
    });
    saveStore();

    await dispatchNotification({
      channel: 'email',
      templateKey: 'contact_enquiry',
      recipient: store.settings.email,
      subject: `New Printing Enquiry ${referenceNumber} – ${record.productName}`,
      body: `New quote request from ${record.customerName} (${record.mobile}, ${record.email}) for ${record.productName} (Qty: ${record.quantity}). Reference: ${referenceNumber}.`,
    });

    return res.status(201).json({ enquiry: record });
  });

  // Customer Artwork Upload (validated extension, MIME, size, magic bytes; stored in private storage)
  app.post('/api/files/upload-artwork', rateLimit(15, 60_000), upload.single('file'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });
    const check = validateUploadedFile({
      fileName: req.file.originalname,
      mimeType: req.file.mimetype,
      sizeBytes: req.file.size,
      category: 'artwork',
      headerBytes: new Uint8Array(req.file.buffer.subarray(0, 16)),
    });
    if (!check.valid) {
      return res.status(400).json({ error: check.reason });
    }
    const ext = path.extname(req.file.originalname).toLowerCase();
    const storageKey = `artwork-${crypto.randomUUID().slice(0, 12)}${ext}`;
    const target = resolveSafeFilePath(PRIVATE_UPLOAD_DIR, storageKey);
    if (!target) return res.status(400).json({ error: 'Invalid upload destination.' });
    fs.writeFileSync(target, req.file.buffer);
    return res.status(201).json({
      file: {
        id: storageKey,
        originalName: sanitizeDownloadFilename(req.file.originalname, storageKey),
        sizeBytes: req.file.size,
        mimeType: req.file.mimetype,
      },
    });
  });

  // Public Appointment Booking (prevents overlapping confirmed slots!)
  const appointmentSchema = z.object({
    customerId: z.string().max(128).optional(),
    customerName: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(150),
    mobile: z.string().trim().min(7).max(25),
    appointmentType: z.string().trim().min(2).max(100),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    timeSlot: z.string().trim().min(3).max(30),
    requirements: z.string().max(1500).default(''),
  });

  app.get('/api/appointments/availability', (req, res) => {
    const date = String(req.query.date || '');
    const store = getStore();
    const bookedSlots = store.appointments
      .filter((a) => a.date === date && (a.status === 'Confirmed' || a.status === 'Pending'))
      .map((a) => a.timeSlot);
    res.json({ date, bookedSlots });
  });

  app.post('/api/appointments', rateLimit(15, 60_000), async (req, res) => {
    const parsed = appointmentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid appointment details.', details: parsed.error.flatten() });
    }
    const store = getStore();
    const conflict = store.appointments.find(
      (a) => a.date === parsed.data.date && a.timeSlot === parsed.data.timeSlot && a.status === 'Confirmed'
    );
    if (conflict) {
      return res.status(409).json({ error: 'Selected date and time slot is already confirmed for another client. Please choose another slot.' });
    }
    const fbUser = await verifyFirebaseIdToken(getBearerToken(req));
    const resolvedCustomerId = fbUser ? fbUser.uid : `lead-${crypto.randomUUID().slice(0, 8)}`;

    const seq = store.counters.appointmentSeq++;
    const now = new Date().toISOString();
    const bookingRef = `LPA-${new Date().getFullYear()}-${String(seq).padStart(4, '0')}`;
    const record = {
      id: `apt-${crypto.randomUUID().slice(0, 10)}`,
      bookingRef,
      ...parsed.data,
      customerId: resolvedCustomerId,
      status: 'Pending' as const,
      createdAt: now,
      updatedAt: now,
    };
    store.appointments.unshift(record);
    upsertCustomerInCrm({
      uid: resolvedCustomerId,
      fullName: parsed.data.customerName,
      email: parsed.data.email,
      mobile: parsed.data.mobile,
    });
    saveStore();

    await dispatchNotification({
      channel: 'email',
      templateKey: 'appointment',
      recipient: store.settings.email,
      subject: `New Appointment Booking ${bookingRef}`,
      body: `${record.customerName} (${record.mobile}) requested a ${record.appointmentType} appointment on ${record.date} at ${record.timeSlot}.`,
    });

    return res.status(201).json({ appointment: record });
  });

  // Public Review Submission (always starts as Pending & verifiedPurchase=false)
  const reviewSchema = z.object({
    customerName: z.string().trim().min(2).max(120),
    company: z.string().trim().max(140).optional(),
    rating: z.coerce.number().int().min(1).max(5),
    review: z.string().trim().min(10).max(1500),
  });

  app.post('/api/reviews', rateLimit(10, 60_000), (req, res) => {
    const parsed = reviewSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please enter your name, rating (1–5), and review (at least 10 characters).' });
    }
    const store = getStore();
    const record = {
      id: `rev-${crypto.randomUUID().slice(0, 10)}`,
      ...parsed.data,
      verifiedPurchase: false,
      status: 'Pending' as const,
      createdAt: new Date().toISOString(),
    };
    store.reviews.unshift(record);
    saveStore();
    return res.status(201).json({ review: record });
  });

  // Public Order / Quote Tracker (lookup by exact order/quote number + email/phone verification so no PII leaks)
  app.post('/api/track', rateLimit(25, 60_000), (req, res) => {
    const reference = String(req.body?.reference || '').trim().toUpperCase();
    const contact = String(req.body?.contact || '').trim().toLowerCase();
    if (!reference || !contact) {
      return res.status(400).json({ error: 'Enter both your Order/Quote Reference Number and your Email or Mobile.' });
    }
    const store = getStore();
    const order = store.orders.find(
      (o) =>
        o.orderNumber.toUpperCase() === reference &&
        (o.billing.email.toLowerCase() === contact || o.billing.mobile.includes(contact))
    );
    if (order) {
      return res.json({
        type: 'order',
        reference: order.orderNumber,
        status: order.status,
        orderType: order.orderType,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
        itemCount: order.items.length,
        totalPaise: order.totalPaise,
        invoiceNumber: order.invoiceNumber,
        trackingNotes: order.trackingNotes || 'Order recorded with Lakshmi Printers.',
      });
    }
    const enquiry = store.enquiries.find(
      (e) =>
        e.referenceNumber.toUpperCase() === reference &&
        (e.email.toLowerCase() === contact || e.mobile.includes(contact))
    );
    if (enquiry) {
      return res.json({
        type: 'enquiry',
        reference: enquiry.referenceNumber,
        status: enquiry.status,
        productName: enquiry.productName,
        quantity: enquiry.quantity,
        createdAt: enquiry.createdAt,
        updatedAt: enquiry.updatedAt,
      });
    }
    return res.status(404).json({ error: 'No matching order or quotation found with those details.' });
  });

  // ---------------------------------------------------------------------------
  // CHECKOUT, RAZORPAY PAYMENTS, WEBHOOKS & SIGNED DIGITAL DOWNLOADS
  // ---------------------------------------------------------------------------
  const checkoutSchema = z.object({
    customerId: z.string().min(1).max(128),
    items: z
      .array(
        z.object({
          productId: z.string().min(1),
          quantity: z.number().int().min(1).max(50),
        })
      )
      .min(1),
    billing: z.object({
      fullName: z.string().trim().min(2).max(120),
      email: z.string().trim().email().max(150),
      mobile: z.string().trim().min(7).max(25),
      address: z.string().trim().min(4).max(400),
      city: z.string().trim().min(2).max(80),
      state: z.string().trim().min(2).max(80),
      stateCode: z.string().trim().min(2).max(5),
      pinCode: z.string().trim().min(4).max(12),
      country: z.string().trim().min(2).max(60).default('India'),
      buyerGstin: z.string().trim().max(20).optional(),
      orderNotes: z.string().trim().max(500).optional(),
    }),
    marketingConsent: z.boolean().optional(),
  });

  // Abandoned Checkout Capture (strictly requires verified signed-in customer + explicit consent!)
  app.post('/api/checkout/abandon', async (req, res) => {
    const fbUser = await verifyFirebaseIdToken(getBearerToken(req));
    if (!fbUser) {
      return res.status(401).json({ error: 'Authentication required to track saved checkout.' });
    }
    const { customerId, customerName, email, mobile, items, totalPaise, consentGiven } = req.body || {};
    if (customerId && customerId !== fbUser.uid) {
      return res.status(403).json({ error: 'You cannot record abandoned checkouts for another customer.' });
    }
    if (!email || consentGiven !== true || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Abandoned checkout tracking requires an identified customer and explicit communication consent.' });
    }
    const store = getStore();
    const now = new Date().toISOString();
    const existing = store.abandonedCheckouts.find(
      (a) => a.customerId === fbUser.uid && a.status === 'abandoned'
    );
    if (existing) {
      existing.items = items;
      existing.totalPaise = Number(totalPaise) || 0;
      existing.updatedAt = now;
    } else {
      store.abandonedCheckouts.unshift({
        id: `abn-${crypto.randomUUID().slice(0, 10)}`,
        customerId: fbUser.uid,
        customerName: String(customerName || ''),
        email: String(email),
        mobile: String(mobile || ''),
        items,
        totalPaise: Number(totalPaise) || 0,
        consentGiven: true,
        status: 'abandoned',
        remindersSent: 0,
        createdAt: now,
        updatedAt: now,
      });
    }
    saveStore();
    return res.json({ tracked: true });
  });

  // Step 1 & 2 of Payment Workflow: Create Pending Order + Server-Side Razorpay Order
  // NEVER trusts frontend prices, taxes, or totals — recomputes strictly from catalog!
  app.post('/api/payments/create-order', rateLimit(20, 60_000), async (req, res) => {
    const parsed = checkoutSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please verify all billing details before checkout.', details: parsed.error.flatten() });
    }

    // Prevent customer impersonation: registered UIDs require a verified Firebase Bearer token;
    // unauthenticated guest checkouts receive a fresh opaque guest session identity.
    const fbUser = await verifyFirebaseIdToken(getBearerToken(req));
    let resolvedCustomerId: string;
    if (fbUser) {
      resolvedCustomerId = fbUser.uid;
    } else if (parsed.data.customerId.startsWith('guest-')) {
      resolvedCustomerId = `guest-${crypto.randomUUID().slice(0, 12)}`;
    } else {
      return res.status(401).json({ error: 'Please sign in to check out with your customer account, or continue as a guest.' });
    }

    const store = getStore();
    if (!store.settings.paymentsEnabled && !process.env.RAZORPAY_KEY_ID) {
      return res.status(400).json({
        error: 'Online payments are currently paused. Please request pricing via WhatsApp or download free (₹0) items directly.',
      });
    }
    const resolvedItems: Array<{
      productId: string;
      name: string;
      hsnSac: string;
      quantity: number;
      unitPricePaise: number;
      gstRatePercent: number;
    }> = [];

    for (const reqItem of parsed.data.items) {
      const product = store.digitalProducts.find(
        (d) => d.id === reqItem.productId && d.status === 'published'
      );
      if (!product) {
        return res.status(404).json({ error: `Digital product "${reqItem.productId}" is unavailable.` });
      }
      const effectivePrice =
        product.discountPricePaise && product.discountPricePaise > 0 && product.discountPricePaise < product.pricePaise
          ? product.discountPricePaise
          : product.pricePaise;
      resolvedItems.push({
        productId: product.id,
        name: product.name,
        hsnSac: product.hsnSac || store.settings.defaultDigitalHsnSac,
        quantity: reqItem.quantity,
        unitPricePaise: effectivePrice,
        gstRatePercent: product.gstRatePercent ?? store.settings.defaultDigitalGstRate,
      });
    }

    const calc = calculateInvoiceTotals({
      items: resolvedItems,
      sellerStateCode: store.settings.stateCode || '36',
      buyerStateCode: parsed.data.billing.stateCode || '36',
    });

    const seq = store.counters.orderSeq++;
    const now = new Date().toISOString();
    const orderNumber = `LP-ORD-${new Date().getFullYear()}-${String(seq).padStart(4, '0')}`;

    // Attempt real Razorpay Order creation if credentials exist in process.env
    const rzpKeyId = process.env.RAZORPAY_KEY_ID || '';
    const rzpKeySecret = process.env.RAZORPAY_KEY_SECRET || '';
    let razorpayOrderId = '';
    let razorpayMode: 'live' | 'test' = 'test';
    let razorpayConfigured = false;

    if (rzpKeyId && rzpKeySecret) {
      razorpayConfigured = true;
      razorpayMode = rzpKeyId.startsWith('rzp_live_') ? 'live' : 'test';
      try {
        const authBasic = Buffer.from(`${rzpKeyId}:${rzpKeySecret}`).toString('base64');
        const rzpResp = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authBasic}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: calc.totalPaise,
            currency: 'INR',
            receipt: orderNumber,
            notes: {
              customerEmail: parsed.data.billing.email,
              business: 'Lakshmi Printers',
            },
          }),
        });
        if (!rzpResp.ok) {
          const errBody = await rzpResp.text();
          return res.status(502).json({ error: `Razorpay order creation failed: ${errBody}` });
        }
        const rzpJson = (await rzpResp.json()) as { id: string };
        razorpayOrderId = rzpJson.id;
      } catch (err) {
        return res.status(502).json({
          error: err instanceof Error ? err.message : 'Unable to reach Razorpay API.',
        });
      }
    } else {
      // Unconfigured test-mode order reference (never treated as paid unless verified)
      razorpayOrderId = `order_test_${crypto.randomBytes(6).toString('hex')}`;
    }

    const order: OrderRecord = {
      id: `ord-${crypto.randomUUID().slice(0, 10)}`,
      orderNumber,
      customerId: resolvedCustomerId,
      billing: parsed.data.billing,
      orderType: 'digital',
      status: 'pending',
      items: calc.items,
      subtotalPaise: calc.subtotalPaise,
      discountPaise: calc.discountPaise,
      cgstPaise: calc.cgstPaise,
      sgstPaise: calc.sgstPaise,
      igstPaise: calc.igstPaise,
      taxPaise: calc.taxPaise,
      transportPaise: calc.transportPaise,
      roundOffPaise: calc.roundOffPaise,
      totalPaise: calc.totalPaise,
      razorpayOrderId,
      downloadCountUsed: {},
      createdAt: now,
      updatedAt: now,
    };

    const payment: PaymentRecord = {
      id: `pay-${crypto.randomUUID().slice(0, 10)}`,
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerId: order.customerId,
      customerName: order.billing.fullName,
      razorpayOrderId,
      amountPaise: order.totalPaise,
      method: 'Razorpay',
      mode: razorpayMode,
      status: 'pending',
      createdAt: now,
    };

    store.orders.unshift(order);
    store.payments.unshift(payment);
    upsertCustomerInCrm({
      uid: resolvedCustomerId,
      fullName: parsed.data.billing.fullName,
      email: parsed.data.billing.email,
      mobile: parsed.data.billing.mobile,
      gstin: parsed.data.billing.buyerGstin,
      address: parsed.data.billing.address,
      city: parsed.data.billing.city,
      state: parsed.data.billing.state,
      stateCode: parsed.data.billing.stateCode,
      pinCode: parsed.data.billing.pinCode,
      country: parsed.data.billing.country,
      whatsappOptIn: Boolean(parsed.data.marketingConsent),
    });
    saveStore();

    const checkoutSessionToken = createCheckoutSessionToken(
      {
        orderId: order.id,
        customerId: order.customerId,
        expiresAt: Date.now() + 2 * 60 * 60 * 1000,
      },
      DOWNLOAD_SIGNING_SECRET
    );

    return res.status(201).json({
      order,
      checkoutSessionToken,
      razorpay: {
        configured: razorpayConfigured,
        mode: razorpayMode,
        keyId: rzpKeyId,
        orderId: razorpayOrderId,
        amountPaise: order.totalPaise,
        currency: 'INR',
      },
    });
  });

  // Step 5-12: Verify Live/Test Razorpay Signature Server-Side (with Ownership, Idempotency & Amount Checks)
  app.post('/api/payments/verify', rateLimit(20, 60_000), async (req, res) => {
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature, method } = req.body || {};
    const store = getStore();
    const order = store.orders.find((o) => o.id === orderId && o.razorpayOrderId === razorpayOrderId);
    if (!order) return res.status(404).json({ error: 'Order not found.' });

    const authz = await authorizeRequestOwnership(req, order.customerId, order.id);
    if (!authz.ok) {
      return res.status(403).json({ error: 'Not authorized to verify payment for this order.' });
    }

    // Idempotent handling if already paid
    if (order.status === 'paid' || order.status === 'completed') {
      if (order.razorpayPaymentId === String(razorpayPaymentId || '')) {
        const existingInvoice = store.invoices.find((inv) => inv.id === order.invoiceId);
        return res.json({ verified: true, order, invoice: existingInvoice });
      }
      return res.status(409).json({ error: 'This order has already been paid and invoiced.' });
    }

    const rzpKeyId = process.env.RAZORPAY_KEY_ID || '';
    const rzpKeySecret = process.env.RAZORPAY_KEY_SECRET || '';
    if (!rzpKeySecret) {
      return res.status(400).json({
        error: 'RAZORPAY_KEY_SECRET is not configured on the server. Live Razorpay verification cannot proceed without credentials.',
      });
    }

    const valid = verifyRazorpayPaymentSignature({
      razorpayOrderId: String(razorpayOrderId || ''),
      razorpayPaymentId: String(razorpayPaymentId || ''),
      razorpaySignature: String(razorpaySignature || ''),
      keySecret: rzpKeySecret,
    });

    if (!valid) {
      const payRec = store.payments.find((p) => p.orderId === order.id);
      if (payRec) {
        payRec.status = 'failed';
        payRec.failureReason = 'Invalid Razorpay signature';
      }
      order.status = 'failed';
      order.updatedAt = new Date().toISOString();
      saveStore();
      return res.status(400).json({ error: 'Payment signature verification failed. Files remain locked.' });
    }

    // Cross-check payment amount, currency & order linkage with Razorpay API when keys are active
    if (rzpKeyId && rzpKeySecret && process.env.NODE_ENV !== 'test') {
      try {
        const authBasic = Buffer.from(`${rzpKeyId}:${rzpKeySecret}`).toString('base64');
        const pResp = await fetch(
          `https://api.razorpay.com/v1/payments/${encodeURIComponent(String(razorpayPaymentId))}`,
          { headers: { Authorization: `Basic ${authBasic}` } }
        );
        if (!pResp.ok) {
          return res.status(502).json({ error: 'Unable to confirm payment details with Razorpay.' });
        }
        const pData = (await pResp.json()) as {
          amount?: number;
          currency?: string;
          status?: string;
          order_id?: string;
          method?: string;
        };
        if (
          pData.order_id !== razorpayOrderId ||
          pData.currency !== 'INR' ||
          pData.amount !== order.totalPaise ||
          !['captured', 'authorized'].includes(pData.status || '')
        ) {
          return res.status(400).json({ error: 'Payment amount or status mismatch detected. Files remain locked.' });
        }
      } catch {
        return res.status(502).json({ error: 'Razorpay verification request failed.' });
      }
    }

    order.status = 'paid';
    order.razorpayPaymentId = String(razorpayPaymentId);
    order.updatedAt = new Date().toISOString();
    const payRec = store.payments.find((p) => p.orderId === order.id);
    if (payRec) {
      payRec.status = 'captured';
      payRec.razorpayPaymentId = String(razorpayPaymentId);
      payRec.method = String(method || 'Razorpay');
    }

    // Cancel any abandoned checkout reminders for this customer
    for (const ab of store.abandonedCheckouts) {
      if (ab.customerId === order.customerId && ab.status === 'abandoned') {
        ab.status = 'recovered';
        ab.updatedAt = new Date().toISOString();
      }
    }

    const invoice = await issueOfficialInvoiceForOrder(order, String(razorpayPaymentId));
    saveStore();

    return res.json({ verified: true, order, invoice });
  });

  // Explicit Sandbox Simulation (ONLY available when Razorpay API credentials are NOT configured!)
  // Supports testing BOTH successful verification AND failed payment rejection!
  app.post('/api/payments/test-outcome', rateLimit(20, 60_000), async (req, res) => {
    const rzpKeyId = process.env.RAZORPAY_KEY_ID || '';
    const rzpKeySecret = process.env.RAZORPAY_KEY_SECRET || '';
    if (rzpKeyId && rzpKeySecret) {
      return res.status(403).json({
        error: 'Sandbox simulation is disabled when Razorpay API keys are configured. Complete payment via Razorpay Checkout.',
      });
    }
    const { orderId, outcome, method } = req.body || {};
    const store = getStore();
    const order = store.orders.find((o) => o.id === orderId);
    if (!order) return res.status(404).json({ error: 'Order not found.' });

    const authz = await authorizeRequestOwnership(req, order.customerId, order.id);
    if (!authz.ok) {
      return res.status(403).json({ error: 'Not authorized to confirm this checkout session.' });
    }
    if (order.status !== 'pending') {
      return res.status(400).json({ error: `Order is already in "${order.status}" state.` });
    }

    const payRec = store.payments.find((p) => p.orderId === order.id);
    if (outcome === 'failed') {
      order.status = 'failed';
      order.updatedAt = new Date().toISOString();
      if (payRec) {
        payRec.status = 'failed';
        payRec.failureReason = 'Simulated test payment failure';
      }
      saveStore();
      return res.json({ verified: false, order, message: 'Payment failed. Digital files remain locked.' });
    }

    if (outcome !== 'success') {
      return res.status(400).json({ error: 'Outcome must be "success" or "failed".' });
    }

    // Perform full server-side HMAC test verification flow
    const testSecret = DOWNLOAD_SIGNING_SECRET;
    const testPaymentId = `pay_test_${crypto.randomBytes(6).toString('hex')}`;
    const generatedSig = crypto
      .createHmac('sha256', testSecret)
      .update(`${order.razorpayOrderId}|${testPaymentId}`)
      .digest('hex');

    const sigOk = verifyRazorpayPaymentSignature({
      razorpayOrderId: order.razorpayOrderId || '',
      razorpayPaymentId: testPaymentId,
      razorpaySignature: generatedSig,
      keySecret: testSecret,
    });
    if (!sigOk) {
      return res.status(500).json({ error: 'Internal HMAC verification error.' });
    }

    order.status = 'paid';
    order.razorpayPaymentId = testPaymentId;
    order.updatedAt = new Date().toISOString();
    if (payRec) {
      payRec.status = 'captured';
      payRec.razorpayPaymentId = testPaymentId;
      payRec.method = String(method || 'UPI (Test Mode)');
    }
    for (const ab of store.abandonedCheckouts) {
      if (ab.customerId === order.customerId && ab.status === 'abandoned') {
        ab.status = 'recovered';
        ab.updatedAt = new Date().toISOString();
      }
    }

    const invoice = await issueOfficialInvoiceForOrder(order, testPaymentId);
    saveStore();
    return res.json({ verified: true, testMode: true, order, invoice });
  });

  // Razorpay Webhook Endpoint with HMAC Verification, Amount Check & Idempotency
  app.post('/api/payments/webhook', async (req, res) => {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
    const signature = String(req.headers['x-razorpay-signature'] || '');
    const rawBody = (req as express.Request & { rawBody?: string }).rawBody || JSON.stringify(req.body);

    if (!webhookSecret) {
      return res.status(503).json({ error: 'RAZORPAY_WEBHOOK_SECRET not configured.' });
    }
    if (!verifyRazorpayWebhookSignature({ rawBody, signature, webhookSecret })) {
      return res.status(401).json({ error: 'Invalid webhook signature.' });
    }

    const eventType = String(req.body?.event || '');
    const entity = req.body?.payload?.payment?.entity;
    const refundEntity = req.body?.payload?.refund?.entity;
    const rawEventId = String(
      req.headers['x-razorpay-event-id'] || (entity?.id ? `${eventType}:${entity.id}` : '')
    );
    const store = getStore();
    if (rawEventId && store.processedWebhookEvents.includes(rawEventId)) {
      return res.json({ status: 'already_processed' });
    }

    if (eventType === 'payment.captured' && entity?.order_id) {
      const order = store.orders.find((o) => o.razorpayOrderId === entity.order_id);
      if (
        order &&
        order.status !== 'paid' &&
        entity.amount === order.totalPaise &&
        entity.currency === 'INR'
      ) {
        order.status = 'paid';
        order.razorpayPaymentId = entity.id;
        order.updatedAt = new Date().toISOString();
        const payRec = store.payments.find((p) => p.orderId === order.id);
        if (payRec) {
          payRec.status = 'captured';
          payRec.razorpayPaymentId = entity.id;
          payRec.method = entity.method || 'Razorpay';
        }
        await issueOfficialInvoiceForOrder(order, entity.id);
      }
    } else if (eventType === 'payment.failed' && entity?.order_id) {
      const order = store.orders.find((o) => o.razorpayOrderId === entity.order_id);
      if (order && order.status === 'pending') {
        order.status = 'failed';
        order.updatedAt = new Date().toISOString();
        const payRec = store.payments.find((p) => p.orderId === order.id);
        if (payRec) {
          payRec.status = 'failed';
          payRec.failureReason = String(entity.error_description || 'Payment failed at gateway');
        }
      }
    } else if ((eventType === 'refund.processed' || eventType === 'refund.created') && refundEntity?.payment_id) {
      const order = store.orders.find((o) => o.razorpayPaymentId === refundEntity.payment_id);
      if (order) {
        order.status = 'refunded';
        order.updatedAt = new Date().toISOString();
        const payRec = store.payments.find((p) => p.orderId === order.id);
        if (payRec) payRec.status = 'refunded';
      }
    }

    if (rawEventId) {
      store.processedWebhookEvents.push(rawEventId);
      if (store.processedWebhookEvents.length > 500) store.processedWebhookEvents.shift();
      saveStore();
    }
    return res.json({ status: 'ok' });
  });

  // Customer Account Data Endpoint (strictly authenticated via Firebase Bearer Token or Admin Session!)
  app.get('/api/customer/dashboard', async (req, res) => {
    const requestedCustomerId = String(req.query.customerId || '').trim();
    const bearer = getBearerToken(req);
    const adminCheck = await verifyAdminAccessToken(bearer);
    const fbUser = adminCheck.valid ? null : await verifyFirebaseIdToken(bearer);

    if (!adminCheck.valid && !fbUser) {
      return res.status(401).json({ error: 'Customer authentication required.' });
    }
    if (!adminCheck.valid && fbUser && requestedCustomerId && requestedCustomerId !== fbUser.uid) {
      return res.status(403).json({ error: 'You are not authorized to access another customer account.' });
    }

    const customerId = adminCheck.valid ? requestedCustomerId : fbUser!.uid;
    const email = adminCheck.valid
      ? String(req.query.email || '').trim().toLowerCase()
      : fbUser!.email;
    if (!customerId) {
      return res.status(400).json({ error: 'customerId is required.' });
    }

    const store = getStore();
    const profile = store.customers.find(
      (c) => c.uid === customerId || (email && c.email.toLowerCase() === email)
    );
    const orders = store.orders.filter(
      (o) => o.customerId === customerId || (email && o.billing.email.toLowerCase() === email)
    );
    const payments = store.payments.filter((p) => p.customerId === customerId);
    const invoices = store.invoices.filter((i) => i.customerId === customerId);
    const enquiries = store.enquiries.filter(
      (e) => e.customerId === customerId || (email && e.email.toLowerCase() === email)
    );
    const quotations = store.quotations.filter(
      (q) => q.customerId === customerId || (email && q.customerEmail.toLowerCase() === email)
    );
    const appointments = store.appointments.filter(
      (a) => a.customerId === customerId || (email && a.email.toLowerCase() === email)
    );
    const downloadLogs = store.downloadLogs.filter((d) => d.customerId === customerId);

    res.json({ profile, orders, payments, invoices, enquiries, quotations, appointments, downloadLogs });
  });

  const customerProfileUpdateSchema = z.object({
    uid: z.string().min(1).max(128).optional(),
    fullName: z.string().trim().min(1).max(120),
    email: z.string().trim().email().max(150).optional(),
    mobile: z.string().trim().max(25).optional(),
    company: z.string().trim().max(160).optional(),
    gstin: z.string().trim().max(20).optional(),
    address: z.string().trim().max(400).optional(),
    city: z.string().trim().max(80).optional(),
    state: z.string().trim().max(80).optional(),
    stateCode: z.string().trim().max(5).optional(),
    pinCode: z.string().trim().max(12).optional(),
    country: z.string().trim().max(60).optional(),
    whatsappOptIn: z.boolean().optional(),
    emailOptIn: z.boolean().optional(),
  });

  app.put('/api/customer/profile', async (req, res) => {
    const fbUser = await verifyFirebaseIdToken(getBearerToken(req));
    if (!fbUser) {
      return res.status(401).json({ error: 'Customer authentication required.' });
    }
    const parsed = customerProfileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid profile details.', details: parsed.error.flatten() });
    }
    if (parsed.data.uid && parsed.data.uid !== fbUser.uid) {
      return res.status(403).json({ error: 'Cannot modify another customer profile.' });
    }

    upsertCustomerInCrm({
      uid: fbUser.uid,
      fullName: parsed.data.fullName,
      email: fbUser.email || parsed.data.email || '',
      mobile: parsed.data.mobile || '',
      company: parsed.data.company,
      gstin: parsed.data.gstin,
      address: parsed.data.address,
      city: parsed.data.city,
      state: parsed.data.state,
      stateCode: parsed.data.stateCode,
      pinCode: parsed.data.pinCode,
      country: parsed.data.country,
      whatsappOptIn: parsed.data.whatsappOptIn,
      emailOptIn: parsed.data.emailOptIn,
    });
    const store = getStore();
    const profile = store.customers.find((c) => c.uid === fbUser.uid);
    res.json({ profile });
  });

  // DPDP Act: Customer personal data JSON export
  app.get('/api/customer/export', async (req, res) => {
    const fbUser = await verifyFirebaseIdToken(getBearerToken(req));
    if (!fbUser) return res.status(401).json({ error: 'Customer authentication required.' });
    const store = getStore();
    const payload = {
      exportedAt: new Date().toISOString(),
      accountUid: fbUser.uid,
      accountEmail: fbUser.email,
      profile: store.customers.find((c) => c.uid === fbUser.uid) || null,
      orders: store.orders.filter((o) => o.customerId === fbUser.uid || o.billing.email.toLowerCase() === fbUser.email),
      invoices: store.invoices.filter((i) => i.customerId === fbUser.uid),
      enquiries: store.enquiries.filter((e) => e.customerId === fbUser.uid || e.email.toLowerCase() === fbUser.email),
      quotations: store.quotations.filter((q) => q.customerId === fbUser.uid || q.customerEmail.toLowerCase() === fbUser.email),
      appointments: store.appointments.filter((a) => a.customerId === fbUser.uid || a.email.toLowerCase() === fbUser.email),
    };
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="lakshmi-printers-my-data.json"');
    res.setHeader('Cache-Control', 'no-store');
    return res.send(JSON.stringify(payload, null, 2));
  });

  // DPDP Act: Customer account deletion / PII anonymization (preserves statutory GST tax invoices)
  app.post('/api/customer/delete', async (req, res) => {
    const fbUser = await verifyFirebaseIdToken(getBearerToken(req));
    if (!fbUser) return res.status(401).json({ error: 'Customer authentication required.' });
    const store = getStore();
    store.customers = store.customers.filter((c) => c.uid !== fbUser.uid);
    store.abandonedCheckouts = store.abandonedCheckouts.filter((a) => a.customerId !== fbUser.uid);
    for (const apt of store.appointments) {
      if (apt.customerId === fbUser.uid && apt.status === 'Pending') {
        apt.status = 'Cancelled';
        apt.updatedAt = new Date().toISOString();
      }
    }
    saveStore();
    appendActivityLog(fbUser.email, 'Customer Account Deleted', 'Privacy', `Anonymized CRM profile & active consents for ${fbUser.uid}`);
    return res.json({ deleted: true });
  });

  // Customer accepts or rejects a Sent quotation (authenticated & owner-verified)
  app.post('/api/customer/quotations/:id/respond', async (req, res) => {
    const fbUser = await verifyFirebaseIdToken(getBearerToken(req));
    if (!fbUser) {
      return res.status(401).json({ error: 'Customer authentication required.' });
    }
    const { decision } = req.body || {};
    if (!['Accepted', 'Rejected'].includes(decision)) {
      return res.status(400).json({ error: 'Decision must be Accepted or Rejected.' });
    }
    const store = getStore();
    const quote = store.quotations.find((q) => q.id === req.params.id);
    if (!quote) return res.status(404).json({ error: 'Quotation not found.' });

    const ownsQuote =
      (quote.customerId && quote.customerId === fbUser.uid) ||
      (!quote.customerId && quote.customerEmail.toLowerCase() === fbUser.email);
    if (!ownsQuote) {
      return res.status(403).json({ error: 'Not authorized for this quotation.' });
    }
    if (quote.status !== 'Sent') {
      return res.status(400).json({ error: 'Only sent quotations can be accepted or rejected.' });
    }
    quote.status = decision;
    quote.updatedAt = new Date().toISOString();
    const enq = store.enquiries.find((e) => e.id === quote.enquiryId);
    if (enq) {
      enq.status = decision;
      enq.updatedAt = quote.updatedAt;
    }
    saveStore();
    res.json({ quotation: quote });
  });

  // Generate Short-Lived Signed Download Link (strictly verifies authenticated ownership + payment + download limits!)
  app.post('/api/files/sign-download', async (req, res) => {
    const { resourceType, resourceId, orderId } = req.body || {};
    const store = getStore();
    const bearer = getBearerToken(req);
    const adminCheck = await verifyAdminAccessToken(bearer);
    let authorizedActorId = adminCheck.valid ? 'admin' : '';

    if (resourceType === 'paid_product') {
      const order = store.orders.find((o) => o.id === orderId);
      if (!order || !['paid', 'completed'].includes(order.status)) {
        return res.status(403).json({ error: 'Payment must be verified before downloading paid digital files.' });
      }
      const authz = await authorizeRequestOwnership(req, order.customerId, order.id);
      if (!authz.ok) {
        return res.status(403).json({ error: 'You are not authorized to download files for this order.' });
      }
      authorizedActorId = authz.uid || order.customerId;
      const lineItem = order.items.find((i) => i.productId === resourceId);
      if (!lineItem) {
        return res.status(403).json({ error: 'This product is not part of the verified order.' });
      }
      const product = store.digitalProducts.find((p) => p.id === resourceId);
      const limit = product?.downloadLimit ?? 5;
      const used = order.downloadCountUsed?.[resourceId] ?? 0;
      if (!adminCheck.valid && used >= limit) {
        return res.status(403).json({ error: `Download limit (${limit}) reached for this product. Contact Lakshmi Printers support if you need a reset.` });
      }
    } else if (resourceType === 'invoice') {
      const inv = store.invoices.find((i) => i.id === resourceId);
      if (!inv) return res.status(404).json({ error: 'Invoice not found.' });
      const authz = await authorizeRequestOwnership(req, inv.customerId, inv.orderId);
      if (!authz.ok) {
        return res.status(403).json({ error: 'Not authorized to download this invoice.' });
      }
      authorizedActorId = authz.uid || inv.customerId;
    } else if (resourceType === 'quotation') {
      const q = store.quotations.find((x) => x.id === resourceId);
      if (!q) return res.status(404).json({ error: 'Quotation not found.' });
      const fbUser = adminCheck.valid ? null : await verifyFirebaseIdToken(bearer);
      const owns =
        adminCheck.valid ||
        (fbUser &&
          ((q.customerId && q.customerId === fbUser.uid) ||
            q.customerEmail.toLowerCase() === fbUser.email));
      if (!owns) {
        return res.status(403).json({ error: 'Not authorized to download this quotation.' });
      }
      authorizedActorId = adminCheck.valid ? 'admin' : fbUser!.uid;
    } else if (resourceType === 'artwork') {
      if (!adminCheck.valid) {
        return res.status(403).json({ error: 'Only the administrator may download customer artwork.' });
      }
    } else {
      return res.status(400).json({ error: 'Invalid resourceType.' });
    }

    const token = createSignedDownloadToken(
      {
        resourceType,
        resourceId,
        orderId,
        userId: authorizedActorId,
        expiresAt: Date.now() + 5 * 60 * 1000, // 5-minute signed link
      },
      DOWNLOAD_SIGNING_SECRET
    );
    return res.json({ url: `/api/files/download/${token}`, expiresInSeconds: 300 });
  });

  // Serve Signed Private File Download
  app.get('/api/files/download/:token', async (req, res) => {
    const verification = verifySignedDownloadToken(req.params.token, DOWNLOAD_SIGNING_SECRET);
    if (!verification.valid || !verification.payload) {
      return res.status(403).json({ error: verification.reason || 'Invalid or expired download link.' });
    }
    const { resourceType, resourceId, orderId, userId } = verification.payload;
    const store = getStore();

    res.setHeader('Cache-Control', 'no-store');

    if (resourceType === 'invoice') {
      const invoice = store.invoices.find((i) => i.id === resourceId);
      if (!invoice) return res.status(404).json({ error: 'Invoice not found.' });
      const pdfPath = resolveSafeFilePath(PRIVATE_INVOICE_DIR, `${invoice.id}.pdf`);
      const filename = sanitizeDownloadFilename(`${invoice.invoiceNumber.replace(/\//g, '-')}.pdf`, 'invoice.pdf');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      if (pdfPath && fs.existsSync(pdfPath)) {
        return res.sendFile(pdfPath);
      }
      const freshPdf = await generateOfficialInvoicePdf(invoice);
      return res.send(Buffer.from(freshPdf));
    }

    if (resourceType === 'quotation') {
      const quote = store.quotations.find((q) => q.id === resourceId);
      if (!quote) return res.status(404).json({ error: 'Quotation not found.' });
      const pdfBytes = await generateQuotationPdf(quote, store.settings);
      const qName = sanitizeDownloadFilename(`${quote.quotationNumber}.pdf`, 'quotation.pdf');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${qName}"`);
      return res.send(Buffer.from(pdfBytes));
    }

    if (resourceType === 'artwork') {
      const safePath = resolveSafeFilePath(PRIVATE_UPLOAD_DIR, resourceId);
      if (!safePath || !fs.existsSync(safePath)) {
        return res.status(404).json({ error: 'Artwork file not found.' });
      }
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${sanitizeDownloadFilename(path.basename(safePath), 'artwork.bin')}"`
      );
      return res.sendFile(safePath);
    }

    if (resourceType === 'paid_product') {
      const order = store.orders.find((o) => o.id === orderId);
      const product = store.digitalProducts.find((p) => p.id === resourceId);
      if (!order || !product) return res.status(404).json({ error: 'Purchased product not found.' });
      if (!['paid', 'completed'].includes(order.status)) {
        return res.status(403).json({ error: 'Order payment is not active.' });
      }
      const limit = product.downloadLimit ?? 5;
      const used = order.downloadCountUsed?.[resourceId] ?? 0;
      if (userId !== 'admin' && used >= limit) {
        return res.status(403).json({ error: `Download limit (${limit}) reached.` });
      }

      // Increment download usage & write audit log
      order.downloadCountUsed = order.downloadCountUsed || {};
      order.downloadCountUsed[resourceId] = used + 1;
      store.downloadLogs.unshift({
        id: `dlog-${crypto.randomUUID().slice(0, 8)}`,
        orderId: order.id,
        productId: product.id,
        customerId: userId,
        customerEmail: order.billing.email,
        fileName: `${product.slug}.pdf`,
        downloadedAt: new Date().toISOString(),
      });
      saveStore();

      // If admin uploaded a private original file for this digital product, serve it!
      const uploadedMeta = store.productFiles.find((pf) => pf.productId === product.id);
      if (uploadedMeta) {
        const safePath = resolveSafeFilePath(PRIVATE_UPLOAD_DIR, uploadedMeta.storageKey);
        if (safePath && fs.existsSync(safePath)) {
          res.setHeader(
            'Content-Disposition',
            `attachment; filename="${sanitizeDownloadFilename(uploadedMeta.fileName, 'template.bin')}"`
          );
          return res.sendFile(safePath);
        }
      }

      // Otherwise generate a clean licensed print-ready template pack specification PDF
      const pdfBytes = await generateResourcePdf({
        title: `Licensed Digital Template: ${product.name}`,
        subtitle: `Licensed to ${order.billing.fullName} (${order.billing.email}) | Order ${order.orderNumber}`,
        settings: store.settings,
        sections: [
          {
            heading: 'License & Purchase Verification',
            body: `Order Number: ${order.orderNumber} | Invoice: ${order.invoiceNumber || 'Issued'} | Included Formats: ${product.formats.join(', ')} | HSN/SAC: ${product.hsnSac || 'N/A'}.`,
          },
          {
            heading: 'Design Package Specifications',
            body: product.description,
          },
          {
            heading: 'Print Production Support',
            body: 'Need bulk physical printing of this template? Share your order number with Lakshmi Printers, Medchal (8985827977) for priority press setup.',
          },
        ],
      });
      const safePackName = sanitizeDownloadFilename(`${product.slug}-licensed.pdf`, 'licensed-template.pdf');
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${safePackName}"`);
      return res.send(Buffer.from(pdfBytes));
    }

    return res.status(400).json({ error: 'Unsupported download type.' });
  });

  // ---------------------------------------------------------------------------
  // PRIVATE ADMINISTRATOR AUTHENTICATION (Single Authorized Admin — No Public Signup)
  // ---------------------------------------------------------------------------
  app.get('/api/admin/auth-status', async (req, res) => {
    const store = getStore();
    const envPasscodeSet = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    const sessionCheck = await verifyAdminAccessToken(getBearerToken(req));
    res.json({
      authenticated: sessionCheck.valid,
      adminEmail: sessionCheck.email || undefined,
      needsFirstRunClaim: !envPasscodeSet && !store.adminAuth.claimed,
      envPasscodeConfigured: envPasscodeSet,
      sessionSecretConfigured: hasPersistentAdminSessionSecret(),
    });
  });

  // One-time secure first-run admin password claim (locks itself immediately once claimed)
  app.post('/api/admin/claim', rateLimit(5, 60_000), (req, res) => {
    if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0) {
      return res.status(403).json({ error: 'Admin passcode is managed via server environment variables.' });
    }
    const store = getStore();
    if (store.adminAuth.claimed) {
      return res.status(403).json({ error: 'Administrator credentials have already been initialized.' });
    }
    const password = String(req.body?.password || '');
    if (password.length < 8) {
      return res.status(400).json({ error: 'Choose an administrator password with at least 8 characters.' });
    }
    const { salt, hash } = hashPassword(password);
    store.adminAuth.claimed = true;
    store.adminAuth.passwordSalt = salt;
    store.adminAuth.passwordHash = hash;
    saveStore();
    const token = issueAdminSession(store.adminAuth.adminEmail);
    appendActivityLog(store.adminAuth.adminEmail, 'Admin Claimed', 'Security', 'First-run administrator password initialized.');
    return res.json({ token, adminEmail: store.adminAuth.adminEmail });
  });

  app.post('/api/admin/login', rateLimit(10, 60_000), (req, res) => {
    const store = getStore();
    const password = String(req.body?.password || '');
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();

    if (envPasscode) {
      const a = Buffer.from(password, 'utf8');
      const b = Buffer.from(envPasscode, 'utf8');
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return res.status(401).json({ error: 'Invalid administrator passcode.' });
      }
      const token = issueAdminSession(store.adminAuth.adminEmail);
      appendActivityLog(store.adminAuth.adminEmail, 'Admin Login', 'Security', 'Signed in via server passcode.');
      return res.json({ token, adminEmail: store.adminAuth.adminEmail });
    }

    if (!store.adminAuth.claimed || !store.adminAuth.passwordSalt || !store.adminAuth.passwordHash) {
      return res.status(400).json({ error: 'Administrator setup required before signing in.' });
    }

    const ok = verifyPassword(password, store.adminAuth.passwordSalt, store.adminAuth.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid administrator password.' });
    }
    const token = issueAdminSession(store.adminAuth.adminEmail);
    appendActivityLog(store.adminAuth.adminEmail, 'Admin Login', 'Security', 'Signed in via administrator password.');
    return res.json({ token, adminEmail: store.adminAuth.adminEmail });
  });

  // Verify Google Sign-In Firebase ID Token for authorized admin email
  app.post('/api/admin/google-session', rateLimit(10, 60_000), async (req, res) => {
    const idToken = String(req.body?.idToken || '');
    if (!idToken) return res.status(400).json({ error: 'Missing Firebase ID token.' });
    const apiKey = getFirebaseApiKey();
    if (!apiKey && process.env.NODE_ENV !== 'test') {
      return res.status(500).json({ error: 'Firebase configuration is unavailable on the server.' });
    }
    try {
      const fbUser = await verifyFirebaseIdToken(idToken);
      if (!fbUser) {
        return res.status(401).json({ error: 'Firebase token verification failed.' });
      }
      if (!fbUser.emailVerified || !AUTHORIZED_ADMIN_EMAILS.has(fbUser.email)) {
        return res.status(403).json({ error: 'This account is not the authorized Lakshmi Printers administrator.' });
      }
      // If ADMIN_SESSION_SECRET is not configured (e.g. multi-instance serverless without env var),
      // return the signed Firebase ID token directly so verifyAdminAccessToken validates it across instances.
      const token = hasPersistentAdminSessionSecret() ? issueAdminSession(fbUser.email) : idToken;
      appendActivityLog(fbUser.email, 'Admin Login', 'Security', 'Signed in via verified Google Admin account.');
      return res.json({ token, adminEmail: fbUser.email });
    } catch {
      return res.status(500).json({ error: 'Unable to verify Google administrator session.' });
    }
  });

  app.post('/api/admin/logout', (req, res) => {
    revokeAdminSession(getBearerToken(req));
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // PROTECTED ADMIN DATA & MANAGEMENT ENDPOINTS
  // ---------------------------------------------------------------------------
  app.get('/api/admin/overview', requireAdmin, (req, res) => {
    const store = getStore();
    const range = (String(req.query.range || 'all') as DateRangeFilter) || 'all';
    const analytics = computeBusinessAnalytics({
      orders: store.orders,
      payments: store.payments,
      enquiries: store.enquiries,
      quotations: store.quotations,
      abandonedCheckouts: store.abandonedCheckouts,
      expenses: store.expenses,
      range,
    });
    res.json({
      analytics,
      store: {
        settings: store.settings,
        pages: store.pages,
        services: store.services,
        physicalProducts: store.physicalProducts,
        digitalProducts: store.digitalProducts,
        productFiles: store.productFiles,
        downloadCategories: store.downloadCategories,
        downloadFiles: store.downloadFiles,
        downloadLogs: store.downloadLogs,
        orders: store.orders,
        payments: store.payments,
        invoices: store.invoices,
        enquiries: store.enquiries,
        quotations: store.quotations,
        appointments: store.appointments,
        employees: store.employees,
        clients: store.clients,
        industries: store.industries,
        galleryCategories: store.galleryCategories,
        galleryImages: store.galleryImages,
        portfolioProjects: store.portfolioProjects,
        reviews: store.reviews,
        blogPosts: store.blogPosts,
        customers: store.customers,
        abandonedCheckouts: store.abandonedCheckouts,
        emailTemplates: store.emailTemplates,
        whatsappTemplates: store.whatsappTemplates,
        notifications: store.notifications,
        expenses: store.expenses,
        activityLogs: store.activityLogs,
      },
      integrations: {
        razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
        razorpayWebhookConfigured: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
        resendConfigured: Boolean(process.env.RESEND_API_KEY),
        whatsappConfigured: Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID),
        firebaseConfigured: Boolean(getFirebaseApiKey()),
      },
    });
  });

  // Admin Settings Update (Business, GST, Invoice, Bank, Abandoned Checkout — validated & URL-sanitized)
  const adminSettingsPatchSchema = z.object({
    businessName: z.string().trim().min(2).max(120).optional(),
    businessType: z.string().trim().max(160).optional(),
    proprietor: z.string().trim().min(2).max(120).optional(),
    gstin: z.string().trim().min(10).max(20).optional(),
    address: z.string().trim().max(400).optional(),
    phone: z.string().trim().max(30).optional(),
    whatsappNumber: z.string().trim().max(30).optional(),
    email: z.string().trim().email().max(120).optional(),
    website: z.string().trim().max(200).optional(),
    workingHours: z.string().trim().max(120).optional(),
    logoUrl: z.string().trim().max(500).optional(),
    visitingCardUrl: z.string().trim().max(500).optional(),
    mapsEmbedUrl: z.string().trim().max(800).optional(),
    mapsDirectionsUrl: z.string().trim().max(500).optional(),
    invoicePrefix: z.string().trim().min(1).max(12).optional(),
    defaultDigitalGstRate: z.coerce.number().min(0).max(28).optional(),
    defaultDigitalHsnSac: z.string().trim().max(20).optional(),
    defaultPhysicalHsnSac: z.string().trim().max(20).optional(),
    stateCode: z.string().trim().regex(/^\d{2}$/).optional(),
    bankAccountName: z.string().trim().max(120).optional(),
    bankAccountNumber: z.string().trim().max(40).optional(),
    bankBranch: z.string().trim().max(120).optional(),
    bankIfscCode: z.string().trim().max(20).optional(),
    paymentsEnabled: z.boolean().optional(),
    abandonedCheckout: z
      .object({
        enabled: z.boolean().optional(),
        delayMinutes: z.coerce.number().int().min(5).max(10080).optional(),
        maxReminders: z.coerce.number().int().min(1).max(5).optional(),
      })
      .optional(),
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const parsed = adminSettingsPatchSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid settings payload.', details: parsed.error.flatten() });
    }
    const cleanUpdates = sanitizeUntrustedLinksDeep(parsed.data);
    const store = getStore();
    store.settings = {
      ...store.settings,
      ...cleanUpdates,
      abandonedCheckout: {
        ...store.settings.abandonedCheckout,
        ...(cleanUpdates.abandonedCheckout || {}),
      },
      updatedAt: new Date().toISOString(),
    };
    saveStore();
    appendActivityLog('admin', 'Updated Settings', 'Settings', 'Saved business/GST/invoice/bank settings.');
    res.json({ settings: store.settings });
  });

  // Admin System Backup Export (excludes admin password salt/hash)
  app.get('/api/admin/backup', requireAdmin, (_req, res) => {
    const store = getStore();
    const { adminAuth: _adminAuth, ...safeStore } = store;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="lakshmi-printers-backup-${new Date().toISOString().slice(0, 10)}.json"`);
    res.setHeader('Cache-Control', 'no-store');
    return res.send(JSON.stringify(safeStore, null, 2));
  });

  // Admin File Upload (Public images / Free downloads / Private Paid Digital Product files)
  app.post('/api/admin/upload', requireAdmin, upload.single('file'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });
    const purposeRaw = String(req.body?.purpose || 'image');
    if (!['image', 'freeDownload', 'digitalProduct'].includes(purposeRaw)) {
      return res.status(400).json({ error: 'Invalid upload purpose.' });
    }
    const purpose = purposeRaw as 'image' | 'freeDownload' | 'digitalProduct';
    const check = validateUploadedFile({
      fileName: req.file.originalname,
      mimeType: req.file.mimetype,
      sizeBytes: req.file.size,
      category: purpose,
      headerBytes: new Uint8Array(req.file.buffer.subarray(0, 16)),
    });
    if (!check.valid) return res.status(400).json({ error: check.reason });

    const ext = path.extname(req.file.originalname).toLowerCase();
    const storageKey = `${purpose}-${crypto.randomUUID().slice(0, 12)}${ext}`;
    const isPrivate = purpose === 'digitalProduct';
    const baseDir = isPrivate ? PRIVATE_UPLOAD_DIR : PUBLIC_UPLOAD_DIR;
    const target = resolveSafeFilePath(baseDir, storageKey);
    if (!target) return res.status(400).json({ error: 'Invalid upload path.' });
    fs.writeFileSync(target, req.file.buffer);

    const safeOriginalName = sanitizeDownloadFilename(req.file.originalname, storageKey);
    const detectedFormat = ext ? ext.slice(1).toUpperCase() : 'FILE';
    const sizeLabel =
      req.file.size >= 1024 * 1024
        ? `${(req.file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(req.file.size / 1024))} KB`;

    const store = getStore();
    if (isPrivate && req.body?.productId) {
      const productId = String(req.body.productId);
      // Replace any previous uploaded file for this product so re-uploads immediately take effect
      const previousFiles = store.productFiles.filter((pf) => pf.productId === productId);
      for (const prev of previousFiles) {
        const oldPath = resolveSafeFilePath(PRIVATE_UPLOAD_DIR, prev.storageKey);
        if (oldPath && fs.existsSync(oldPath)) {
          try {
            fs.unlinkSync(oldPath);
          } catch {
            // ignore cleanup errors
          }
        }
      }
      store.productFiles = store.productFiles.filter((pf) => pf.productId !== productId);
      store.productFiles.unshift({
        id: `pf-${crypto.randomUUID().slice(0, 8)}`,
        productId,
        fileName: safeOriginalName,
        storageKey,
        mimeType: req.file.mimetype || 'application/octet-stream',
        sizeBytes: req.file.size,
        createdAt: new Date().toISOString(),
      });
      const product = store.digitalProducts.find((p) => p.id === productId);
      if (product) {
        product.fileCount = 1;
        product.updatedAt = new Date().toISOString();
      }
      saveStore();
      appendActivityLog('admin', 'Uploaded Product File', 'digitalProducts', `Attached ${safeOriginalName} to ${productId}`);
    }

    if (purpose === 'freeDownload' && req.body?.downloadFileId) {
      const dlId = String(req.body.downloadFileId);
      const dlRecord = store.downloadFiles.find((f) => f.id === dlId);
      if (dlRecord) {
        if (dlRecord.storageKey) {
          const oldPath = resolveSafeFilePath(PUBLIC_UPLOAD_DIR, dlRecord.storageKey);
          if (oldPath && fs.existsSync(oldPath)) {
            try {
              fs.unlinkSync(oldPath);
            } catch {
              // ignore cleanup errors
            }
          }
        }
        dlRecord.storageKey = storageKey;
        dlRecord.format = detectedFormat;
        dlRecord.sizeLabel = sizeLabel;
        dlRecord.uploadedAt = new Date().toISOString();
        saveStore();
        appendActivityLog('admin', 'Re-uploaded Download File', 'downloadFiles', `Updated file for ${dlId}: ${safeOriginalName}`);
      }
    }

    return res.status(201).json({
      storageKey,
      publicUrl: isPrivate ? undefined : `/uploads/${storageKey}`,
      originalName: safeOriginalName,
      format: detectedFormat,
      sizeLabel,
      sizeBytes: req.file.size,
    });
  });

  // Generic Admin Collection CRUD helper for CMS, Catalog, CRM, Templates, etc.
  const ALLOWED_COLLECTIONS = new Set([
    'pages',
    'services',
    'physicalProducts',
    'digitalProducts',
    'downloadCategories',
    'downloadFiles',
    'employees',
    'clients',
    'industries',
    'galleryCategories',
    'galleryImages',
    'portfolioProjects',
    'reviews',
    'blogPosts',
    'emailTemplates',
    'whatsappTemplates',
    'expenses',
    'customers',
  ]);

  app.post('/api/admin/collection/:name', requireAdmin, (req, res) => {
    const colName = req.params.name;
    if (!ALLOWED_COLLECTIONS.has(colName)) {
      return res.status(400).json({ error: 'Unsupported collection.' });
    }
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ error: 'Invalid JSON object payload.' });
    }
    const cleanBody = sanitizeUntrustedLinksDeep(req.body as Record<string, unknown>);
    if (colName === 'digitalProducts') {
      const price = Number(cleanBody.pricePaise ?? 0);
      const gst = Number(cleanBody.gstRatePercent ?? 18);
      if (!Number.isFinite(price) || price < 0 || gst < 0 || gst > 28) {
        return res.status(400).json({ error: 'Digital product must have a non-negative price (₹0 for free) and valid GST rate (0–28%).' });
      }
    }
    const store = getStore() as unknown as Record<string, Array<Record<string, unknown>>>;
    const item = {
      ...cleanBody,
      id: typeof cleanBody.id === 'string' && cleanBody.id ? cleanBody.id : `${colName.slice(0, 3)}-${crypto.randomUUID().slice(0, 8)}`,
      updatedAt: new Date().toISOString(),
    };
    store[colName].unshift(item);
    saveStore();
    appendActivityLog('admin', 'Created Item', colName, `Created record ${String(item.id)}`);
    res.status(201).json({ item });
  });

  app.put('/api/admin/collection/:name/:id', requireAdmin, (req, res) => {
    const colName = req.params.name;
    if (!ALLOWED_COLLECTIONS.has(colName)) {
      return res.status(400).json({ error: 'Unsupported collection.' });
    }
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ error: 'Invalid JSON object payload.' });
    }
    const cleanBody = sanitizeUntrustedLinksDeep(req.body as Record<string, unknown>);
    if (colName === 'digitalProducts') {
      if (cleanBody.pricePaise !== undefined) {
        const price = Number(cleanBody.pricePaise);
        if (!Number.isFinite(price) || price < 0) {
          return res.status(400).json({ error: 'Digital product price must be ₹0 or greater.' });
        }
      }
      if (cleanBody.gstRatePercent !== undefined) {
        const gst = Number(cleanBody.gstRatePercent);
        if (!Number.isFinite(gst) || gst < 0 || gst > 28) {
          return res.status(400).json({ error: 'GST rate must be between 0% and 28%.' });
        }
      }
    }
    const store = getStore() as unknown as Record<string, Array<Record<string, unknown>>>;
    const keyField = colName === 'customers' ? 'uid' : 'id';
    const idx = store[colName].findIndex((x) => x[keyField] === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Record not found.' });
    store[colName][idx] = {
      ...store[colName][idx],
      ...cleanBody,
      [keyField]: req.params.id,
      updatedAt: new Date().toISOString(),
    };
    saveStore();
    appendActivityLog('admin', 'Updated Item', colName, `Updated record ${req.params.id}`);
    res.json({ item: store[colName][idx] });
  });

  app.delete('/api/admin/collection/:name/:id', requireAdmin, (req, res) => {
    const colName = req.params.name;
    if (!ALLOWED_COLLECTIONS.has(colName)) {
      return res.status(400).json({ error: 'Unsupported collection.' });
    }
    const store = getStore() as unknown as Record<string, Array<Record<string, unknown>>>;
    const keyField = colName === 'customers' ? 'uid' : 'id';
    const before = store[colName].length;
    store[colName] = store[colName].filter((x) => x[keyField] !== req.params.id);
    if (store[colName].length === before) return res.status(404).json({ error: 'Record not found.' });
    saveStore();
    appendActivityLog('admin', 'Deleted Item', colName, `Deleted record ${req.params.id}`);
    res.json({ deleted: true });
  });

  // Admin Orders Status & Manual Official Invoice Generation
  app.put('/api/admin/orders/:id', requireAdmin, async (req, res) => {
    const store = getStore();
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    const prevStatus = order.status;
    if (req.body?.status) order.status = req.body.status;
    if (req.body?.trackingNotes !== undefined) order.trackingNotes = String(req.body.trackingNotes);
    order.updatedAt = new Date().toISOString();

    if (order.status === 'refunded') {
      const pay = store.payments.find((p) => p.orderId === order.id);
      if (pay) pay.status = 'refunded';
    }
    if (order.status === 'paid' && !order.invoiceId) {
      await issueOfficialInvoiceForOrder(order, order.razorpayPaymentId || 'Admin Verified');
    }
    saveStore();
    appendActivityLog('admin', 'Order Updated', 'Orders', `Order ${order.orderNumber}: ${prevStatus} -> ${order.status}`);
    res.json({ order });
  });

  app.post('/api/admin/invoices/generate', requireAdmin, async (req, res) => {
    const { orderId } = req.body || {};
    const store = getStore();
    const order = store.orders.find((o) => o.id === orderId);
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    const invoice = await issueOfficialInvoiceForOrder(order, order.razorpayPaymentId || 'Manual');
    appendActivityLog('admin', 'Generated Invoice', 'Invoices', `Generated official Tax Invoice ${invoice.invoiceNumber}`);
    res.status(201).json({ invoice });
  });

  // Admin Enquiry Status & Notes
  app.put('/api/admin/enquiries/:id', requireAdmin, (req, res) => {
    const store = getStore();
    const enq = store.enquiries.find((e) => e.id === req.params.id);
    if (!enq) return res.status(404).json({ error: 'Enquiry not found.' });
    if (req.body?.status) enq.status = req.body.status;
    if (req.body?.internalNotes !== undefined) enq.internalNotes = String(req.body.internalNotes);
    enq.updatedAt = new Date().toISOString();
    saveStore();
    appendActivityLog('admin', 'Enquiry Updated', 'Quotations', `Enquiry ${enq.referenceNumber} -> ${enq.status}`);
    res.json({ enquiry: enq });
  });

  // Admin Quotation Builder, Send, & Convert-to-Order
  app.post('/api/admin/quotations', requireAdmin, async (req, res) => {
    const store = getStore();
    const { enquiryId, items, transportPaise, validUntil, notes, sendNow } = req.body || {};
    const enq = store.enquiries.find((e) => e.id === enquiryId);
    if (!enq) return res.status(404).json({ error: 'Enquiry not found.' });
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'At least one quotation line item is required.' });
    }
    const calc = calculateInvoiceTotals({
      items,
      sellerStateCode: store.settings.stateCode || '36',
      buyerStateCode: '36',
      transportPaise: Number(transportPaise) || 0,
    });
    const seq = store.counters.quotationSeq++;
    const now = new Date().toISOString();
    const quotationNumber = `LP-QT-${new Date().getFullYear()}-${String(seq).padStart(4, '0')}`;
    const quotation: QuotationRecord = {
      id: `qt-${crypto.randomUUID().slice(0, 10)}`,
      quotationNumber,
      enquiryId: enq.id,
      enquiryRef: enq.referenceNumber,
      customerId: enq.customerId,
      customerName: enq.customerName,
      companyName: enq.companyName,
      customerEmail: enq.email,
      customerMobile: enq.mobile,
      customerStateCode: '36',
      items: calc.items,
      subtotalPaise: calc.subtotalPaise,
      cgstPaise: calc.cgstPaise,
      sgstPaise: calc.sgstPaise,
      igstPaise: calc.igstPaise,
      transportPaise: calc.transportPaise,
      roundOffPaise: calc.roundOffPaise,
      totalPaise: calc.totalPaise,
      validUntil: validUntil || new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10),
      notes: notes || 'Standard delivery timelines apply after final artwork approval.',
      status: sendNow ? 'Sent' : 'Quotation Prepared',
      createdAt: now,
      updatedAt: now,
    };
    store.quotations.unshift(quotation);
    enq.status = sendNow ? 'Sent' : 'Quotation Prepared';
    enq.updatedAt = now;
    saveStore();

    if (sendNow) {
      const pdfBytes = await generateQuotationPdf(quotation, store.settings);
      await dispatchNotification({
        channel: 'email',
        templateKey: 'quotation',
        recipient: quotation.customerEmail,
        subject: `Printing Quotation ${quotationNumber} – Lakshmi Printers`,
        body: `Dear ${quotation.customerName},\n\nAttached is your custom printing quotation ${quotationNumber} for ${formatINR(quotation.totalPaise)} (valid until ${quotation.validUntil}).`,
        attachmentBase64: Buffer.from(pdfBytes).toString('base64'),
        attachmentName: `${quotationNumber}.pdf`,
      });
      await dispatchNotification({
        channel: 'whatsapp',
        templateKey: 'quotation_delivery',
        recipient: quotation.customerMobile,
        body: `Lakshmi Printers: Quotation ${quotationNumber} (${formatINR(quotation.totalPaise)}) for your enquiry ${enq.referenceNumber} has been sent to ${quotation.customerEmail}.`,
      });
    }

    appendActivityLog('admin', 'Created Quotation', 'Quotations', `Quotation ${quotationNumber} for ${enq.referenceNumber}`);
    res.status(201).json({ quotation });
  });

  app.post('/api/admin/quotations/:id/convert', requireAdmin, async (req, res) => {
    const store = getStore();
    const quote = store.quotations.find((q) => q.id === req.params.id);
    if (!quote) return res.status(404).json({ error: 'Quotation not found.' });
    if (quote.convertedOrderId) {
      return res.status(400).json({ error: 'Quotation has already been converted to an order.' });
    }
    const seq = store.counters.orderSeq++;
    const now = new Date().toISOString();
    const orderNumber = `LP-ORD-${new Date().getFullYear()}-${String(seq).padStart(4, '0')}`;
    const order: OrderRecord = {
      id: `ord-${crypto.randomUUID().slice(0, 10)}`,
      orderNumber,
      customerId: quote.customerId || `cust-${crypto.randomUUID().slice(0, 8)}`,
      billing: {
        fullName: quote.customerName,
        email: quote.customerEmail,
        mobile: quote.customerMobile,
        address: quote.companyName || 'Medchal, Telangana',
        city: 'Medchal',
        state: 'Telangana',
        stateCode: quote.customerStateCode || '36',
        pinCode: '501401',
        country: 'India',
      },
      orderType: 'physical',
      status: 'processing',
      items: quote.items,
      subtotalPaise: quote.subtotalPaise,
      discountPaise: 0,
      cgstPaise: quote.cgstPaise,
      sgstPaise: quote.sgstPaise,
      igstPaise: quote.igstPaise,
      taxPaise: quote.cgstPaise + quote.sgstPaise + quote.igstPaise,
      transportPaise: quote.transportPaise,
      roundOffPaise: quote.roundOffPaise,
      totalPaise: quote.totalPaise,
      trackingNotes: `Converted from Quotation ${quote.quotationNumber}`,
      createdAt: now,
      updatedAt: now,
    };
    store.orders.unshift(order);
    quote.status = 'Converted to Order';
    quote.convertedOrderId = order.id;
    quote.updatedAt = now;
    const enq = store.enquiries.find((e) => e.id === quote.enquiryId);
    if (enq) {
      enq.status = 'Converted to Order';
      enq.updatedAt = now;
    }
    const invoice = await issueOfficialInvoiceForOrder(order, `Quote ${quote.quotationNumber}`);
    saveStore();
    appendActivityLog('admin', 'Converted Quotation', 'Orders', `Converted ${quote.quotationNumber} -> ${orderNumber}`);
    res.status(201).json({ order, invoice });
  });

  // Admin Appointments Management (with overlap check on Confirm)
  app.put('/api/admin/appointments/:id', requireAdmin, async (req, res) => {
    const store = getStore();
    const apt = store.appointments.find((a) => a.id === req.params.id);
    if (!apt) return res.status(404).json({ error: 'Appointment not found.' });
    const nextDate = req.body?.date || apt.date;
    const nextSlot = req.body?.timeSlot || apt.timeSlot;
    const nextStatus = req.body?.status || apt.status;

    if (nextStatus === 'Confirmed') {
      const overlap = store.appointments.find(
        (other) => other.id !== apt.id && other.date === nextDate && other.timeSlot === nextSlot && other.status === 'Confirmed'
      );
      if (overlap) {
        return res.status(409).json({ error: 'Another appointment is already confirmed for this exact date and time slot.' });
      }
    }

    apt.date = nextDate;
    apt.timeSlot = nextSlot;
    apt.status = nextStatus;
    if (req.body?.adminNotes !== undefined) apt.adminNotes = String(req.body.adminNotes);
    apt.updatedAt = new Date().toISOString();
    saveStore();

    await dispatchNotification({
      channel: 'email',
      templateKey: 'appointment',
      recipient: apt.email,
      subject: `Appointment ${apt.bookingRef} – ${apt.status}`,
      body: `Hello ${apt.customerName}, your ${apt.appointmentType} appointment on ${apt.date} at ${apt.timeSlot} is now ${apt.status}.`,
    });

    appendActivityLog('admin', 'Updated Appointment', 'Appointments', `${apt.bookingRef} -> ${apt.status}`);
    res.json({ appointment: apt });
  });

  // Admin Abandoned Checkout Reminder Dispatch (Consent-checked)
  app.post('/api/admin/abandoned/:id/remind', requireAdmin, async (req, res) => {
    const store = getStore();
    const ab = store.abandonedCheckouts.find((a) => a.id === req.params.id);
    if (!ab) return res.status(404).json({ error: 'Abandoned checkout not found.' });
    if (!ab.consentGiven) {
      return res.status(403).json({ error: 'Cannot message customer without documented opt-in consent.' });
    }
    if (ab.status !== 'abandoned') {
      return res.status(400).json({ error: 'Checkout is already recovered or cancelled.' });
    }
    const emailStatus = await dispatchNotification({
      channel: 'email',
      templateKey: 'abandoned_checkout',
      recipient: ab.email,
      subject: 'Your Lakshmi Printers digital checkout is saved',
      body: `Hello ${ab.customerName || 'Customer'}, your digital template order (${formatINR(ab.totalPaise)}) is ready whenever you wish to complete checkout.`,
    });
    ab.remindersSent += 1;
    ab.lastReminderAt = new Date().toISOString();
    saveStore();
    res.json({ abandonedCheckout: ab, deliveryStatus: emailStatus });
  });

  // Admin CSV Export for Reports & CRM
  app.get('/api/admin/export/:type', requireAdmin, (req, res) => {
    const store = getStore();
    const type = req.params.type;
    const csvEscape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    let rows: string[] = [];

    if (type === 'orders') {
      rows = [
        ['Order No', 'Date', 'Customer', 'Email', 'Type', 'Status', 'Subtotal (INR)', 'Tax (INR)', 'Total (INR)', 'Invoice No'].join(','),
        ...store.orders.map((o) =>
          [
            o.orderNumber,
            o.createdAt,
            o.billing.fullName,
            o.billing.email,
            o.orderType,
            o.status,
            (o.subtotalPaise / 100).toFixed(2),
            (o.taxPaise / 100).toFixed(2),
            (o.totalPaise / 100).toFixed(2),
            o.invoiceNumber || '',
          ]
            .map(csvEscape)
            .join(',')
        ),
      ];
    } else if (type === 'customers') {
      rows = [
        ['Name', 'Email', 'Mobile', 'Company', 'GSTIN', 'City', 'State', 'WhatsApp Opt-In', 'Registered'].join(','),
        ...store.customers.map((c) =>
          [c.fullName, c.email, c.mobile, c.company, c.gstin, c.city, c.state, c.whatsappOptIn, c.createdAt]
            .map(csvEscape)
            .join(',')
        ),
      ];
    } else if (type === 'invoices') {
      rows = [
        ['Invoice No', 'Date', 'Order No', 'Buyer', 'Buyer GSTIN', 'Taxable (INR)', 'CGST (INR)', 'SGST (INR)', 'IGST (INR)', 'Total (INR)'].join(','),
        ...store.invoices.map((i) =>
          [
            i.invoiceNumber,
            i.invoiceDate,
            i.orderNumber,
            i.buyerName,
            i.buyerGstin || '',
            (i.taxablePaise / 100).toFixed(2),
            (i.cgstPaise / 100).toFixed(2),
            (i.sgstPaise / 100).toFixed(2),
            (i.igstPaise / 100).toFixed(2),
            (i.totalPaise / 100).toFixed(2),
          ]
            .map(csvEscape)
            .join(',')
        ),
      ];
    } else {
      return res.status(400).json({ error: 'Unknown export type.' });
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="lakshmi-printers-${type}.csv"`);
    return res.send(rows.join('\n'));
  });

  // Multer & Unexpected JSON Error Handler (never leak stack traces)
  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ error: err.message });
    }
    if (err instanceof SyntaxError && 'body' in err) {
      return res.status(400).json({ error: 'Malformed JSON request body.' });
    }
    if (err) {
      return res.status(500).json({ error: 'An internal server error occurred.' });
    }
    return next();
  });

  // Prevent unknown API or upload endpoints from ever returning SPA HTML
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });
  app.all('/uploads/*', (_req, res) => {
    res.status(404).json({ error: 'Requested file not found.' });
  });

  return app;
}
