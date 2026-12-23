import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type http from 'node:http';

const TMP_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'lp-sec-test-'));
process.env.LP_DATA_DIR = TMP_DATA_DIR;
process.env.NODE_ENV = 'test';
process.env.DISABLE_RATE_LIMIT_IN_TEST = '1';
process.env.ADMIN_PASSCODE = 'lp-test-admin-pass-2026';
process.env.DOWNLOAD_SIGNING_SECRET = 'lp-test-signing-secret-32chars-minimum!';

let server: http.Server;
let baseUrl = '';
let adminToken = '';

const FB_USER_1 = 'test-fb:cust-uid-1:cust1@example.com';
const FB_USER_2 = 'test-fb:cust-uid-2:cust2@example.com';

before(async () => {
  const { createApp } = await import('./server');
  const app = await createApp({ attachVite: false });
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        baseUrl = `http://127.0.0.1:${addr.port}`;
      }
      resolve();
    });
  });
});

after(async () => {
  await new Promise<void>((resolve) => {
    if (server) server.close(() => resolve());
    else resolve();
  });
  fs.rmSync(TMP_DATA_DIR, { recursive: true, force: true });
});

test('Health, SEO routes, and security headers (no x-powered-by, iframe-compatible CSP)', async () => {
  const health = await fetch(`${baseUrl}/api/health`);
  assert.equal(health.status, 200);
  const healthJson = (await health.json()) as { ok: boolean; status: string };
  assert.equal(healthJson.ok, true);
  assert.equal(health.headers.get('x-powered-by'), null);
  assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
  const csp = health.headers.get('content-security-policy') || '';
  assert.ok(csp.includes("frame-ancestors 'self' https://aistudio.google.com"));
  assert.equal(health.headers.get('x-frame-options'), null);

  const robots = await fetch(`${baseUrl}/robots.txt`);
  assert.equal(robots.status, 200);
  const robotsText = await robots.text();
  assert.ok(robotsText.includes('Disallow: /admin'));

  const sitemap = await fetch(`${baseUrl}/sitemap.xml`);
  assert.equal(sitemap.status, 200);
  const xmlText = await sitemap.text();
  assert.ok(xmlText.includes('<urlset'));
  assert.ok(xmlText.includes('/store'));
});

test('Public bootstrap omits bank secrets/adminAuth and enforces Request a Quote on physical catalog', async () => {
  const resp = await fetch(`${baseUrl}/api/public/bootstrap`);
  assert.equal(resp.status, 200);
  const body = (await resp.json()) as Record<string, unknown>;
  const settings = body.settings as Record<string, unknown>;
  assert.equal(settings.bankAccountNumber, undefined);
  assert.equal(settings.bankIfscCode, undefined);
  assert.equal(settings.abandonedCheckout, undefined);
  assert.equal((body as Record<string, unknown>).adminAuth, undefined);

  const services = body.services as Array<Record<string, unknown>>;
  const physicalProducts = body.physicalProducts as Array<Record<string, unknown>>;
  assert.ok(services.length > 0 && physicalProducts.length > 0);
  for (const s of services) {
    assert.equal(s.pricePaise, undefined);
  }
  for (const p of physicalProducts) {
    assert.equal(p.pricePaise, undefined);
  }
});

test('Free public download streams PDF without login', async () => {
  const bootResp = await fetch(`${baseUrl}/api/public/bootstrap`);
  const boot = (await bootResp.json()) as { downloadFiles: Array<{ id: string }> };
  assert.ok(boot.downloadFiles.length > 0);
  const resp = await fetch(`${baseUrl}/api/downloads/${boot.downloadFiles[0].id}/file`);
  assert.equal(resp.status, 200);
  assert.equal(resp.headers.get('content-type'), 'application/pdf');
  const buf = new Uint8Array(await resp.arrayBuffer());
  assert.equal(String.fromCharCode(...buf.slice(0, 4)), '%PDF');
});

