import type { BusinessSettings, CartItem, DigitalProduct } from '../types/domain';

export function normalizeWhatsAppNumber(raw?: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (!digits) return '918985827977';
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function getEffectiveDigitalPricePaise(product: Pick<DigitalProduct, 'pricePaise' | 'discountPricePaise'>): number {
  if (product.pricePaise <= 0) return 0;
  if (
    typeof product.discountPricePaise === 'number' &&
    product.discountPricePaise > 0 &&
    product.discountPricePaise < product.pricePaise
  ) {
    return product.discountPricePaise;
  }
  return product.pricePaise;
}

export function isFreeDigitalProduct(product: Pick<DigitalProduct, 'pricePaise'>): boolean {
  return product.pricePaise <= 0;
}

function formatPaiseForWhatsApp(paise: number): string {
  const rupees = paise / 100;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: Number.isInteger(rupees) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(rupees);
  return `Rs. ${formatted}`;
}

export function buildDigitalProductWhatsAppUrl(params: {
  product: Pick<DigitalProduct, 'name' | 'slug' | 'category' | 'formats' | 'pricePaise' | 'discountPricePaise'>;
  settings?: Pick<BusinessSettings, 'whatsappNumber' | 'phone' | 'businessName'>;
  pageUrl?: string;
}): string {
  const waNumber = normalizeWhatsAppNumber(params.settings?.whatsappNumber || params.settings?.phone);
  const pricePaise = getEffectiveDigitalPricePaise(params.product);
  const business = params.settings?.businessName || 'Lakshmi Printers';

  const lines = [
    `Hello ${business},`,
    `I would like to request pricing / buy this digital product:`,
    '',
    `Product: ${params.product.name}`,
    `Category: ${params.product.category}`,
    `Formats: ${params.product.formats.length > 0 ? params.product.formats.join(', ') : 'Standard'}`,
    ...(pricePaise > 0 ? [`Listed Price: ${formatPaiseForWhatsApp(pricePaise)} (excl. GST)`] : []),
    ...(params.pageUrl ? [`Link: ${params.pageUrl}`] : []),
    '',
    'Please share the final price and payment/delivery details. Thank you!',
  ];

  return `https://wa.me/${waNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildCartWhatsAppUrl(params: {
  items: CartItem[];
  settings?: Pick<BusinessSettings, 'whatsappNumber' | 'phone' | 'businessName'>;
}): string {
  const waNumber = normalizeWhatsAppNumber(params.settings?.whatsappNumber || params.settings?.phone);
  const business = params.settings?.businessName || 'Lakshmi Printers';
  const paidItems = params.items.filter((i) => i.unitPricePaise > 0);
  const lines = [
    `Hello ${business},`,
    `I would like to request pricing for the following digital products:`,
    '',
    ...paidItems.map(
      (item, idx) =>
        `${idx + 1}. ${item.name} (Qty: ${item.quantity}) — Listed: ${formatPaiseForWhatsApp(item.unitPricePaise * item.quantity)}`
    ),
    '',
    'Please share the final pricing and delivery instructions. Thank you!',
  ];
  return `https://wa.me/${waNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
