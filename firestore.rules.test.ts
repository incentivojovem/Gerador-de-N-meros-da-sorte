/**
 * Phase 0 Payload-First Security Test Specification (Dirty Dozen)
 * Verifies every invariant in security_spec.md against firestore.rules.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  collection: 'generatedGames' | 'realBets';
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  expected: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
  reason: string;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated create on generatedGames',
    collection: 'generatedGames',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'request.auth == null blocked by isSignedIn()',
  },
  {
    id: 2,
    name: 'Unverified email create on generatedGames',
    collection: 'generatedGames',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'request.auth.token.email_verified == true required',
  },
  {
    id: 3,
    name: 'Identity spoofing with mismatched userId',
    collection: 'generatedGames',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { userId: 'victim_uid' },
    reason: 'data.userId == request.auth.uid enforced in isValidGeneratedGame()',
  },
  {
    id: 4,
    name: 'Shadow ghost field injection',
    collection: 'generatedGames',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { isAdmin: true },
    reason: 'data.keys().hasOnly(...) rejects unallowed fields',
  },
  {
    id: 5,
    name: 'Client-forged createdAt timestamp',
    collection: 'generatedGames',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { createdAt: '2026-12-13T00:00:00Z' },
    reason: 'incoming().createdAt == request.time required',
  },
  {
    id: 6,
    name: 'Document ID poisoning (>128 chars or invalid chars)',
    collection: 'generatedGames',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'isValidId(gameId) enforces ^[a-zA-Z0-9_\\-]+$ and size <= 128',
  },
  {
    id: 7,
    name: 'Array bounds & type poisoning in dezenas',
    collection: 'generatedGames',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { dezenas: ['01', '02', '03', '04', '05'] },
    reason: 'dezenas.size() >= 5 && dezenas.size() <= 15 && dezenas[0] is int',
  },
  {
    id: 8,
    name: 'Cross-user query scraping via list',
    collection: 'generatedGames',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    reason: 'allow list requires resource.data.userId == request.auth.uid',
  },
  {
    id: 9,
    name: 'Immutable userId/createdAt mutation on update',
    collection: 'realBets',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { userId: 'other_uid' },
    reason: 'incoming().userId == existing().userId and affectedKeys().hasOnly(...) block mutation',
  },
  {
    id: 10,
    name: 'Invalid lottery enum value on realBets',
    collection: 'realBets',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { loteria: 'timemania' },
    reason: "loteria in ['lotofacil', 'quina', 'megasena'] enforced",
  },
  {
    id: 11,
    name: 'Oversized observacao string (>200 chars)',
    collection: 'realBets',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { observacao: 'x'.repeat(201) },
    reason: 'observacao is string && observacao.size() <= 200 enforced',
  },
  {
    id: 12,
    name: 'Cross-user delete on realBets',
    collection: 'realBets',
    operation: 'delete',
    expected: 'PERMISSION_DENIED',
    reason: 'existing().userId == request.auth.uid required for delete',
  },
];
