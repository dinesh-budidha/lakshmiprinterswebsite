import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  validateUploadedFile,
  sanitizeDownloadFilename,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
  createSignedDownloadToken,
  verifySignedDownloadToken,
  createCheckoutSessionToken,
  verifyCheckoutSessionToken,
  isSafeHref,
} from './security';

test('validateUploadedFile accepts valid PDF, PNG, JPEG, ZIP, WebP, PSD, AI, CDR with magic bytes', () => {
  const pdfHeader = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]);
  const pngHeader = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const jpgHeader = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
  const zipHeader = new Uint8Array([0x50, 0x4b, 0x03, 0x04]);
  const webpHeader = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]);
  const psdHeader = new Uint8Array([0x38, 0x42, 0x50, 0x53, 0x00, 0x01]);
  const aiEpsHeader = new Uint8Array([0x25, 0x21, 0x50, 0x53, 0x2d]);
  const cdrRiffHeader = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x10, 0x00]);

  assert.equal(validateUploadedFile({ fileName: 'brochure.pdf', mimeType: 'application/pdf', sizeBytes: 1024, category: 'artwork', headerBytes: pdfHeader }).valid, true);
  assert.equal(validateUploadedFile({ fileName: 'banner.png', mimeType: 'image/png', sizeBytes: 1024, category: 'image', headerBytes: pngHeader }).valid, true);
  assert.equal(validateUploadedFile({ fileName: 'card.jpg', mimeType: 'image/jpeg', sizeBytes: 1024, category: 'image', headerBytes: jpgHeader }).valid, true);
  assert.equal(validateUploadedFile({ fileName: 'templates.zip', mimeType: 'application/zip', sizeBytes: 2048, category: 'digitalProduct', headerBytes: zipHeader }).valid, true);
  assert.equal(validateUploadedFile({ fileName: 'hero.webp', mimeType: 'image/webp', sizeBytes: 2048, category: 'image', headerBytes: webpHeader }).valid, true);
  assert.equal(validateUploadedFile({ fileName: 'flyer.psd', mimeType: 'image/vnd.adobe.photoshop', sizeBytes: 4096, category: 'artwork', headerBytes: psdHeader }).valid, true);
  assert.equal(validateUploadedFile({ fileName: 'logo.ai', mimeType: 'application/postscript', sizeBytes: 4096, category: 'artwork', headerBytes: aiEpsHeader }).valid, true);
  assert.equal(validateUploadedFile({ fileName: 'billbook.cdr', mimeType: 'application/x-cdr', sizeBytes: 4096, category: 'artwork', headerBytes: cdrRiffHeader }).valid, true);
});

test('validateUploadedFile blocks spoofed headers, double extensions, null bytes, and path traversal', () => {
  const pdfHeader = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]);
  const scriptHeader = new Uint8Array([0x3c, 0x73, 0x63, 0x72]);

  assert.equal(validateUploadedFile({ fileName: 'fake.pdf', mimeType: 'application/pdf', sizeBytes: 512, category: 'artwork', headerBytes: scriptHeader }).valid, false);
  assert.equal(validateUploadedFile({ fileName: 'fake.webp', mimeType: 'image/webp', sizeBytes: 512, category: 'image', headerBytes: new Uint8Array([0x3c, 0x73, 0x63, 0x72, 0x69, 0x70, 0x74, 0x3e, 0, 0, 0, 0]) }).valid, false);
  assert.equal(validateUploadedFile({ fileName: 'card.exe.pdf', mimeType: 'application/pdf', sizeBytes: 512, category: 'artwork', headerBytes: pdfHeader }).valid, false);
  assert.equal(validateUploadedFile({ fileName: 'invoice.svg.png', mimeType: 'image/png', sizeBytes: 512, category: 'image', headerBytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47]) }).valid, false);
  assert.equal(validateUploadedFile({ fileName: 'bad\0file.pdf', mimeType: 'application/pdf', sizeBytes: 512, category: 'artwork', headerBytes: pdfHeader }).valid, false);
  assert.equal(validateUploadedFile({ fileName: '../../etc/passwd.pdf', mimeType: 'application/pdf', sizeBytes: 512, category: 'artwork', headerBytes: pdfHeader }).valid, false);
  assert.equal(validateUploadedFile({ fileName: 'empty.pdf', mimeType: 'application/pdf', sizeBytes: 0, category: 'artwork', headerBytes: pdfHeader }).valid, false);
});

