import crypto from 'node:crypto';

export const ALLOWED_EXTENSIONS: Record<string, string[]> = {
  artwork: ['.pdf', '.cdr', '.psd', '.ai', '.jpg', '.jpeg', '.png'],
  digitalProduct: ['.pdf', '.cdr', '.psd', '.ai', '.jpg', '.jpeg', '.png', '.zip'],
  freeDownload: ['.pdf', '.zip', '.jpg', '.jpeg', '.png'],
  image: ['.jpg', '.jpeg', '.png', '.webp'],
};

export const ALLOWED_MIME_TYPES: Record<string, string[]> = {
  artwork: [
    'application/pdf',
    'image/jpeg',
    'image/png',
    'application/postscript',
    'application/illustrator',
    'image/vnd.adobe.photoshop',
    'application/octet-stream',
    'application/x-cdr',
    'application/vnd.corel-draw',
  ],
  digitalProduct: [
    'application/pdf',
    'application/zip',
    'application/x-zip-compressed',
    'image/jpeg',
    'image/png',
    'application/postscript',
    'image/vnd.adobe.photoshop',
    'application/octet-stream',
  ],
  freeDownload: [
    'application/pdf',
    'application/zip',
    'application/x-zip-compressed',
    'image/jpeg',
    'image/png',
  ],
  image: ['image/jpeg', 'image/png', 'image/webp'],
};

export interface FileValidationResult {
  valid: boolean;
  reason?: string;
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
  if (params.fileName.includes('..') || params.fileName.includes('/') || params.fileName.includes('\\')) {
    return { valid: false, reason: 'Filename contains disallowed path characters.' };
  }
  if (params.sizeBytes <= 0 || params.sizeBytes > maxBytes) {
    return { valid: false, reason: `File size must be between 1 byte and ${Math.round(maxBytes / (1024 * 1024))} MB.` };
  }

  const dotIdx = params.fileName.lastIndexOf('.');
  const ext = dotIdx >= 0 ? params.fileName.slice(dotIdx).toLowerCase() : '';
  const allowedExts = ALLOWED_EXTENSIONS[params.category];
  if (!allowedExts.includes(ext)) {
    return { valid: false, reason: `File extension "${ext || 'none'}" is not permitted for ${params.category}.` };
  }

  const allowedMimes = ALLOWED_MIME_TYPES[params.category];
  if (!allowedMimes.includes(params.mimeType.toLowerCase())) {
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
    if ((ext === '.jpg' || ext === '.jpeg') && !(h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff)) {
      return { valid: false, reason: 'File header does not match a valid JPEG image.' };
    }
    if (ext === '.zip' && !(h[0] === 0x50 && h[1] === 0x4b && (h[2] === 0x03 || h[2] === 0x05))) {
      return { valid: false, reason: 'File header does not match a valid ZIP archive.' };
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
