import test from 'node:test';
import assert from 'node:assert/strict';
import { computeBusinessAnalytics } from './analytics';
import type { OrderRecord, PaymentRecord, ExpenseRecord } from '../types/domain';

test('computeBusinessAnalytics strictly separates gross revenue, net revenue, taxes, and net profit', () => {
  const orders: OrderRecord[] = [
    {
      id: 'ord-1',
      orderNumber: 'LP-ORD-0001',
      customerId: 'u1',
      billing: {
        fullName: 'Ravi Kumar',
        email: 'ravi@example.com',
        mobile: '9876543210',
        address: 'Medchal',
        city: 'Medchal',
        state: 'Telangana',
        stateCode: '36',
        pinCode: '501401',
        country: 'India',
      },
      orderType: 'digital',
      status: 'paid',
      items: [
        {
          productId: 'dp-1',
          name: 'Business Card Pack',
          hsnSac: '9983',
          quantity: 1,
          unitPricePaise: 100000,
          gstRatePercent: 18,
          taxablePaise: 100000,
          taxPaise: 18000,
          lineTotalPaise: 118000,
        },
      ],
      subtotalPaise: 100000,
      discountPaise: 0,
      cgstPaise: 9000,
      sgstPaise: 9000,
      igstPaise: 0,
      taxPaise: 18000,
      transportPaise: 0,
      roundOffPaise: 0,
      totalPaise: 118000,
      createdAt: '2026-12-10T10:00:00Z',
      updatedAt: '2026-12-10T10:00:00Z',
    },
  ];
  const payments: PaymentRecord[] = [
    {
      id: 'pay-1',
      orderId: 'ord-1',
      orderNumber: 'LP-ORD-0001',
      customerId: 'u1',
      customerName: 'Ravi Kumar',
      razorpayOrderId: 'order_1',
      razorpayPaymentId: 'pay_1',
      amountPaise: 118000,
      method: 'UPI',
      mode: 'test',
      status: 'captured',
      createdAt: '2026-12-10T10:00:00Z',
    },
  ];
  const expenses: ExpenseRecord[] = [
    {
      id: 'exp-1',
      title: 'Ink & Toner',
      category: 'Supplies',
      amountPaise: 25000,
      date: '2026-12-10T12:00:00Z',
    },
  ];

  const summary = computeBusinessAnalytics({
    orders,
    payments,
    enquiries: [],
    quotations: [],
    abandonedCheckouts: [],
    expenses,
    range: 'all',
  });

  assert.equal(summary.grossRevenuePaise, 118000);
  assert.equal(summary.taxesCollectedPaise, 18000);
  assert.equal(summary.netRevenuePaise, 100000);
  assert.equal(summary.expensesPaise, 25000);
  assert.equal(summary.netProfitPaise, 75000);
  assert.notEqual(summary.grossRevenuePaise, summary.netProfitPaise);
});
