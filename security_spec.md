# Ryt_Nao® Security Specification (Phase 0 — Payload-First Security TDD)

## 1. Data Invariants
1. **Default Deny Safety Net**: Any unspecified Firestore path (`/test/connection`, unknown subcollections, legacy paths) MUST evaluate to `false` for all reads and writes.
2. **Email-Verified Admin Authority**: Administrative privileges apply ONLY when `request.auth != null && request.auth.token.email_verified == true` AND either the email matches a bootstrapped owner (`naoremmihen@gmail.com` or `noahanao0010@gmail.com`) or a matching `/admins/{uid}` document exists. Unverified emails (`email_verified == false`) MUST NEVER obtain admin access.
3. **Public Draft Protection**: Unauthenticated or non-admin visitors querying `/projects`, `/articles`, `/books`, or `/experiments` MUST only access documents where `status == 'published'`. Attempting `list` without constraining to `status == 'published'` or attempting `get` on a `draft` document MUST fail with `PERMISSION_DENIED`.
4. **Strict PII Isolation (`/enquiries`)**: Visitor enquiries contain PII (`name`, `email`, `phone`, `message`). Public visitors may ONLY perform `create` with `status == 'new'`, `consent == true`, server timestamp `createdAt == request.time`, and bounded field lengths. `get`, `list`, `update`, and `delete` on `/enquiries` MUST fail with `PERMISSION_DENIED` for everyone except verified admins.
5. **Immutable Audit Trail & Ownership**: On `/admins`, non-admins cannot read the roster, cannot list members, and cannot add themselves. On `/activityLogs`, `actorUid == request.auth.uid` and `timestamp == request.time` are mandatory on create, and updates are disabled.
6. **Zero Ghost Fields & Size Poisoning Protection**: Every document create enforces `hasAll` + `hasOnly` key allowlists; every update enforces `isValid[Entity](incoming())` + `affectedKeys().hasOnly(...)`; every string and array enforces explicit `.size()` caps.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Project Write**: Anonymous client attempts `setDoc('/projects/hack-1', { ...validProject })` -> **DENIED**.
2. **Email Spoofing (`email_verified: false`)**: Signed-in user with `email: 'noahanao0010@gmail.com'` but `email_verified: false` reads `/enquiries` -> **DENIED**.
3. **Draft Project Enumeration**: Public visitor runs `getDocs('/projects')` without `where('status', '==', 'published')` -> **DENIED**.
4. **Draft Single-Doc Read**: Public visitor runs `getDoc('/projects/proj-draft-audio-synth')` where `status == 'draft'` -> **DENIED**.
5. **Enquiry PII Exfiltration (`list`/`get`)**: Non-admin authenticated user attempts `getDocs('/enquiries')` or `getDoc('/enquiries/enq-1')` -> **DENIED**.
6. **Enquiry Status Shortcutting**: Public visitor submits `/enquiries/enq-bad` with `status: 'reviewed'` instead of `'new'` -> **DENIED**.
7. **Shadow / Ghost Field Injection**: Public visitor submits `/enquiries/enq-shadow` with all valid fields PLUS `isAdminApproved: true` -> **DENIED**.
8. **Client Timestamp Forgery**: Public visitor submits `/enquiries/enq-time` with client-picked ISO string instead of server `request.time` -> **DENIED**.
9. **Consent Bypass**: Public visitor submits `/enquiries/enq-noconsent` with `consent: false` -> **DENIED**.
10. **1MB String / ID Poisoning**: Visitor creates `/enquiries/aaaa...200chars...` or sends a 50KB `message` string -> **DENIED**.
11. **Privilege Escalation on `/admins`**: Non-admin signed-in user tries `setDoc('/admins/' + uid, { role: 'Studio Director', ... })` -> **DENIED**.
12. **SiteSettings Defacement by Non-Admin**: Signed-in non-admin user tries `updateDoc('/siteSettings/main', { heroHeadline: 'Hacked' })` -> **DENIED**.
