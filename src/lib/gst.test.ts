import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateInvoiceTotals,
  numberToIndianWords,
  formatSequentialInvoiceNumber,
} from './gst';

test('Intra-state Telangana GST splits equally into CGST and SGST in integer paise', () => {
  const result = calculateInvoiceTotals({
    sellerStateCode: '36',
    buyerStateCode: '36',
    items: [
      {
        productId: 'dp-1',
        name: 'Corporate Visiting Card Pack',
        hsnSac: '9983',
        quantity: 2,
        unitPricePaise: 49900, // ₹499.00 x 2 = ₹998.00
        gstRatePercent: 18,
      },
    ],
  });

  assert.equal(result.isIntraState, true);
  assert.equal(result.taxablePaise, 99800);
  // 18% of 99800 = 17964 paise -> 8982 CGST + 8982 SGST
  assert.equal(result.cgstPaise, 8982);
  assert.equal(result.sgstPaise, 8982);
  assert.equal(result.igstPaise, 0);
  // 99800 + 17964 = 117764 -> rounds to 117800 (roundOff +36 paise)
  assert.equal(result.roundOffPaise, 36);
  assert.equal(result.totalPaise, 117800);
});

test('Inter-state order applies IGST with zero CGST and SGST', () => {
  const result = calculateInvoiceTotals({
    sellerStateCode: '36',
    buyerStateCode: '29', // Karnataka
    items: [
      {
        productId: 'dp-2',
        name: 'Wedding Invitation CDR Bundle',
        hsnSac: '9983',
        quantity: 1,
        unitPricePaise: 100000, // ₹1,000.00
        gstRatePercent: 18,
      },
    ],
    transportPaise: 5000,
  });

  assert.equal(result.isIntraState, false);
  assert.equal(result.cgstPaise, 0);
  assert.equal(result.sgstPaise, 0);
  assert.equal(result.igstPaise, 18000);
  assert.equal(result.totalPaise, 123000);
});

test('Indian Rupees in words handles Lakhs, Thousands, and Hundreds accurately', () => {
  assert.equal(numberToIndianWords(117800), 'One Thousand One Hundred Seventy Eight Rupees Only');
  assert.equal(numberToIndianWords(12545000), 'One Lakh Twenty Five Thousand Four Hundred Fifty Rupees Only');
  assert.equal(numberToIndianWords(0), 'Zero Rupees Only');
});

test('Sequential invoice number uses Indian financial year format', () => {
  const inv = formatSequentialInvoiceNumber('LP', 42, new Date('2026-12-15T10:00:00Z'));
  assert.equal(inv, 'LP/26-27/0042');
  const invMarch = formatSequentialInvoiceNumber('LP', 7, new Date('2026-03-10T10:00:00Z'));
  assert.equal(invMarch, 'LP/25-26/0007');
});