test('sanitizeDownloadFilename strips header injection, quotes, and traversal segments', () => {
  assert.equal(sanitizeDownloadFilename('../../evil\r\n"file".pdf'), 'evilfile.pdf');
  assert.equal(sanitizeDownloadFilename('   ..   ', 'fallback.pdf'), 'fallback.pdf');
  assert.equal(sanitizeDownloadFilename('folder/LP-2026-0001.pdf'), 'LP-2026-0001.pdf');
});

test('Razorpay HMAC payment and webhook signature verification', () => {
  const secret = 'rzp_test_secret_12345';
  const orderId = 'order_ABC123';
  const paymentId = 'pay_XYZ789';
  const validSig = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');

  assert.equal(
    verifyRazorpayPaymentSignature({
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      razorpaySignature: validSig,
      keySecret: secret,
    }),
    true
  );

  assert.equal(
    verifyRazorpayPaymentSignature({
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      razorpaySignature: 'tampered_signature',
      keySecret: secret,
    }),
    false
  );

  const rawBody = JSON.stringify({ event: 'payment.captured' });
  const webhookSig = crypto.createHmac('sha256', 'whsec_123').update(rawBody).digest('hex');
  assert.equal(verifyRazorpayWebhookSignature({ rawBody, signature: webhookSig, webhookSecret: 'whsec_123' }), true);
  assert.equal(verifyRazorpayWebhookSignature({ rawBody, signature: 'bad', webhookSecret: 'whsec_123' }), false);
});

test('Signed download tokens validate ownership and enforce expiry', () => {
  const secret = 'signing_secret_key';
  const now = 1_700_000_000_000;
  const token = createSignedDownloadToken(
    {
      resourceType: 'paid_product',
      resourceId: 'dp-1',
      orderId: 'ord-1',
      userId: 'user-1',
      expiresAt: now + 60_000,
    },
    secret
  );

  const ok = verifySignedDownloadToken(token, secret, now + 30_000);
  assert.equal(ok.valid, true);
  assert.equal(ok.payload?.resourceId, 'dp-1');

  const expired = verifySignedDownloadToken(token, secret, now + 120_000);
  assert.equal(expired.valid, false);
});

test('Checkout session tokens validate order binding, tampering, and expiry', () => {
  const secret = 'checkout_secret_key';
  const now = 1_700_000_000_000;
  const token = createCheckoutSessionToken(
    { orderId: 'ord-123', customerId: 'guest-abc', expiresAt: now + 60_000 },
    secret
  );

  const ok = verifyCheckoutSessionToken(token, secret, now + 10_000);
  assert.equal(ok.valid, true);
  assert.equal(ok.payload?.orderId, 'ord-123');
  assert.equal(ok.payload?.customerId, 'guest-abc');

  const tampered = `${token.slice(0, -2)}xx`;
  assert.equal(verifyCheckoutSessionToken(tampered, secret, now + 10_000).valid, false);
  assert.equal(verifyCheckoutSessionToken(token, secret, now + 120_000).valid, false);
  assert.equal(verifyCheckoutSessionToken(undefined, secret, now).valid, false);
});

test('isSafeHref blocks javascript and data URIs while allowing safe routes', () => {
  assert.equal(isSafeHref('/services/visiting-cards'), true);
  assert.equal(isSafeHref('https://lakshmiprinters.in'), true);
  assert.equal(isSafeHref('mailto:lakshmiprinters7977@gmail.com'), true);
  assert.equal(isSafeHref('tel:+918985827977'), true);
  assert.equal(isSafeHref('javascript:alert(1)'), false);
  assert.equal(isSafeHref('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeHref('//evil.example.com'), false);
});
