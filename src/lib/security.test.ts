import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  validateUploadedFile,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
  createSignedDownloadToken,
  verifySignedDownloadToken,
  isSafeHref,
} from './security';

test('validateUploadedFile accepts valid PDF with magic bytes and blocks spoofing or traversal', () => {
  const pdfHeader = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]);
  assert.equal(
    validateUploadedFile({
      fileName: 'brochure-artwork.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 102400,
      category: 'artwork',
      headerBytes: pdfHeader,
    }).valid,
    true
  );

  // Spoofed PDF extension with script text header
  const fakeHeader = new Uint8Array([0x3c, 0x73, 0x63, 0x72]);
  assert.equal(
    validateUploadedFile({
      fileName: 'fake.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 512,
      category: 'artwork',
      headerBytes: fakeHeader,
    }).valid,
    false
  );

  // Path traversal filename
  assert.equal(
    validateUploadedFile({
      fileName: '../../etc/passwd.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 512,
      category: 'artwork',
      headerBytes: pdfHeader,
    }).valid,
    false
  );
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

test('isSafeHref blocks javascript and data URIs while allowing safe routes', () => {
  assert.equal(isSafeHref('/services/visiting-cards'), true);
  assert.equal(isSafeHref('https://lakshmiprinters.in'), true);
  assert.equal(isSafeHref('javascript:alert(1)'), false);
  assert.equal(isSafeHref('data:text/html,<script>alert(1)</script>'), false);
});
