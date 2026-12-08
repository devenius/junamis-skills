# Auth and refresh

## When to load this reference

Load when designing authenticated requests, coordinating refresh across concurrent 401s, replaying failed requests, handling logout/account switch, or reviewing why several requests each rotated the token.

## Request pipeline

```text
request
  → resolve base URL and request id
  → attach current access token from memory
  → send with timeout/abort
  → 2xx: normalize body, return
  → 401: await single-flight refresh
        → success: replay once with new token
        → failure: clear auth/cache, route to sign-in
  → 403/4xx: do not retry; surface typed error
  → 5xx/network: classify and retry if allowed
```

Keep the token in memory after one secure-storage read. Reading Keychain/Keystore on every render or request adds latency and can trigger biometric prompts when `requireAuthentication` is enabled.

## Single-flight refresh state machine

| State | Trigger | Action | Next state |
|---|---|---|---|
| Idle | No refresh in progress | Accept requests with current token | Idle |
| Refreshing | First 401 | Create one shared refresh promise; queue waiters | Refreshing |
| Replaying | Refresh resolves | Resolve waiters; each original request retries once | Idle |
| Failed | Refresh rejects as invalid | Reject waiters; clear tokens/cache; navigate to sign-in | Signed out |
| Transient | Refresh fails from network/timeout | Keep session, surface retry; do not hard logout | Idle or Refreshing |

Rules:

- A 401 must trigger **one** refresh, not one per request.
- Replay each failed request **once**. If it 401s again, treat the session as invalid.
- Do not queue an unbounded number of waiters; cap or fail fast if refresh is already known bad.
- Refresh and logout must not race. Use one auth state machine and one source of truth.
- On logout, invalidate in-flight requests and clear user-scoped caches before the next account signs in.
- Never log the refresh token, access token or full authorization header.

## Account switch

1. Cancel in-flight requests and background refetches.
2. Clear or namespace query caches by user/tenant.
3. Clear persisted cache segments that contain personal data.
4. Remove the old push token from the backend if it is device/user-scoped.
5. Read the new session, then hydrate the new user's cache.
6. Confirm the old account's data is not readable from the new session.

## Server contract requirements

The client cannot invent security properties. Confirm the server supports:

- a refresh endpoint with rotation/revocation semantics;
- a distinguishable "refresh invalid" response from a transient failure;
- idempotency for writes that may be replayed;
- authorization checks on every request, independent of client UI.

If the contract lacks these, record the limitation; do not compensate with client-side trust.

## Test scenarios

- Ten parallel requests all 401: one refresh, ten replays, no duplicate writes.
- Refresh succeeds but replay 401s again: logout once, no loop.
- Refresh fails from timeout: session retained, user can retry.
- App killed during refresh: cold start either has a valid session or a clean sign-in.
- Account switch: no old-tenant data in cache or UI.
- Token rollover/push token change: backend receives the new value without duplicates.

## Sources

- React Native, *Security* (RN 0.88; deep links, PKCE, storage; updated 2026-10-27), https://reactnative.dev/docs/security — accessed 2026-12-08.
- Expo, *SecureStore* (SDK 58; biometric read behaviour), https://docs.expo.dev/versions/latest/sdk/securestore/ — accessed 2026-12-08.
- TanStack, *Query overview* (server-state caching and deduplication), https://tanstack.com/query/latest/docs/framework/react/overview — accessed 2026-12-08.
