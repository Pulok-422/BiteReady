# BiteReady Firestore Security Specification (Phase 0)

## Data Invariants
1. **Public Read Isolation**: Unauthenticated public visitors may read ONLY `/publicFacilities/{facilityId}` documents where `resource.data.publicationState == 'PUBLISHED'`. They can never read `/draftFacilities`, `/staffRoles`, `/auditLogs`, or `/moderationReports`.
2. **Role-Gated Publishing**: Only verified `publisher` or `admin` staff members (`staffRoles/{uid}`) may create or update `/publicFacilities/{facilityId}`. `editor` accounts can create/update `/draftFacilities` (`DRAFT` or `IN_REVIEW`), never publish.
3. **Immutable Audit Trail**: `/auditLogs/{logId}` is append-only (`allow update, delete: if false`), requires `actorUid == request.auth.uid`, and mandates `timestamp == request.time`.
4. **Verified Identity & Anti-Spoofing**: All staff write operations require `request.auth.token.email_verified == true`.
5. **Privacy Protection on Feedback**: `/moderationReports` accepts structured public submissions strictly matching allowlisted `reason` enums with `status == 'OPEN'`, no patient identity or exact coordinates, and staff-only reads/resolution updates.

## Dirty Dozen Adversarial Payloads (Must All Be Rejected)
1. Unauthenticated write to `/publicFacilities/fac-dhaka-idh` -> `PERMISSION_DENIED`.
2. Unauthenticated read/list on `/draftFacilities` -> `PERMISSION_DENIED`.
3. `editor` role attempting to write or publish to `/publicFacilities/fac-dhaka-idh` -> `PERMISSION_DENIED`.
4. Authenticated non-staff user attempting to self-assign `role: "admin"` in `/staffRoles/{theirUid}` -> `PERMISSION_DENIED`.
5. Spoofed unverified email (`email_verified: false`) matching admin email attempting write -> `PERMISSION_DENIED`.
6. Ghost/shadow field (`isAdminOverride: true`) injected into `/draftFacilities` or `/publicFacilities` -> `PERMISSION_DENIED` (`hasOnly` check).
7. Publishing a document into `/publicFacilities` with `publicationState: "DRAFT"` -> `PERMISSION_DENIED`.
8. Document ID poisoning (1.5 KB random string ID on `/draftFacilities/{id}`) -> `PERMISSION_DENIED` (`isValidId`).
9. Attempting to update or delete an existing `/auditLogs/{logId}` entry -> `PERMISSION_DENIED`.
10. Forged `actorUid` or client-backdated `timestamp` in `/auditLogs/{logId}` -> `PERMISSION_DENIED`.
11. Unauthenticated `list` scraping of `/staffRoles` -> `PERMISSION_DENIED`.
12. Creating `/moderationReports/{id}` with pre-set `status: "CLOSED"` or arbitrary extra coordinate fields -> `PERMISSION_DENIED`.
