import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeWhatsAppNumber,
  getEffectiveDigitalPricePaise,
  isFreeDigitalProduct,
  buildDigitalProductWhatsAppUrl,
  buildCartWhatsAppUrl,
  formatFileSize,
} from './whatsapp';

test('normalizeWhatsAppNumber prepends 91 to 10-digit Indian numbers', () => {
  assert.equal(normalizeWhatsAppNumber('89858 27977'), '918985827977');
  assert.equal(normalizeWhatsAppNumber('+91 89858-27977'), '918985827977');
  assert.equal(normalizeWhatsAppNumber(''), '918985827977');
});

test('isFreeDigitalProduct and getEffectiveDigitalPricePaise handle ₹0 and discount prices', () => {
  assert.equal(isFreeDigitalProduct({ pricePaise: 0 }), true);
  assert.equal(isFreeDigitalProduct({ pricePaise: 19900 }), false);
  assert.equal(getEffectiveDigitalPricePaise({ pricePaise: 0, discountPricePaise: 100 }), 0);
  assert.equal(getEffectiveDigitalPricePaise({ pricePaise: 49900, discountPricePaise: 34900 }), 34900);
  assert.equal(getEffectiveDigitalPricePaise({ pricePaise: 49900, discountPricePaise: 0 }), 49900);
});

test('buildDigitalProductWhatsAppUrl pre-fills product details cleanly', () => {
  const url = buildDigitalProductWhatsAppUrl({
    product: {
      name: 'Wedding Card Pack',
      slug: 'wedding-card-pack',
      category: 'Invitations',
      formats: ['CDR', 'PDF'],
      pricePaise: 49900,
      discountPricePaise: 34900,
    },
    settings: {
      businessName: 'Lakshmi Printers',
      phone: '+91 89858 27977',
      whatsappNumber: '+91 89858 27977',
    },
    pageUrl: 'https://lakshmiprinterswebsite.vercel.app/store/wedding-card-pack',
  });
  assert.ok(url.startsWith('https://wa.me/918985827977?text='));
  const decoded = decodeURIComponent(url.split('?text=')[1]);
  assert.ok(decoded.includes('Wedding Card Pack'));
  assert.ok(decoded.includes('CDR, PDF'));
  assert.ok(decoded.includes('Rs. 349'));
  assert.ok(decoded.includes('https://lakshmiprinterswebsite.vercel.app/store/wedding-card-pack'));
});

test('buildCartWhatsAppUrl lists paid items only and skips free items', () => {
  const url = buildCartWhatsAppUrl({
    items: [
      {
        productId: 'dp-1',
        slug: 'card',
        name: 'Business Card Template',
        category: 'Cards',
        formats: ['CDR'],
        unitPricePaise: 29900,
        quantity: 2,
        gstRatePercent: 18,
        hsnSac: '998314',
      },
      {
        productId: 'dp-free',
        slug: 'free-kit',
        name: 'Free Color Swatch',
        category: 'Utilities',
        formats: ['PDF'],
        unitPricePaise: 0,
        quantity: 1,
        gstRatePercent: 0,
        hsnSac: '998314',
      },
    ],
  });
  const decoded = decodeURIComponent(url.split('?text=')[1]);
  assert.ok(decoded.includes('Business Card Template (Qty: 2)'));
  assert.ok(!decoded.includes('Free Color Swatch'));
});

test('formatFileSize returns readable labels', () => {
  assert.equal(formatFileSize(0), '');
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(formatFileSize(2 * 1024 * 1024), '2.0 MB');
});