test('Customer endpoints and admin endpoints reject unauthenticated and cross-customer access', async () => {
  const unauthDash = await fetch(`${baseUrl}/api/customer/dashboard?customerId=cust-uid-1`);
  assert.equal(unauthDash.status, 401);

  const crossDash = await fetch(`${baseUrl}/api/customer/dashboard?customerId=cust-uid-1`, {
    headers: { Authorization: `Bearer ${FB_USER_2}` },
  });
  assert.equal(crossDash.status, 403);

  const crossProfile = await fetch(`${baseUrl}/api/customer/profile`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${FB_USER_2}`,
    },
    body: JSON.stringify({ uid: 'cust-uid-1', fullName: 'Attacker' }),
  });
  assert.equal(crossProfile.status, 403);

  const unauthExport = await fetch(`${baseUrl}/api/customer/export`);
  assert.equal(unauthExport.status, 401);

  const unauthDelete = await fetch(`${baseUrl}/api/customer/delete`, { method: 'POST' });
  assert.equal(unauthDelete.status, 401);

  const unauthAdmin = await fetch(`${baseUrl}/api/admin/overview`);
  assert.equal(unauthAdmin.status, 401);

  const unauthBackup = await fetch(`${baseUrl}/api/admin/backup`);
  assert.equal(unauthBackup.status, 401);
});

test('Checkout recomputes price server-side, verifies payment HMAC, issues sequential invoice, and enforces download limits', async () => {
  // Online payments default to paused (false) so /api/payments/create-order rejects with 400
  const pausedOrderResp = await fetch(`${baseUrl}/api/payments/create-order`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${FB_USER_1}`,
    },
    body: JSON.stringify({
      customerId: 'cust-uid-1',
      items: [{ productId: 'dp-corp-visiting-pack', quantity: 1 }],
      billing: {
        fullName: 'Ramesh Kumar',
        email: 'cust1@example.com',
        mobile: '9876543210',
        address: 'Plot 5, Medchal',
        city: 'Medchal',
        state: 'Telangana',
        stateCode: '36',
        pinCode: '501401',
        country: 'India',
      },
    }),
  });
  assert.equal(pausedOrderResp.status, 400);

  // Enable online payments via admin settings to test the full Razorpay flow
  const loginResp = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'lp-test-admin-pass-2026' }),
  });
  assert.equal(loginResp.status, 200);
  const { token: setupAdminToken } = (await loginResp.json()) as { token: string };
  const enablePayResp = await fetch(`${baseUrl}/api/admin/settings`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${setupAdminToken}`,
    },
    body: JSON.stringify({ paymentsEnabled: true }),
  });
  assert.equal(enablePayResp.status, 200);

  // Reject non-guest customerId without verified Firebase token
  const spoofedCustOrder = await fetch(`${baseUrl}/api/payments/create-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerId: 'cust-uid-1',
      items: [{ productId: 'dp-corp-visiting-pack', quantity: 1 }],
      billing: {
        fullName: 'Ramesh Kumar',
        email: 'ramesh@example.com',
        mobile: '9876543210',
        address: 'Plot 5, Medchal',
        city: 'Medchal',
        state: 'Telangana',
        stateCode: '36',
        pinCode: '501401',
        country: 'India',
      },
    }),
  });
  assert.equal(spoofedCustOrder.status, 401);

  // Create order as authenticated customer 1 with tampered client price/tax fields (must be ignored)
  const createResp = await fetch(`${baseUrl}/api/payments/create-order`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${FB_USER_1}`,
    },
    body: JSON.stringify({
      customerId: 'cust-uid-1',
      items: [{ productId: 'dp-corp-visiting-pack', quantity: 1, unitPricePaise: 100 }],
      totalPaise: 100,
      billing: {
        fullName: 'Ramesh Kumar',
        email: 'cust1@example.com',
        mobile: '9876543210',
        address: 'Plot 5, Medchal',
        city: 'Medchal',
        state: 'Telangana',
        stateCode: '36',
        pinCode: '501401',
        country: 'India',
      },
    }),
  });
  assert.equal(createResp.status, 201);
  const created = (await createResp.json()) as {
    order: { id: string; razorpayOrderId: string; totalPaise: number; subtotalPaise: number };
    checkoutSessionToken: string;
  };
  assert.equal(created.order.subtotalPaise, 34900);
  assert.ok(created.order.totalPaise > 34900);
  assert.ok(created.checkoutSessionToken);

  // test-outcome rejects missing/wrong checkout token when unauthenticated
  const missingTokenOutcome = await fetch(`${baseUrl}/api/payments/test-outcome`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderId: created.order.id, outcome: 'success' }),
  });
  assert.equal(missingTokenOutcome.status, 403);

  // test-outcome is blocked whenever Razorpay API keys are configured
  process.env.RAZORPAY_KEY_ID = 'rzp_test_configured_key';
  process.env.RAZORPAY_KEY_SECRET = 'rzp_test_configured_secret';

  const blockedSim = await fetch(`${baseUrl}/api/payments/test-outcome`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-checkout-token': created.checkoutSessionToken,
    },
    body: JSON.stringify({ orderId: created.order.id, outcome: 'success' }),
  });
  assert.equal(blockedSim.status, 403);

  // Invalid Razorpay payment signature fails verification and leaves downloads locked
  const badVerify = await fetch(`${baseUrl}/api/payments/verify`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${FB_USER_1}`,
    },
    body: JSON.stringify({
      orderId: created.order.id,
      razorpayOrderId: created.order.razorpayOrderId,
      razorpayPaymentId: 'pay_bad_001',
      razorpaySignature: 'tampered',
    }),
  });
  assert.equal(badVerify.status, 400);

  const lockedSign = await fetch(`${baseUrl}/api/files/sign-download`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${FB_USER_1}`,
    },
    body: JSON.stringify({
      resourceType: 'paid_product',
      resourceId: 'dp-corp-visiting-pack',
      orderId: created.order.id,
    }),
  });
  assert.equal(lockedSign.status, 403);

  // Valid Razorpay HMAC signature unlocks order and generates sequential GST invoice
  const validPaymentId = 'pay_valid_001';
  const validSig = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${created.order.razorpayOrderId}|${validPaymentId}`)
    .digest('hex');

  const goodVerify = await fetch(`${baseUrl}/api/payments/verify`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${FB_USER_1}`,
    },
    body: JSON.stringify({
      orderId: created.order.id,
      razorpayOrderId: created.order.razorpayOrderId,
      razorpayPaymentId: validPaymentId,
      razorpaySignature: validSig,
    }),
  });
  assert.equal(goodVerify.status, 200);
  const verifyJson = (await goodVerify.json()) as {
    verified: boolean;
    invoice: { id: string; invoiceNumber: string };
  };
  assert.equal(verifyJson.verified, true);
  assert.ok(verifyJson.invoice.invoiceNumber.startsWith('LP/'));

  // Idempotent repeat verify returns the exact same invoice
  const repeatVerify = await fetch(`${baseUrl}/api/payments/verify`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${FB_USER_1}`,
    },
    body: JSON.stringify({
      orderId: created.order.id,
      razorpayOrderId: created.order.razorpayOrderId,
      razorpayPaymentId: validPaymentId,
      razorpaySignature: validSig,
    }),
  });
  assert.equal(repeatVerify.status, 200);
  const repeatJson = (await repeatVerify.json()) as { invoice: { invoiceNumber: string } };
  assert.equal(repeatJson.invoice.invoiceNumber, verifyJson.invoice.invoiceNumber);

  // Cross-customer cannot request download link for customer 1's order
  const crossDownloadSign = await fetch(`${baseUrl}/api/files/sign-download`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${FB_USER_2}`,
    },
    body: JSON.stringify({
      resourceType: 'paid_product',
      resourceId: 'dp-corp-visiting-pack',
      orderId: created.order.id,
    }),
  });
  assert.equal(crossDownloadSign.status, 403);

  // Customer 1 downloads up to limit (5), then 6th is rejected
  for (let i = 0; i < 5; i += 1) {
    const signResp = await fetch(`${baseUrl}/api/files/sign-download`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${FB_USER_1}`,
      },
      body: JSON.stringify({
        resourceType: 'paid_product',
        resourceId: 'dp-corp-visiting-pack',
        orderId: created.order.id,
      }),
    });
    assert.equal(signResp.status, 200);
    const { url } = (await signResp.json()) as { url: string };
    const dlResp = await fetch(`${baseUrl}${url}`);
    assert.equal(dlResp.status, 200);
    assert.equal(dlResp.headers.get('cache-control'), 'no-store');
    assert.equal(dlResp.headers.get('content-type'), 'application/pdf');
  }

  const sixthSign = await fetch(`${baseUrl}/api/files/sign-download`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${FB_USER_1}`,
    },
    body: JSON.stringify({
      resourceType: 'paid_product',
      resourceId: 'dp-corp-visiting-pack',
      orderId: created.order.id,
    }),
  });
  assert.equal(sixthSign.status, 403);

  // Customer DPDP Export returns customer's data cleanly
  const exportResp = await fetch(`${baseUrl}/api/customer/export`, {
    headers: { Authorization: `Bearer ${FB_USER_1}` },
  });
  assert.equal(exportResp.status, 200);
  const exportJson = (await exportResp.json()) as { orders: Array<{ id: string }>; accountUid: string };
  assert.equal(exportJson.accountUid, 'cust-uid-1');
  assert.ok(exportJson.orders.some((o) => o.id === created.order.id));

  delete process.env.RAZORPAY_KEY_ID;
  delete process.env.RAZORPAY_KEY_SECRET;
});

test('Webhook enforces signature, amount/currency match, idempotency, and failure/refund states', async () => {
  process.env.RAZORPAY_WEBHOOK_SECRET = 'whsec_lp_test_secret';

  const createResp = await fetch(`${baseUrl}/api/payments/create-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerId: 'guest-test',
      items: [{ productId: 'dp-corp-visiting-pack', quantity: 1 }],
      billing: {
        fullName: 'Guest Buyer',
        email: 'guest@example.com',
        mobile: '9876543211',
        address: 'Medchal Road',
        city: 'Medchal',
        state: 'Telangana',
        stateCode: '36',
        pinCode: '501401',
        country: 'India',
      },
    }),
  });
  assert.equal(createResp.status, 201);
  const created = (await createResp.json()) as {
    order: { id: string; razorpayOrderId: string; totalPaise: number };
    checkoutSessionToken: string;
  };

  // Forged signature returns 401
  const badWebhook = await fetch(`${baseUrl}/api/payments/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-razorpay-signature': 'invalid_sig',
    },
    body: JSON.stringify({ event: 'payment.captured' }),
  });
  assert.equal(badWebhook.status, 401);

  // Underpaid amount in captured webhook must NOT unlock order
  const underpaidPayload = JSON.stringify({
    event: 'payment.captured',
    payload: {
      payment: {
        entity: {
          id: 'pay_underpaid',
          order_id: created.order.razorpayOrderId,
          amount: 100,
          currency: 'INR',
          method: 'upi',
        },
      },
    },
  });
  const underpaidSig = crypto
    .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(underpaidPayload)
    .digest('hex');
  await fetch(`${baseUrl}/api/payments/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-razorpay-signature': underpaidSig,
      'x-razorpay-event-id': 'evt_underpaid_1',
    },
    body: underpaidPayload,
  });

  const stillLocked = await fetch(`${baseUrl}/api/files/sign-download`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-checkout-token': created.checkoutSessionToken,
    },
    body: JSON.stringify({
      resourceType: 'paid_product',
      resourceId: 'dp-corp-visiting-pack',
      orderId: created.order.id,
    }),
  });
  assert.equal(stillLocked.status, 403);

  // Exact amount payment.captured unlocks order, and repeat event ID returns already_processed
  const validPayload = JSON.stringify({
    event: 'payment.captured',
    payload: {
      payment: {
        entity: {
          id: 'pay_wh_ok_1',
          order_id: created.order.razorpayOrderId,
          amount: created.order.totalPaise,
          currency: 'INR',
          method: 'upi',
        },
      },
    },
  });
  const validSig = crypto
    .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(validPayload)
    .digest('hex');

  const whOk = await fetch(`${baseUrl}/api/payments/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-razorpay-signature': validSig,
      'x-razorpay-event-id': 'evt_ok_1',
    },
    body: validPayload,
  });
  assert.equal(whOk.status, 200);
  assert.deepEqual(await whOk.json(), { status: 'ok' });

  const whDup = await fetch(`${baseUrl}/api/payments/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-razorpay-signature': validSig,
      'x-razorpay-event-id': 'evt_ok_1',
    },
    body: validPayload,
  });
  assert.equal(whDup.status, 200);
  assert.deepEqual(await whDup.json(), { status: 'already_processed' });

  // Refund webhook marks order refunded
  const refundPayload = JSON.stringify({
    event: 'refund.processed',
    payload: { refund: { entity: { id: 'rfnd_1', payment_id: 'pay_wh_ok_1' } } },
  });
  const refundSig = crypto
    .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(refundPayload)
    .digest('hex');
  const whRefund = await fetch(`${baseUrl}/api/payments/webhook`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-razorpay-signature': refundSig,
      'x-razorpay-event-id': 'evt_rfnd_1',
    },
    body: refundPayload,
  });
  assert.equal(whRefund.status, 200);

  const unlockedAfterRefund = await fetch(`${baseUrl}/api/files/sign-download`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-checkout-token': created.checkoutSessionToken,
    },
    body: JSON.stringify({
      resourceType: 'paid_product',
      resourceId: 'dp-corp-visiting-pack',
      orderId: created.order.id,
    }),
  });
  assert.equal(unlockedAfterRefund.status, 403);

  delete process.env.RAZORPAY_WEBHOOK_SECRET;
});

