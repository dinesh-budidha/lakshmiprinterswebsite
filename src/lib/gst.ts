import type { OrderLineItem } from '../types/domain';

export interface InvoiceCalculationInput {
  items: Array<{
    productId: string;
    name: string;
    hsnSac: string;
    quantity: number;
    unitPricePaise: number;
    gstRatePercent: number;
  }>;
  sellerStateCode: string; // e.g., '36' for Telangana
  buyerStateCode: string;  // e.g., '36' for Telangana -> intra-state (CGST+SGST); else IGST
  discountPaise?: number;
  transportPaise?: number;
}

export interface InvoiceCalculationResult {
  items: OrderLineItem[];
  subtotalPaise: number;
  discountPaise: number;
  taxablePaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  taxPaise: number;
  transportPaise: number;
  roundOffPaise: number;
  totalPaise: number;
  isIntraState: boolean;
  amountInWords: string;
}

export const INDIAN_STATES: Array<{ name: string; code: string }> = [
  { name: 'Telangana', code: '36' },
  { name: 'Andhra Pradesh', code: '37' },
  { name: 'Karnataka', code: '29' },
  { name: 'Maharashtra', code: '27' },
  { name: 'Tamil Nadu', code: '33' },
  { name: 'Kerala', code: '32' },
  { name: 'Delhi', code: '07' },
  { name: 'Gujarat', code: '24' },
  { name: 'Rajasthan', code: '08' },
  { name: 'Uttar Pradesh', code: '09' },
  { name: 'West Bengal', code: '19' },
  { name: 'Madhya Pradesh', code: '23' },
  { name: 'Odisha', code: '21' },
  { name: 'Punjab', code: '03' },
  { name: 'Haryana', code: '06' },
  { name: 'Bihar', code: '10' },
  { name: 'Assam', code: '18' },
  { name: 'Chhattisgarh', code: '22' },
  { name: 'Jharkhand', code: '20' },
  { name: 'Goa', code: '30' },
];

export function formatINR(paise: number): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}

export function formatAmountPlain(paise: number): string {
  return (paise / 100).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function calculateInvoiceTotals(input: InvoiceCalculationInput): InvoiceCalculationResult {
  const sellerCode = (input.sellerStateCode || '36').trim();
  const buyerCode = (input.buyerStateCode || '36').trim();
  const isIntraState = sellerCode === buyerCode;

  const computedItems: OrderLineItem[] = input.items.map((item) => {
    const qty = Math.max(1, Math.floor(item.quantity));
    const unitPrice = Math.max(0, Math.round(item.unitPricePaise));
    const gstRate = Math.max(0, Math.min(28, item.gstRatePercent));
    const taxablePaise = qty * unitPrice;
    const taxPaise = Math.round((taxablePaise * gstRate) / 100);
    return {
      productId: item.productId,
      name: item.name,
      hsnSac: item.hsnSac || '',
      quantity: qty,
      unitPricePaise: unitPrice,
      gstRatePercent: gstRate,
      taxablePaise,
      taxPaise,
      lineTotalPaise: taxablePaise + taxPaise,
    };
  });

  const subtotalPaise = computedItems.reduce((sum, i) => sum + i.taxablePaise, 0);
  const discountPaise = Math.min(subtotalPaise, Math.max(0, Math.round(input.discountPaise || 0)));
  const taxablePaise = Math.max(0, subtotalPaise - discountPaise);

  // Proportionally scale tax if a discount was applied
  const discountFactor = subtotalPaise > 0 ? taxablePaise / subtotalPaise : 1;
  const rawTaxPaise = Math.round(
    computedItems.reduce((sum, i) => sum + i.taxPaise, 0) * discountFactor
  );

  let cgstPaise = 0;
  let sgstPaise = 0;
  let igstPaise = 0;

  if (isIntraState) {
    cgstPaise = Math.floor(rawTaxPaise / 2);
    sgstPaise = rawTaxPaise - cgstPaise;
  } else {
    igstPaise = rawTaxPaise;
  }

  const taxPaise = cgstPaise + sgstPaise + igstPaise;
  const transportPaise = Math.max(0, Math.round(input.transportPaise || 0));

  const unroundedTotal = taxablePaise + taxPaise + transportPaise;
  // Standard Indian GST rounding to nearest whole rupee (100 paise)
  const roundedTotal = Math.round(unroundedTotal / 100) * 100;
  const roundOffPaise = roundedTotal - unroundedTotal;

  return {
    items: computedItems,
    subtotalPaise,
    discountPaise,
    taxablePaise,
    cgstPaise,
    sgstPaise,
    igstPaise,
    taxPaise,
    transportPaise,
    roundOffPaise,
    totalPaise: roundedTotal,
    isIntraState,
    amountInWords: numberToIndianWords(roundedTotal),
  };
}

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigitsToWords(n: number): string {
  if (n === 0) return '';
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o > 0 ? `${TENS[t]} ${ONES[o]}` : TENS[t];
}

function threeDigitsToWords(n: number): string {
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const parts: string[] = [];
  if (h > 0) parts.push(`${ONES[h]} Hundred`);
  if (rem > 0) parts.push(twoDigitsToWords(rem));
  return parts.join(' ');
}

export function numberToIndianWords(paise: number): string {
  const absPaise = Math.max(0, Math.round(paise));
  const rupees = Math.floor(absPaise / 100);
  const remPaise = absPaise % 100;

  if (rupees === 0 && remPaise === 0) {
    return 'Zero Rupees Only';
  }

  const parts: string[] = [];
  let n = rupees;
  const crores = Math.floor(n / 10000000);
  n %= 10000000;
  const lakhs = Math.floor(n / 100000);
  n %= 100000;
  const thousands = Math.floor(n / 1000);
  n %= 1000;
  const hundredsAndUnits = n;

  if (crores > 0) parts.push(`${threeDigitsToWords(crores)} Crore`);
  if (lakhs > 0) parts.push(`${twoDigitsToWords(lakhs)} Lakh`);
  if (thousands > 0) parts.push(`${twoDigitsToWords(thousands)} Thousand`);
  if (hundredsAndUnits > 0) parts.push(threeDigitsToWords(hundredsAndUnits));

  const rupeeText = parts.length > 0 ? `${parts.join(' ')} Rupees` : '';
  const paiseText = remPaise > 0 ? `${twoDigitsToWords(remPaise)} Paise` : '';

  if (rupeeText && paiseText) return `${rupeeText} and ${paiseText} Only`;
  if (rupeeText) return `${rupeeText} Only`;
  return `${paiseText} Only`;
}

export function formatSequentialInvoiceNumber(prefix: string, sequence: number, date = new Date()): string {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  // Indian financial year (Apr - Mar)
  const fyStart = month >= 4 ? year % 100 : (year - 1) % 100;
  const fyEnd = (fyStart + 1) % 100;
  const fy = `${String(fyStart).padStart(2, '0')}-${String(fyEnd).padStart(2, '0')}`;
  const cleanPrefix = (prefix || 'LP').replace(/[^A-Z0-9-]/gi, '').toUpperCase();
  return `${cleanPrefix}/${fy}/${String(Math.max(1, sequence)).padStart(4, '0')}`;
}
