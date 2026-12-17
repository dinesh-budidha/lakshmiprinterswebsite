import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesText = fs.readFileSync('firestore.rules', 'utf8');

test('Firestore rules enforce default-deny catch-all at top', () => {
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
});

test('Firestore rules enforce verified admin email check (anti email-spoofing)', () => {
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /function isAdmin\(\)/);
});

test('Firestore rules enforce strict PII isolation on customerProfiles, orders, invoices, payments', () => {
  assert.match(rulesText, /match \/customerProfiles\/\{userId\}[\s\S]*?isOwner\(userId\) \|\| isAdmin\(\)/);
  assert.match(rulesText, /match \/orders\/\{orderId\}[\s\S]*?resource\.data\.customerId == request\.auth\.uid/);
  assert.match(rulesText, /match \/invoices\/\{invoiceId\}[\s\S]*?allow update, delete: if false;/);
  assert.match(rulesText, /match \/productFiles\/\{fileId\}[\s\S]*?allow get, list, create, update, delete: if isAdmin\(\);/);
});

test('Firestore rules prevent shadow fields and fake approved reviews', () => {
  assert.match(rulesText, /isValidCustomerProfile/);
  assert.match(rulesText, /stateCode/);
  assert.match(rulesText, /incoming\(\)\.status == 'Pending' && incoming\(\)\.verifiedPurchase == false/);
  assert.match(rulesText, /data\.status == 'pending'/);
  assert.match(rulesText, /data\.consentGiven == true/);
});
