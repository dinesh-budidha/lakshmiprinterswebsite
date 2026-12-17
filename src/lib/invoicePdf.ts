import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { InvoiceRecord, QuotationRecord, BusinessSettings } from '../types/domain';
import { formatAmountPlain } from './gst.js';

function resolveAssetFile(relPath: string): string {
  const fromCwd = path.resolve(process.cwd(), relPath);
  if (fs.existsSync(fromCwd)) return fromCwd;
  try {
    const fromModule = fileURLToPath(new URL(`../../${relPath}`, import.meta.url));
    if (fs.existsSync(fromModule)) return fromModule;
  } catch {
    // ignore
  }
  return fromCwd;
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ' ' + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Programmatically populates the authoritative official Lakshmi Printers Tax Invoice PDF
 * (`Laxmi_Printers_Tax_Invoice_58f67079.pdf`, A4: 595.28 x 841.89 pt) without altering its design.
 */
export async function generateOfficialInvoicePdf(invoice: InvoiceRecord): Promise<Uint8Array> {
  const templatePath = resolveAssetFile('public/assets/aistudio/Laxmi_Printers_Tax_Invoice_58f67079.pdf');
  if (!fs.existsSync(templatePath)) {
    throw new Error('Official Lakshmi Printers Tax Invoice template PDF is missing.');
  }

  const templateBytes = fs.readFileSync(templatePath);
  const pdfDoc = await PDFDocument.load(templateBytes);
  const page = pdfDoc.getPage(0);

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.08, 0.1, 0.2);

  const drawText = (
    text: string,
    x: number,
    y: number,
    size = 8.5,
    bold = false,
    align: 'left' | 'right' | 'center' = 'left'
  ) => {
    const clean = (text || '').replace(/[^\x20-\x7E]/g, ' ').trim();
    if (!clean) return;
    const font = bold ? fontBold : fontRegular;
    const width = font.widthOfTextAtSize(clean, size);
    let drawX = x;
    if (align === 'right') drawX = x - width;
    else if (align === 'center') drawX = x - width / 2;
    page.drawText(clean, { x: drawX, y, size, font, color: ink });
  };

  // 1. Invoice Number & Date row (No. ... / Date : ...)
  drawText(invoice.invoiceNumber, 54, 653, 9.5, true);
  drawText(invoice.invoiceDate, 442, 653, 9.5, true);

  // 2. Buyer Details box (To, M/s. :, Address, State Code, GSTIN)
  drawText(invoice.buyerName, 74, 622, 9, true);
  const addrLines = wrapText(invoice.buyerAddress, 52).slice(0, 2);
  if (addrLines[0]) drawText(addrLines[0], 38, 606, 8.2);
  if (addrLines[1]) drawText(addrLines[1], 38, 591, 8.2);
  drawText(`${invoice.buyerStateCode} (${invoice.buyerState})`, 354, 591, 8.2, true);
  if (invoice.buyerGstin) {
    drawText(invoice.buyerGstin.toUpperCase(), 74, 574, 8.5, true);
  }

  // 3. PO / DC / Reference block (right side of buyer box)
  drawText(invoice.poNumber || invoice.orderNumber, 452, 622, 8.2);
  drawText(invoice.invoiceDate, 438, 606, 8.2);
  if (invoice.dcNumber) drawText(invoice.dcNumber, 452, 591, 8.2);
  if (invoice.paymentReference) {
    drawText(invoice.paymentReference.slice(0, 22), 438, 574, 7.5);
  }

  // 4. Transport & Consignee strip
  drawText(invoice.transportMode || 'Digital / Direct', 132, 547, 8);
  if (invoice.vehicleNumber) drawText(invoice.vehicleNumber, 294, 547, 8);
  drawText(invoice.invoiceDate, 488, 547, 8);

  const consigneeName = invoice.consigneeName || invoice.buyerName;
  const consigneeAddr = invoice.consigneeAddress || invoice.buyerAddress;
  drawText(consigneeName, 178, 530, 8.2);
  drawText(consigneeAddr.slice(0, 62), 78, 513, 8);
  if (invoice.buyerGstin) drawText(invoice.buyerGstin.toUpperCase(), 428, 513, 8);

  // 5. Mark "Original for Recipient" checkbox
  drawText('X', 68, 490, 9.5, true, 'center');

  // 6. Line Items Table (starts at y=444 descending)
  let rowY = 442;
  const maxRows = Math.min(invoice.items.length, 10);
  for (let i = 0; i < maxRows; i++) {
    const item = invoice.items[i];
    drawText(String(i + 1), 43, rowY, 8.5, false, 'center');
    const nameLines = wrapText(item.name, 46).slice(0, 2);
    drawText(nameLines[0], 62, rowY, 8.3, true);
    if (nameLines[1]) {
      drawText(nameLines[1], 62, rowY - 10, 7.8);
    }
    drawText(item.hsnSac || '-', 355, rowY, 8.2, false, 'center');
    drawText(String(item.quantity), 413, rowY, 8.5, false, 'center');
    drawText(formatAmountPlain(item.unitPricePaise), 492, rowY, 8.3, false, 'right');
    drawText(formatAmountPlain(item.taxablePaise), 562, rowY, 8.5, true, 'right');
    rowY -= nameLines.length > 1 ? 24 : 18;
  }

  // Discount note inside table if applicable
  if (invoice.discountPaise > 0 && rowY > 250) {
    drawText('Less: Discount', 62, rowY, 8.2, true);
    drawText(`-${formatAmountPlain(invoice.discountPaise)}`, 562, rowY, 8.2, true, 'right');
  }

  // 7. Totals Block (bottom right Amount column, right-aligned at x=562)
  drawText(formatAmountPlain(invoice.taxablePaise), 562, 224, 8.8, true, 'right');
  if (invoice.cgstPaise > 0) {
    drawText(formatAmountPlain(invoice.cgstPaise), 562, 206, 8.6, false, 'right');
  }
  if (invoice.sgstPaise > 0) {
    drawText(formatAmountPlain(invoice.sgstPaise), 562, 188, 8.6, false, 'right');
  }
  if (invoice.igstPaise > 0) {
    drawText(formatAmountPlain(invoice.igstPaise), 562, 170, 8.6, false, 'right');
  }
  const roundSign = invoice.roundOffPaise >= 0 ? '+' : '-';
  drawText(`${roundSign}${formatAmountPlain(Math.abs(invoice.roundOffPaise))}`, 562, 152, 8.3, false, 'right');
  if (invoice.transportPaise > 0) {
    drawText(formatAmountPlain(invoice.transportPaise), 562, 134, 8.5, false, 'right');
  }
  drawText(formatAmountPlain(invoice.totalPaise), 562, 116, 10, true, 'right');
  drawText('No', 562, 99, 8.2, false, 'right');

  // 8. Rupees in words (bottom left)
  const wordLines = wrapText(invoice.amountInWords, 48).slice(0, 2);
  if (wordLines[0]) drawText(wordLines[0], 116, 214, 8.2, true);
  if (wordLines[1]) drawText(wordLines[1], 38, 198, 8.2, true);

  // 9. Bank Details (ONLY populated if administrator has saved them — never invented!)
  if (invoice.sellerSnapshot.bankAccountNumber) {
    drawText(invoice.sellerSnapshot.bankAccountNumber, 122, 95, 8.5, true);
  }
  if (invoice.sellerSnapshot.bankIfscCode) {
    drawText(invoice.sellerSnapshot.bankIfscCode, 92, 74, 8.5, true);
  }

  return pdfDoc.save();
}

