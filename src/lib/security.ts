import crypto from 'node:crypto';

export const ALLOWED_EXTENSIONS: Record<string, string[]> = {
  artwork: ['.pdf', '.cdr', '.psd', '.ai', '.eps', '.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.tif', '.tiff', '.avif', '.zip', '.doc', '.docx'],
  digitalProduct: ['*'],
  freeDownload: ['*'],
  image: ['.jpg', '.jpeg', '.jfif', '.png', '.webp', '.gif', '.bmp', '.tif', '.tiff', '.avif', '.heic', '.heif', '.ico', '.apng'],
};

export const ALLOWED_MIME_TYPES: Record<string, string[]> = {
  artwork: [
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/bmp',
    'image/tiff',
    'image/avif',
    'application/zip',
    'application/x-zip-compressed',
    'application/postscript',
    'application/illustrator',
    'image/vnd.adobe.photoshop',
    'application/octet-stream',
    'application/x-cdr',
    'application/vnd.corel-draw',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
  digitalProduct: ['*'],
  freeDownload: ['*'],
  image: [
    'image/jpeg',
    'image/pjpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/bmp',
    'image/x-ms-bmp',
    'image/tiff',
    'image/avif',
    'image/heic',
    'image/heif',
    'image/x-icon',
    'image/vnd.microsoft.icon',
    'image/apng',
    'application/octet-stream',
  ],
};

export interface FileValidationResult {
  valid: boolean;
  reason?: string;
}

const DANGEROUS_EXTENSIONS = [
  '.exe',
  '.dll',
  '.bat',
  '.cmd',
  '.sh',
  '.bash',
  '.ps1',
  '.vbs',
  '.js',
  '.mjs',
  '.cjs',
  '.php',
  '.phtml',
  '.html',
  '.htm',
  '.svg',
  '.msi',
  '.jar',
  '.scr',
];

const DANGEROUS_ARCHIVE_DOWNLOAD_EXTENSIONS = [
  '.exe',
  '.dll',
  '.bat',
  '.cmd',
  '.sh',
  '.bash',
  '.ps1',
  '.vbs',
  '.php',
  '.phtml',
  '.html',
  '.htm',
  '.msi',
  '.jar',
  '.scr',
];

export function sanitizeDownloadFilename(rawName: string, fallback = 'download.bin'): string {
  const base = (rawName || '').split(/[/\\]/).pop() || '';
  const cleaned = base
    .replace(/[\r\n\0"<>|:*?]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned || cleaned === '.' || cleaned === '..') return fallback;
  return cleaned.slice(0, 160);
}

export function validateUploadedFile(params: {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  category: keyof typeof ALLOWED_EXTENSIONS;
  maxBytes?: number;
  headerBytes?: Uint8Array;
}): FileValidationResult {
  const maxBytes = params.maxBytes ?? 25 * 1024 * 1024; // 25 MB default
  if (!params.fileName || params.fileName.length > 200) {
    return { valid: false, reason: 'Invalid filename length.' };
  }
  if (
    params.fileName.includes('\0') ||
    params.fileName.includes('..') ||
    params.fileName.includes('/') ||
    params.fileName.includes('\\')
  ) {
    return { valid: false, reason: 'Filename contains disallowed path characters.' };
  }
  if (params.sizeBytes <= 0 || params.sizeBytes > maxBytes) {
    return { valid: false, reason: `File size must be between 1 byte and ${Math.round(maxBytes / (1024 * 1024))} MB.` };
  }

  const lowerName = params.fileName.toLowerCase();
  const dotIdx = lowerName.lastIndexOf('.');
  const ext = dotIdx >= 0 ? lowerName.slice(dotIdx) : '';
  const stem = dotIdx > 0 ? lowerName.slice(0, dotIdx) : '';
  const isFlexibleAdminFile = params.category === 'digitalProduct' || params.category === 'freeDownload';
  const blockedInner = isFlexibleAdminFile ? DANGEROUS_ARCHIVE_DOWNLOAD_EXTENSIONS : DANGEROUS_EXTENSIONS;

  if (blockedInner.some((bad) => stem.endsWith(bad) || stem.includes(`${bad}.`))) {
    return { valid: false, reason: 'Double or executable extensions are not permitted.' };
  }

  const allowedExts = ALLOWED_EXTENSIONS[params.category];
  if (allowedExts[0] === '*') {
    if (ext && DANGEROUS_ARCHIVE_DOWNLOAD_EXTENSIONS.includes(ext)) {
      return { valid: false, reason: `Executable or HTML file type "${ext}" is blocked for security.` };
    }
  } else if (!allowedExts.includes(ext)) {
    return { valid: false, reason: `File extension "${ext || 'none'}" is not permitted for ${params.category}.` };
  }

  const allowedMimes = ALLOWED_MIME_TYPES[params.category];
  const normalizedMime = (params.mimeType || '').toLowerCase().trim();
  if (allowedMimes[0] !== '*' && !allowedMimes.includes(normalizedMime)) {
    return { valid: false, reason: `MIME type "${params.mimeType}" is not permitted.` };
  }

  // Magic-byte verification for common binary formats when headerBytes are supplied
  if (params.headerBytes && params.headerBytes.length >= 4) {
    const h = params.headerBytes;
    if (ext === '.pdf' && !(h[0] === 0x25 && h[1] === 0x50 && h[2] === 0x44 && h[3] === 0x46)) {
      return { valid: false, reason: 'File header does not match a valid PDF document.' };
    }
    if (ext === '.png' && !(h[0] === 0x89 && h[1] === 0x50 && h[2] === 0x4e && h[3] === 0x47)) {
      return { valid: false, reason: 'File header does not match a valid PNG image.' };
    }
    if ((ext === '.jpg' || ext === '.jpeg' || ext === '.jfif') && !(h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff)) {
      return { valid: false, reason: 'File header does not match a valid JPEG image.' };
    }
    if (ext === '.gif' && !(h[0] === 0x47 && h[1] === 0x49 && h[2] === 0x46 && h[3] === 0x38)) {
      return { valid: false, reason: 'File header does not match a valid GIF image.' };
    }
    if (ext === '.bmp' && !(h[0] === 0x42 && h[1] === 0x4d)) {
      return { valid: false, reason: 'File header does not match a valid BMP image.' };
    }
    if (ext === '.zip' && !(h[0] === 0x50 && h[1] === 0x4b && (h[2] === 0x03 || h[2] === 0x05))) {
      return { valid: false, reason: 'File header does not match a valid ZIP archive.' };
    }
    if (
      ext === '.webp' &&
      h.length >= 12 &&
      !(
        h[0] === 0x52 &&
        h[1] === 0x49 &&
        h[2] === 0x46 &&
        h[3] === 0x46 &&
        h[8] === 0x57 &&
        h[9] === 0x45 &&
        h[10] === 0x42 &&
        h[11] === 0x50
      )
    ) {
      return { valid: false, reason: 'File header does not match a valid WebP image.' };
    }
    if (ext === '.psd' && !(h[0] === 0x38 && h[1] === 0x42 && h[2] === 0x50 && h[3] === 0x53)) {
      return { valid: false, reason: 'File header does not match a valid Adobe Photoshop (PSD) file.' };
    }
    if (
      ext === '.ai' &&
      !(
        (h[0] === 0x25 && h[1] === 0x50 && h[2] === 0x44 && h[3] === 0x46) ||
        (h[0] === 0x25 && h[1] === 0x21 && h[2] === 0x50 && h[3] === 0x53)
      )
    ) {
      return { valid: false, reason: 'File header does not match a valid Adobe Illustrator (AI) file.' };
    }
    if (
      ext === '.cdr' &&
      !(
        (h[0] === 0x52 && h[1] === 0x49 && h[2] === 0x46 && h[3] === 0x46) ||
        (h[0] === 0x50 && h[1] === 0x4b && (h[2] === 0x03 || h[2] === 0x05))
      )
    ) {
      return { valid: false, reason: 'File header does not match a valid CorelDRAW (CDR) file.' };
    }
  }

  return { valid: true };
}

export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  keySecret: string;
}): boolean {
  if (!params.razorpayOrderId || !params.razorpayPaymentId || !params.razorpaySignature || !params.keySecret) {
    return false;
  }
  const payload = `${params.razorpayOrderId}|${params.razorpayPaymentId}`;
  const expected = crypto.createHmac('sha256', params.keySecret).update(payload).digest('hex');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(params.razorpaySignature, 'utf8');
  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

export function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signature: string;
  webhookSecret: string;
}): boolean {
  if (!params.rawBody || !params.signature || !params.webhookSecret) return false;
  const expected = crypto.createHmac('sha256', params.webhookSecret).update(params.rawBody).digest('hex');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(params.signature, 'utf8');
  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

export interface SignedDownloadPayload {
  resourceType: 'paid_product' | 'invoice' | 'artwork' | 'quotation';
  resourceId: string;
  orderId?: string;
  userId: string;
  expiresAt: number;
}

export function createSignedDownloadToken(payload: SignedDownloadPayload, secret: string): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySignedDownloadToken(
  token: string,
  secret: string,
  nowMs = Date.now()
): { valid: boolean; payload?: SignedDownloadPayload; reason?: string } {
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false, reason: 'Malformed token.' };
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false, reason: 'Invalid signature.' };
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SignedDownloadPayload;
    if (!parsed.expiresAt || nowMs > parsed.expiresAt) {
      return { valid: false, reason: 'Download link has expired.' };
    }
    return { valid: true, payload: parsed };
  } catch {
    return { valid: false, reason: 'Corrupt payload.' };
  }
}

export interface CheckoutSessionPayload {
  orderId: string;
  customerId: string;
  expiresAt: number;
}

export function createCheckoutSessionToken(payload: CheckoutSessionPayload, secret: string): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(`chk:${encoded}`).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyCheckoutSessionToken(
  token: string | undefined,
  secret: string,
  nowMs = Date.now()
): { valid: boolean; payload?: CheckoutSessionPayload } {
  if (!token) return { valid: false };
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false };
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(`chk:${encoded}`).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false };
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as CheckoutSessionPayload;
    if (!parsed.orderId || !parsed.customerId || !parsed.expiresAt || nowMs > parsed.expiresAt) {
      return { valid: false };
    }
    return { valid: true, payload: parsed };
  } catch {
    return { valid: false };
  }
}

export function isSafeHref(url: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:' || parsed.protocol === 'tel:';
  } catch {
    return false;
  }
}
