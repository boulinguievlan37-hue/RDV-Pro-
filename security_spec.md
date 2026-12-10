# RDV Pro — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Company Ownership**: A `/companies/{companyId}` document must always have `ownerId == request.auth.uid` on creation, and `ownerId` is immutable on update.
2. **Master Gate on Subcollections**: `/companies/{companyId}/services/{serviceId}`, `/companies/{companyId}/staff/{staffId}`, and `/companies/{companyId}/settings/{settingId}` verify parent company existence and `ownerId == request.auth.uid` via `get()`.
3. **Appointment Integrity**: An `/appointments/{appointmentId}` document cannot exist without a valid `companyId` pointing to an existing `/companies/{companyId}` document whose `ownerId` matches `companyOwnerId`.
4. **Client Identity Binding**: `clientUid` must match `request.auth.uid` on creation and remain immutable. Initial status must be `'pending'`.
5. **Terminal State Locking**: Once an appointment reaches `'cancelled'` or `'completed'`, non-admin updates are strictly rejected.
6. **PII Isolation**: `/users/{userId}/private/{docId}` contains `email` and `phone` and is strictly readable and writable only by `request.auth.uid == userId`.
7. **Audit Log Immutability**: `/appointments/{appointmentId}/events/{eventId}` entries are append-only (`allow update, delete: if false`) and gated by parent appointment ownership (`clientUid` or `companyOwnerId`).
8. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time` on creation; `createdAt` is immutable and `updatedAt == request.time` on updates.

## 2. Adversarial Payloads ("Dirty Dozen")
1. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create an appointment -> `PERMISSION_DENIED`.
2. **Ghost Field Injection**: Client sends `{ ..., isAdmin: true }` on `/appointments` creation -> `PERMISSION_DENIED` (`hasOnly` check).
3. **Identity Spoofing**: Client sets `clientUid: "other-uid"` on `/appointments` creation -> `PERMISSION_DENIED`.
4. **Company Owner Spoofing**: Client sets `companyOwnerId` to their own UID when booking someone else's company -> `PERMISSION_DENIED` (`get()` verifies parent company `ownerId`).
5. **Orphan Appointment**: Client references nonexistent `companyId: "fake_999"` -> `PERMISSION_DENIED` (`exists()` check).
6. **Status Shortcutting on Create**: Client creates appointment directly with `status: "confirmed"` -> `PERMISSION_DENIED`.
7. **Client Self-Confirming Pending Request**: Client attempts to update their own `pending` appointment directly to `confirmed` -> `PERMISSION_DENIED`.
8. **Post-Cancellation Mutation**: Client or company attempts to mutate a `cancelled` appointment -> `PERMISSION_DENIED` (Terminal State Lock).
9. **Path ID Poisoning**: Attacker writes to `/companies/` + 500-char ID -> `PERMISSION_DENIED` (`isValidId()`).
10. **String Oversize DoS**: Attacker writes a 5000-char `reason` -> `PERMISSION_DENIED`.
11. **PII Cross-Read**: User A attempts `get(/users/userB/private/contact)` -> `PERMISSION_DENIED`.
12. **Blanket Appointment List**: User A attempts `list(/appointments)` without matching `clientUid` or `companyOwnerId` -> `PERMISSION_DENIED`.