/**
 * Generates a branded official Lakshmi Printers Quotation PDF for custom printing enquiries.
 */
export async function generateQuotationPdf(
  quotation: QuotationRecord,
  settings: BusinessSettings
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const red = rgb(0.84, 0.14, 0.12);
  const navy = rgb(0.04, 0.29, 0.6);
  const dark = rgb(0.1, 0.12, 0.18);
  const muted = rgb(0.42, 0.46, 0.54);

  // Embed official LP logo if present
  const logoPath = resolveAssetFile('public/assets/aistudio/Lakshmi_Printers_Logo_99f7f1b0.jpeg');
  if (fs.existsSync(logoPath)) {
    const logoBytes = fs.readFileSync(logoPath);
    const logoImg = await pdfDoc.embedJpg(logoBytes);
    page.drawImage(logoImg, { x: 40, y: 745, width: 64, height: 64 });
  }

  // Header
  page.drawText(settings.businessName, { x: 118, y: 785, size: 20, font: fontBold, color: red });
  page.drawText(settings.businessType.toUpperCase(), { x: 118, y: 768, size: 9, font: fontBold, color: navy });
  page.drawText(`GSTIN: ${settings.gstin}  |  Phone: ${settings.phone}  |  ${settings.email}`, {
    x: 118,
    y: 753,
    size: 8.5,
    font: fontRegular,
    color: muted,
  });

  // CMYK Accent Bar
  page.drawRectangle({ x: 40, y: 734, width: 129, height: 3, color: rgb(0, 0.68, 0.94) });
  page.drawRectangle({ x: 169, y: 734, width: 129, height: 3, color: rgb(0.93, 0, 0.55) });
  page.drawRectangle({ x: 298, y: 734, width: 129, height: 3, color: rgb(0.98, 0.8, 0.08) });
  page.drawRectangle({ x: 427, y: 734, width: 128, height: 3, color: dark });

  // Title & Metadata
  page.drawText('PRINTING QUOTATION', { x: 40, y: 706, size: 15, font: fontBold, color: navy });
  page.drawText(`Quotation No: ${quotation.quotationNumber}`, { x: 375, y: 710, size: 9.5, font: fontBold, color: dark });
  page.drawText(`Enquiry Ref: ${quotation.enquiryRef}`, { x: 375, y: 696, size: 8.8, font: fontRegular, color: muted });
  page.drawText(`Valid Until: ${quotation.validUntil}`, { x: 375, y: 682, size: 8.8, font: fontRegular, color: muted });

  // Customer Details
  page.drawText('Prepared For:', { x: 40, y: 680, size: 9, font: fontBold, color: muted });
  page.drawText(quotation.customerName, { x: 40, y: 666, size: 11, font: fontBold, color: dark });
  if (quotation.companyName) {
    page.drawText(quotation.companyName, { x: 40, y: 652, size: 9.5, font: fontRegular, color: dark });
  }
  page.drawText(`${quotation.customerEmail}  |  ${quotation.customerMobile}`, {
    x: 40,
    y: 638,
    size: 8.8,
    font: fontRegular,
    color: muted,
  });

  // Table Header
  let y = 605;
  page.drawRectangle({ x: 40, y: y - 6, width: 515, height: 22, color: navy });
  const white = rgb(1, 1, 1);
  page.drawText('#', { x: 48, y, size: 9, font: fontBold, color: white });
  page.drawText('Description', { x: 72, y, size: 9, font: fontBold, color: white });
  page.drawText('HSN', { x: 325, y, size: 9, font: fontBold, color: white });
  page.drawText('Qty', { x: 385, y, size: 9, font: fontBold, color: white });
  page.drawText('Rate (INR)', { x: 430, y, size: 9, font: fontBold, color: white });
  page.drawText('Amount (INR)', { x: 492, y, size: 9, font: fontBold, color: white });

  y -= 26;
  for (let i = 0; i < quotation.items.length; i++) {
    const it = quotation.items[i];
    page.drawText(String(i + 1), { x: 48, y, size: 9, font: fontRegular, color: dark });
    page.drawText(it.name.slice(0, 44), { x: 72, y, size: 9, font: fontBold, color: dark });
    page.drawText(it.hsnSac || '-', { x: 325, y, size: 8.5, font: fontRegular, color: muted });
    page.drawText(String(it.quantity), { x: 385, y, size: 9, font: fontRegular, color: dark });
    page.drawText(formatAmountPlain(it.unitPricePaise), { x: 430, y, size: 9, font: fontRegular, color: dark });
    page.drawText(formatAmountPlain(it.taxablePaise), { x: 492, y, size: 9, font: fontBold, color: dark });
    y -= 20;
  }

  // Summary box
  y -= 15;
  page.drawLine({ start: { x: 330, y: y + 12 }, end: { x: 555, y: y + 12 }, thickness: 0.75, color: muted });
  const summaryRows: Array<[string, string, boolean?]> = [
    ['Taxable Subtotal', `INR ${formatAmountPlain(quotation.subtotalPaise)}`],
    ...(quotation.cgstPaise > 0
      ? [
          ['CGST', `INR ${formatAmountPlain(quotation.cgstPaise)}`] as [string, string],
          ['SGST', `INR ${formatAmountPlain(quotation.sgstPaise)}`] as [string, string],
        ]
      : [['IGST', `INR ${formatAmountPlain(quotation.igstPaise)}`] as [string, string]]),
    ...(quotation.transportPaise > 0
      ? [['Transportation', `INR ${formatAmountPlain(quotation.transportPaise)}`] as [string, string]]
      : []),
    ['Grand Total', `INR ${formatAmountPlain(quotation.totalPaise)}`, true],
  ];

  for (const [label, val, isTotal] of summaryRows) {
    page.drawText(label, { x: 335, y, size: isTotal ? 10.5 : 9, font: isTotal ? fontBold : fontRegular, color: isTotal ? navy : dark });
    page.drawText(val, { x: 475, y, size: isTotal ? 10.5 : 9, font: fontBold, color: isTotal ? red : dark });
    y -= isTotal ? 22 : 16;
  }

  if (quotation.notes) {
    page.drawText('Notes & Terms:', { x: 40, y: Math.max(120, y - 20), size: 9.5, font: fontBold, color: navy });
    const noteLines = wrapText(quotation.notes, 82).slice(0, 4);
    noteLines.forEach((line, idx) => {
      page.drawText(line, { x: 40, y: Math.max(105, y - 35) - idx * 14, size: 8.8, font: fontRegular, color: dark });
    });
  }

  // Footer
  page.drawText(settings.address, { x: 40, y: 50, size: 8, font: fontRegular, color: muted });
  page.drawText('For LAKSHMI PRINTERS  —  Authorised Signatory', { x: 365, y: 50, size: 8.5, font: fontBold, color: dark });

  return pdfDoc.save();
}

