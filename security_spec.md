# Security Specification & Payload-First TDD (`security_spec.md`)

## 1. Data Invariants
1. **Default-Deny Catch-All**: Any path outside `/generatedGames/{gameId}` and `/realBets/{betId}` is strictly denied (`allow read, write: if false`).
2. **Identity & Verified Auth**: Only authenticated users with `request.auth.token.email_verified == true` may create, update, or delete records.
3. **Ownership Isolation**: Every document in `generatedGames` and `realBets` MUST contain `userId == request.auth.uid` on creation, `userId` is immutable on update, and `get`, `list`, `delete` are strictly scoped to `existing().userId == request.auth.uid`.
4. **Strict Keys & No Shadow Fields**: Both `hasAll` and `hasOnly` enforce exact field allowlists on creation, and `affectedKeys().hasOnly(...)` restricts update actions.
5. **Temporal Integrity**: `createdAt` MUST equal `request.time` on creation and MUST remain unchanged (`incoming().createdAt == existing().createdAt`) on update.
6. **Path ID Hardening & Array Bounds**: All document IDs (`gameId`, `betId`) must match `^[a-zA-Z0-9_\-]+$` with length `<= 128`; arrays (`dezenas`, `jogadas`, `sorteadas`) have strict `.size()` bounds and first-element integer checks.

## 2. The "Dirty Dozen" Adversarial Payloads
All 12 payloads below MUST fail with `PERMISSION_DENIED`:
1. **Unauthenticated Write (`generatedGames`)**: `auth = null` attempting `create`.
2. **Unverified Email (`generatedGames`)**: `auth = { uid: 'u1', token: { email_verified: false } }` attempting `create`.
3. **Identity Spoofing (`generatedGames`)**: `auth.uid = 'u1'` submitting `userId: 'u2'`.
4. **Shadow Ghost Field (`generatedGames`)**: Valid payload with extra field `isAdmin: true` or `bonus: 99`.
5. **Client-Forged Timestamp (`generatedGames`)**: `createdAt` set to a client string/date instead of `request.time`.
6. **Invalid Document ID Poisoning (`generatedGames`)**: `gameId` with spaces/slashes or `> 128` chars.
7. **Unbounded Array / Type Poisoning (`generatedGames`)**: `dezenas` with 50 elements or non-integer first element (`['01']`).
8. **Cross-User Read/List Scraping (`generatedGames`)**: `u2` executing `get` on `u1`'s document or `list` without `where('userId', '==', 'u2')`.
9. **Immutable Owner Mutation (`realBets` update)**: `u1` attempting to update `userId` or `createdAt` on an existing `realBets` doc.
10. **Invalid Modality Enum (`realBets`)**: `loteria: 'timemania'` outside `['lotofacil', 'quina', 'megasena']`.
11. **Oversized String Exhaustion (`realBets`)**: `observacao` with `> 200` chars.
12. **Cross-User Delete (`realBets`)**: `u2` attempting to delete `u1`'s `realBets` document.

## 3. Test Suite
See `/firestore.rules.test.ts` for executable rule-expectation definitions covering all 12 Dirty Dozen payloads.
