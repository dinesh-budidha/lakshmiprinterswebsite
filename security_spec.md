# Lakshmi Printers Firestore Security Specification

## 1. Data Invariants
1. **Global Default Deny**: Any unmatched path is denied read and write (`allow read, write: if false;`).
2. **Admin Isolation**: Only the verified authorized administrator (`request.auth.token.email_verified == true` matching bootstrapped admin email or registered in `/adminUsers/{uid}`) may read/write private business settings, paid product file storage keys, email/WhatsApp templates, analytics expenses, activity logs, or another customer's records.
3. **PII Isolation**: `/customerProfiles/{userId}`, `/orders/{orderId}`, `/payments/{paymentId}`, `/invoices/{invoiceId}`, and `/carts/{userId}` strictly enforce `isOwner(...) || isAdmin()`. No blanket `isSignedIn()` reads exist.
4. **No Self-Privilege Escalation**: Customers creating or updating `/customerProfiles/{userId}` can never write `role` or `isAdmin` fields; `/adminUsers` is strictly admin-only.
5. **Payment & Invoice Integrity**: Customers cannot mark their own orders as `paid`, cannot forge `/payments` or `/invoices`, and cannot modify immutable issued invoices.
6. **Review Moderation**: Public review submissions must enforce `status == 'Pending'` and `verifiedPurchase == false`. Only admin can approve reviews.
7. **Consent-First Abandoned Checkouts**: Abandoned checkout documents require explicit `consentGiven == true` and owner identity matching `request.auth.uid`.
8. **Strict Key & Size Enforcement**: Every create/update validates document IDs via `isValidId()` and bounds string lengths and field sets via `hasOnly()`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-Customer PII Read**: Customer A requests `GET /customerProfiles/customerB` -> `PERMISSION_DENIED`.
2. **Cross-Customer Order Scraping**: Customer A runs `LIST /orders` without matching `customerId == auth.uid` -> `PERMISSION_DENIED`.
3. **Admin Privilege Escalation**: Customer A attempts `CREATE /adminUsers/{uid}` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Profile**: Customer A attempts `UPDATE /customerProfiles/{uid}` injecting `{ role: "admin" }` -> `PERMISSION_DENIED`.
5. **Unverified Email Admin Spoof**: Attacker with matching email string but `email_verified: false` accesses `/businessSettings/private` -> `PERMISSION_DENIED`.
6. **Direct Paid File Theft**: Customer attempts `GET /productFiles/{fileId}` to grab raw private storage path -> `PERMISSION_DENIED`.
7. **Self-Paid Order Forgery**: Customer creates `/orders/{id}` with `status: "paid"` instead of `"pending"` -> `PERMISSION_DENIED`.
8. **Invoice Forgery / Mutation**: Customer attempts to create or modify `/invoices/{id}` -> `PERMISSION_DENIED`.
9. **Fake Verified Review Injection**: Visitor submits `/testimonials/{id}` with `status: "Approved"` and `verifiedPurchase: true` -> `PERMISSION_DENIED`.
10. **ID Poisoning Attack**: Attacker writes document with 500-char invalid ID containing slashes/spaces -> `PERMISSION_DENIED`.
11. **Quotation Price Tampering**: Customer updates `/quotations/{id}` trying to alter `totalPaise` alongside `status: "Accepted"` -> `PERMISSION_DENIED`.
12. **Unconsented Abandoned Checkout**: Attempting to write `/abandonedCheckouts/{id}` with `consentGiven: false` or another user's `customerId` -> `PERMISSION_DENIED`.
