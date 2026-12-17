import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRfc2822Message,
  decodeBase64UrlUtf8,
  encodeBase64UrlUtf8,
  encodeRfc2047Subject,
  extractEmailAddressFromHeader,
  extractPlainTextBody,
  parseGmailMessageDetail,
  parseGmailMessageSummary,
  stripHtmlToText,
} from './gmailClient';

test('base64url UTF-8 round-trip preserves INR symbols and Unicode text', () => {
  const sample = 'Quotation #LP-QT-2026: ₹4,250.00 (CGST + SGST) — Lakshmi Printers, Medchal';
  const encoded = encodeBase64UrlUtf8(sample);
  assert.equal(encoded.includes('+'), false);
  assert.equal(encoded.includes('/'), false);
  assert.equal(encoded.includes('='), false);
  assert.equal(decodeBase64UrlUtf8(encoded), sample);
});

test('encodeRfc2047Subject leaves plain ASCII intact and encodes non-ASCII UTF-8', () => {
  assert.equal(encodeRfc2047Subject('Order LP-ORD-102 Ready'), 'Order LP-ORD-102 Ready');
  const encoded = encodeRfc2047Subject('Quotation ₹1,800 — Visiting Cards');
  assert.ok(encoded.startsWith('=?UTF-8?B?'));
  assert.ok(encoded.endsWith('?='));
});

test('buildRfc2822Message constructs valid MIME headers, reply headers, and prevents CRLF header injection', () => {
  const raw = buildRfc2822Message({
    to: 'client@example.com\r\nBcc: attacker@evil.test',
    cc: 'lakshmiprinters7977@gmail.com',
    subject: 'Re: Quote LPQ-1001',
    body: 'Hello,\nYour print proof is ready.\nTotal: ₹2,400',
    inReplyTo: '<msg-123@mail.gmail.com>',
    references: '<msg-123@mail.gmail.com>',
  });

  const [headerBlock, ...bodyParts] = raw.split('\r\n\r\n');
  const body = bodyParts.join('\r\n\r\n');

  assert.ok(headerBlock.includes('To: client@example.com Bcc: attacker@evil.test'));
  assert.equal(
    headerBlock.split('\r\n').some((line) => line.startsWith('Bcc:')),
    false
  );
  assert.ok(headerBlock.includes('Cc: lakshmiprinters7977@gmail.com'));
  assert.ok(headerBlock.includes('In-Reply-To: <msg-123@mail.gmail.com>'));
  assert.ok(headerBlock.includes('References: <msg-123@mail.gmail.com>'));
  assert.ok(headerBlock.includes('Content-Type: text/plain; charset="UTF-8"'));
  assert.equal(body, 'Hello,\r\nYour print proof is ready.\r\nTotal: ₹2,400');
});

test('extractPlainTextBody prefers text/plain in nested multipart messages and sanitizes HTML fallback', () => {
  const multipart = {
    mimeType: 'multipart/mixed',
    parts: [
      {
        mimeType: 'multipart/alternative',
        parts: [
          {
            mimeType: 'text/plain',
            body: { data: encodeBase64UrlUtf8('Approved artwork for 500 Bill Books.') },
          },
          {
            mimeType: 'text/html',
            body: { data: encodeBase64UrlUtf8('<p><b>Approved</b> artwork</p>') },
          },
        ],
      },
      {
        mimeType: 'application/pdf',
        filename: 'Tax_Invoice_101.pdf',
        body: { attachmentId: 'att-1', size: 2048 },
      },
    ],
  };

  assert.equal(extractPlainTextBody(multipart), 'Approved artwork for 500 Bill Books.');

  const htmlOnly = {
    mimeType: 'text/html',
    body: {
      data: encodeBase64UrlUtf8(
        '<div>Hello Team,<script>alert("xss")</script><p>Please dispatch order &amp; share tracking.</p></div>'
      ),
    },
  };
  const extractedHtml = extractPlainTextBody(htmlOnly);
  assert.equal(extractedHtml.includes('<script>'), false);
  assert.equal(extractedHtml.includes('alert'), false);
  assert.ok(extractedHtml.includes('Hello Team,'));
  assert.ok(extractedHtml.includes('Please dispatch order & share tracking.'));
});

test('parseGmailMessageSummary and parseGmailMessageDetail extract metadata and attachments cleanly', () => {
  const rawMessage = {
    id: 'msg_901',
    threadId: 'thr_301',
    labelIds: ['INBOX', 'UNREAD', 'STARRED'],
    snippet: 'Need 2000 A4 brochures...',
    internalDate: '1760000000000',
    payload: {
      mimeType: 'multipart/mixed',
      headers: [
        { name: 'Subject', value: 'Brochure Quote Request' },
        { name: 'From', value: 'Ramesh Rao <ramesh@acmecorp.in>' },
        { name: 'To', value: 'lakshmiprinters7977@gmail.com' },
        { name: 'Date', value: 'Thu, 17 Dec 2026 10:15:00 +0530' },
        { name: 'Message-ID', value: '<abc-901@acmecorp.in>' },
      ],
      parts: [
        {
          mimeType: 'text/plain',
          body: { data: encodeBase64UrlUtf8('Please quote 2000 glossy A4 brochures.') },
        },
        {
          mimeType: 'image/png',
          filename: 'brochure-mockup.png',
          body: { attachmentId: 'att-99', size: 102400 },
        },
      ],
    },
  };

  const summary = parseGmailMessageSummary(rawMessage);
  assert.equal(summary.isUnread, true);
  assert.equal(summary.isStarred, true);
  assert.equal(summary.subject, 'Brochure Quote Request');
  assert.equal(extractEmailAddressFromHeader(summary.from), 'ramesh@acmecorp.in');

  const detail = parseGmailMessageDetail(rawMessage);
  assert.equal(detail.bodyText, 'Please quote 2000 glossy A4 brochures.');
  assert.deepEqual(detail.attachmentNames, ['brochure-mockup.png']);
});

test('stripHtmlToText removes scripts, styles, and tags cleanly', () => {
  const cleaned = stripHtmlToText(
    '<style>body{color:red}</style><p>Line 1</p><p>Line &quot;2&quot;</p>'
  );
  assert.equal(cleaned, 'Line 1\nLine "2"');
});
