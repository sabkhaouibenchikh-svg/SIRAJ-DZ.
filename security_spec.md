# SIRAJ DZ Security Specification

## 1. Data Invariants

1. Every document under `/users/{userId}/...` belongs strictly to `userId` (`request.auth.uid`), with `request.auth.token.email_verified == true` for writes.
2. No PII (`email`, `phone`, `address`) is stored in Firestore. Google profile details are read solely from Firebase Auth client state.
3. Document IDs are strictly validated:
   - `userId`: `^[a-zA-Z0-9_\-]+$`, max 128 chars.
   - `monthKey`: `^[0-9]{4}-(0[1-9]|1[0-2])$`, must match `data.monthKey`.
   - `dateKey`: `^[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$`, must match `data.dateKey`.
   - `settingId`: must equal `'preferences'`.
4. Every `workDays` write requires its parent month document (`/users/{userId}/months/{monthKey}`) to exist after the operation (`existsAfter(...)`), preventing orphaned work days while permitting atomic batch writes.
5. Immutable ownership & creation timestamps: `ownerId` and `createdAtMillis` cannot be modified after creation.
6. Server timestamp integrity: `updatedAt` must equal `request.time` on every `create` and `update`.
7. Bounded payloads: `dailyWageDzd` in `[0, 1000000]`, `year` in `[2000, 2100]`, `monthZeroBased` in `[0, 11]`, `dayOfMonth` in `[1, 31]`, `note.size() <= 200`, `status` in `['WORKED', 'OFF']`, `languageCode` in `['ar', 'en']`.
8. Zero shadow fields: `keys().hasAll(...) && keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)

1. **Cross-user read**: Authenticated user `alice` tries to `get` `/users/bob/workDays/2026-12-10`.
2. **Cross-user list**: Authenticated user `alice` tries to `list` `/users/bob/months`.
3. **Identity spoofing on create**: Authenticated user `alice` creates `/users/alice/months/2026-12` with `{ ownerId: "bob", ... }`.
4. **Unverified email write**: Authenticated user with `email_verified: false` tries to create `/users/alice/workDays/2026-12-10`.
5. **Shadow / ghost field injection**: Authenticated user `alice` creates `/users/alice/months/2026-12` with extra field `{ isAdmin: true }`.
6. **ID mismatch / poisoning**: Authenticated user `alice` creates `/users/alice/months/2026-12` with `data.monthKey: "2026-11"` or doc ID `"a".repeat(200)`.
7. **Orphaned work day**: Authenticated user `alice` creates `/users/alice/workDays/2099-01-05` with `monthKey: "2099-01"` when `/users/alice/months/2099-01` does not exist.
8. **Invalid enum status**: Authenticated user `alice` creates `/users/alice/workDays/2026-12-10` with `status: "HOLIDAY"`.
9. **Oversized note (Denial of Wallet)**: Authenticated user `alice` creates `/users/alice/workDays/2026-12-10` with `note` of length 201+.
10. **Negative or astronomical wage**: Authenticated user `alice` updates `/users/alice/months/2026-12` with `dailyWageDzd: -500` or `dailyWageDzd: 99999999`.
11. **Forged server timestamp**: Authenticated user `alice` creates `/users/alice/settings/preferences` with `updatedAt` set to a client past timestamp instead of `request.time`.
12. **Immutable field mutation**: Authenticated user `alice` updates `/users/alice/months/2026-12` attempting to modify `ownerId` or `createdAtMillis`.