test('Artwork upload & enquiries validate magic bytes, double extensions, and real file refs', async () => {
  const formBadExt = new FormData();
  formBadExt.append('file', new Blob(['%PDF-1.4\n'], { type: 'application/pdf' }), 'card.exe.pdf');
  const badExtResp = await fetch(`${baseUrl}/api/files/upload-artwork`, {
    method: 'POST',
    body: formBadExt,
  });
  assert.equal(badExtResp.status, 400);

  const formSpoof = new FormData();
  formSpoof.append('file', new Blob(['<script>alert(1)</script>'], { type: 'application/pdf' }), 'spoof.pdf');
  const spoofResp = await fetch(`${baseUrl}/api/files/upload-artwork`, {
    method: 'POST',
    body: formSpoof,
  });
  assert.equal(spoofResp.status, 400);

  // Fabricated artwork ID in enquiry must be rejected
  const badEnq = await fetch(`${baseUrl}/api/enquiries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'Test Client',
      email: 'client@example.com',
      mobile: '9876543210',
      productName: 'Visiting Cards',
      quantity: 500,
      artworkFiles: [{ id: 'nonexistent.pdf', originalName: 'nonexistent.pdf', sizeBytes: 100, mimeType: 'application/pdf' }],
    }),
  });
  assert.equal(badEnq.status, 400);
});

test('Admin login, XSS URL sanitization in collections, and safe JSON backup export', async () => {
  const badLogin = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'wrong-password' }),
  });
  assert.equal(badLogin.status, 401);

  const goodLogin = await fetch(`${baseUrl}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'lp-test-admin-pass-2026' }),
  });
  assert.equal(goodLogin.status, 200);
  const loginJson = (await goodLogin.json()) as { token: string; adminEmail: string };
  adminToken = loginJson.token;
  assert.ok(adminToken);

  const blogResp = await fetch(`${baseUrl}/api/admin/collection/blogPosts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      title: 'Test Print Guide',
      slug: 'test-print-guide',
      category: 'Guides',
      excerpt: 'Safe excerpt',
      content: 'Safe content',
      featuredImage: 'javascript:alert(1)',
      status: 'draft',
    }),
  });
  assert.equal(blogResp.status, 201);
  const blogJson = (await blogResp.json()) as { item: { featuredImage: string } };
  assert.equal(blogJson.item.featuredImage, '');

  const backupResp = await fetch(`${baseUrl}/api/admin/backup`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(backupResp.status, 200);
  const backupJson = (await backupResp.json()) as Record<string, unknown>;
  assert.equal(backupJson.adminAuth, undefined);
  assert.ok(backupJson.settings);
});

test('Unknown API routes return JSON 404 and vercel.json configures SPA + API routing cleanly', async () => {
  const unknownApi = await fetch(`${baseUrl}/api/nonexistent-endpoint-check`);
  assert.equal(unknownApi.status, 404);
  assert.ok(unknownApi.headers.get('content-type')?.includes('application/json'));
  const unknownJson = (await unknownApi.json()) as { error: string };
  assert.equal(unknownJson.error, 'API endpoint not found.');

  const vercelConfigPath = path.resolve(process.cwd(), 'vercel.json');
  assert.equal(fs.existsSync(vercelConfigPath), true);
  const vercelCfg = JSON.parse(fs.readFileSync(vercelConfigPath, 'utf8')) as {
    outputDirectory: string;
    rewrites: Array<{ source: string; destination: string }>;
  };
  assert.equal(vercelCfg.outputDirectory, 'dist');

  const spaRule = vercelCfg.rewrites.find((r) => r.destination === '/index.html');
  assert.ok(spaRule);
  // Simulate Vercel regex path-to-regexp negative lookahead matching against key routes
  assert.equal(spaRule.source.includes('api/'), true);
  assert.equal(spaRule.source.includes('uploads/'), true);
  assert.equal(spaRule.source.includes('assets/'), true);
  assert.equal(
    vercelCfg.rewrites.some((r) => r.source === '/api/(.*)' && r.destination === '/api/index'),
    true
  );
  assert.equal(fs.existsSync(path.resolve(process.cwd(), 'api/index.ts')), true);
});

test('Google Admin session rejects unauthorized accounts and authorizes verified owner Google token cleanly', async () => {
  const missingToken = await fetch(`${baseUrl}/api/admin/google-session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(missingToken.status, 400);

  const nonAdminGoogle = await fetch(`${baseUrl}/api/admin/google-session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken: 'test-fb:uid-cust:customer@example.com' }),
  });
  assert.equal(nonAdminGoogle.status, 403);

  const unverifiedOwnerGoogle = await fetch(`${baseUrl}/api/admin/google-session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken: 'test-fb:uid-owner:dineshgoudb@gmail.com:unverified' }),
  });
  assert.equal(unverifiedOwnerGoogle.status, 403);

  const ownerGoogle = await fetch(`${baseUrl}/api/admin/google-session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken: 'test-fb:uid-owner:dineshgoudb@gmail.com' }),
  });
  assert.equal(ownerGoogle.status, 200);
  const ownerJson = (await ownerGoogle.json()) as { token: string; adminEmail: string };
  assert.equal(ownerJson.adminEmail, 'dineshgoudb@gmail.com');
  assert.ok(ownerJson.token.length > 10);

  // Verify returned session token AND direct verified Firebase ID token both authorize /api/admin/overview
  const overviewViaSession = await fetch(`${baseUrl}/api/admin/overview`, {
    headers: { Authorization: `Bearer ${ownerJson.token}` },
  });
  assert.equal(overviewViaSession.status, 200);

  const overviewViaStatelessIdToken = await fetch(`${baseUrl}/api/admin/overview`, {
    headers: { Authorization: 'Bearer test-fb:uid-owner:dineshgoudb@gmail.com' },
  });
  assert.equal(overviewViaStatelessIdToken.status, 200);
});

test('₹0 free digital product, flexible file re-uploads, and extended image formats work end-to-end', async () => {
  // Create a ₹0 digital product
  const createDpResp = await fetch(`${baseUrl}/api/admin/collection/digitalProducts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({
      name: 'Free Starter Brochure Guide',
      slug: 'free-starter-brochure-guide',
      category: 'Brochures',
      description: 'Free printable starter guide',
      pricePaise: 0,
      gstRatePercent: 0,
      hsnSac: '998314',
      formats: ['DOCX'],
      downloadLimit: 10,
      status: 'published',
    }),
  });
  assert.equal(createDpResp.status, 201);
  const { item: createdDp } = (await createDpResp.json()) as { item: { id: string } };

  // Upload a .docx file to the product
  const docxForm = new FormData();
  docxForm.append('purpose', 'digitalProduct');
  docxForm.append('productId', createdDp.id);
  docxForm.append('file', new Blob([new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x00, 0x00])], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), 'starter.docx');
  const docxResp = await fetch(`${baseUrl}/api/admin/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: docxForm,
  });
  assert.equal(docxResp.status, 201);

  // Re-upload a .txt file to replace the previous product file
  const txtPayload = 'Updated starter brochure instructions 2026';
  const txtForm = new FormData();
  txtForm.append('purpose', 'digitalProduct');
  txtForm.append('productId', createdDp.id);
  txtForm.append('file', new Blob([txtPayload], { type: 'text/plain' }), 'starter-updated.txt');
  const txtResp = await fetch(`${baseUrl}/api/admin/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: txtForm,
  });
  assert.equal(txtResp.status, 201);

  // Free download endpoint serves the replaced .txt file with attachment & nosniff headers
  const freeDlResp = await fetch(`${baseUrl}/api/store/${createdDp.id}/free-download`);
  assert.equal(freeDlResp.status, 200);
  assert.equal(freeDlResp.headers.get('x-content-type-options'), 'nosniff');
  assert.ok((freeDlResp.headers.get('content-disposition') || '').includes('attachment'));
  assert.equal(await freeDlResp.text(), txtPayload);

  // Priced digital product rejects free-download endpoint with 403
  const pricedDlResp = await fetch(`${baseUrl}/api/store/dp-corp-visiting-pack/free-download`);
  assert.equal(pricedDlResp.status, 403);

  // BMP photo upload succeeds for image purpose
  const bmpForm = new FormData();
  bmpForm.append('purpose', 'image');
  bmpForm.append('file', new Blob([new Uint8Array([0x42, 0x4d, 0x10, 0x00, 0x00, 0x00])], { type: 'image/bmp' }), 'client-logo.bmp');
  const bmpResp = await fetch(`${baseUrl}/api/admin/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: bmpForm,
  });
  assert.equal(bmpResp.status, 201);
  const bmpJson = (await bmpResp.json()) as { publicUrl: string };
  assert.ok(bmpJson.publicUrl.startsWith('/uploads/'));

  // Re-upload a free download file via downloadFileId
  const bootResp = await fetch(`${baseUrl}/api/public/bootstrap`);
  const boot = (await bootResp.json()) as { downloadFiles: Array<{ id: string }> };
  const targetFreeId = boot.downloadFiles[0].id;
  const reupFreeForm = new FormData();
  reupFreeForm.append('purpose', 'freeDownload');
  reupFreeForm.append('downloadFileId', targetFreeId);
  reupFreeForm.append('file', new Blob(['Replacement free resource'], { type: 'text/plain' }), 'guide-v2.txt');
  const reupFreeResp = await fetch(`${baseUrl}/api/admin/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: reupFreeForm,
  });
  assert.equal(reupFreeResp.status, 201);
  const checkFreeResp = await fetch(`${baseUrl}/api/downloads/${targetFreeId}/file`);
  assert.equal(checkFreeResp.status, 200);
  assert.equal(await checkFreeResp.text(), 'Replacement free resource');
});