/**
 * Generates real downloadable PDF resource documents for the Free Downloads library
 * and digital template preview/starter packs.
 */
export async function generateResourcePdf(params: {
  title: string;
  subtitle: string;
  sections: Array<{ heading: string; body: string }>;
  settings: BusinessSettings;
}): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const red = rgb(0.84, 0.14, 0.12);
  const navy = rgb(0.04, 0.29, 0.6);
  const dark = rgb(0.1, 0.12, 0.18);
  const muted = rgb(0.4, 0.45, 0.53);

  page.drawText(params.settings.businessName, { x: 42, y: 790, size: 18, font: fontBold, color: red });
  page.drawText(params.settings.businessType, { x: 42, y: 773, size: 9.5, font: fontBold, color: navy });
  page.drawRectangle({ x: 42, y: 762, width: 511, height: 2.5, color: navy });

  page.drawText(params.title, { x: 42, y: 730, size: 15, font: fontBold, color: dark });
  page.drawText(params.subtitle.slice(0, 95), { x: 42, y: 712, size: 9.5, font: fontRegular, color: muted });

  let y = 678;
  for (const sec of params.sections) {
    if (y < 110) break;
    page.drawText(sec.heading, { x: 42, y, size: 11, font: fontBold, color: navy });
    y -= 16;
    const lines = wrapText(sec.body, 86);
    for (const line of lines) {
      if (y < 90) break;
      page.drawText(line, { x: 42, y, size: 9.5, font: fontRegular, color: dark });
      y -= 14;
    }
    y -= 12;
  }

  page.drawText(
    `${params.settings.businessName} | GSTIN: ${params.settings.gstin} | Phone: ${params.settings.phone} | ${params.settings.email}`,
    { x: 42, y: 45, size: 8, font: fontRegular, color: muted }
  );

  return pdfDoc.save();
}
