# Betűliget Security Specification (Phase 0)

## Data Invariants
1. A `UserProfile` document at `/users/{userId}` can only be read, created, or updated by its authenticated, email-verified owner (`request.auth.uid == userId`), and its `uid` field must remain immutable.
2. No PII (`email`, `phone`, `address`) is stored in `/leaderboard/{entryId}` or `/users/{userId}`.
3. A `LeaderboardEntry` at `/leaderboard/{entryId}` can only be created by an authenticated, email-verified user whose `uid` matches `request.auth.uid`, with server-validated `createdAt == request.time` and bounded integer values.
4. `LeaderboardEntry` records are immutable after creation (`update` and `delete` are denied).
5. All string fields enforce `.size()` bounds and all document IDs enforce `isValidId()`.

## Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated write to `/users/user123`
2. Unverified email user writing to `/users/user123`
3. User A creating `/users/userB` (path/identity spoofing)
4. User A creating `/users/userA` with `uid: "userB"` (UID field spoofing)
5. User A updating `/users/userA` with extra shadow field `isAdmin: true`
6. User A updating `/users/userA` and mutating immutable `uid`
7. User A writing `/users/userA` with client-forged `updatedAt` != `request.time`
8. User A writing `/users/userA` with invalid `lastPlayedDay: "not-a-date"`
9. User A creating `/leaderboard/e1` with `uid: "userB"`
10. User A creating `/leaderboard/e1` with negative or absurd `score: 99999999`
11. User A updating or deleting an existing `/leaderboard/e1` entry
12. User A writing a 2KB oversized string into `displayName` or `entryId`
