---
id: expo-networking
status: planned
kind: capability
category: mobile-desktop
family: expo
title: "Build Expo applications and release workflows: authenticated APIs, offline, query caches and retries"
updated: 2026-12-07
---

# `expo-networking` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns how an Expo app talks to APIs and keeps working when the network does not: environment/API configuration, authenticated requests, token attachment and refresh integration, request cancellation, retry/backoff, offline detection, query caching, cache persistence, optimistic mutations and cache invalidation. It sits between Expo's runtime/config (`expo-architecture`, `expo-native`) and the general data model (`mobile-data`).

It does not own token issuance or server authorization (`authentication`), the visual offline states (`expo-frontend`/`mobile-ux`) or full local-first conflict design (`mobile-data`).

## Activation boundary

- Positive: "Every Expo screen fetches on focus and the app burns battery."
- Positive: "After a 401 several requests refresh at once and log the user out."
- Positive: "The app shows a network error on a captive portal instead of cached data."
- Positive: "Offline mutations disappear when the app is killed."
- Positive: "How do we configure staging/production API hosts in Expo?"
- Negative: "Store the refresh token securely." That is `mobile-security`.
- Negative: "Design the server's idempotency contract." That is backend/API design; this capability consumes it.
- Negative: "The skeleton does not match the final layout." That is `expo-frontend`.

## Topics to author

- API configuration: `app.config.*` `extra` versus `EXPO_PUBLIC_*`, per-environment values, build profiles and the rule that public config is embedded in the client. Never place API secrets in the app.
- HTTP client: fetch versus a client library, interceptors, base URL resolution, timeouts, abort controllers, request IDs and consistent error normalization.
- Authenticated requests: attaching access tokens from secure storage, avoiding token reads on every render, single-flight refresh, replaying the failed request once, and logging out on unrecoverable auth failure. Token storage itself belongs to `mobile-security`.
- Query cache: TanStack Query or the project's existing cache; query keys scoped by user/tenant, stale times per data type, focus/AppState refetch, background refetch, pagination and cache hydration on cold start.
- Persistence: which caches survive restart, storage limits, encryption for sensitive data, migration across app versions and clearing on logout/account switch.
- Offline detection: reachability versus actual success, captive portals, DNS failure, timeouts, airplane mode, reconnect and app foreground. Do not treat "online" as "server reachable".
- Mutations: optimistic updates with rollback, durable mutation queues for offline writes, idempotency keys, ordering, retry classification and user-visible pending/failed states.
- Retry policy: retry only transient errors, exponential backoff with jitter, caps/deadlines, respect `Retry-After`, no retry on 4xx validation/permission errors, and a global budget to avoid reconnect storms.
- Expo specifics: `expo/fetch` or platform networking behavior, `expo-network` for connectivity, `AppState`, deep-link auth callbacks, development-build versus Expo Go differences and EAS environment variables.
- Security: TLS only, no secrets in JS, redact URLs/headers in logs, avoid caching PII longer than needed, validate deep-link callback parameters and never trust client-side authorization.
- Observability: request duration, error rates, cache hit/miss, retry counts and queue depth without logging tokens or personal data.

## Likely workflow

1. **Map the data flows.** List API hosts, endpoints, auth requirements, cacheability, offline needs and mutation criticality. Identify the existing query/HTTP/storage libraries before adding anything.
2. **Define environment and auth config.** Resolve API host per build profile, verify no secret is in public config, and define how the access token is obtained and refreshed.
3. **Set cache policy per data type.** Freshness, persistence, scope and invalidation. Do not apply one global stale time to catalog, profile and financial data.
4. **Define retry and offline semantics.** Classify errors, set backoff/jitter/caps, detect reachability and decide what the UI may promise while offline.
5. **Implement the auth path.** Single-flight refresh, queue/replay of failed requests, hard logout on invalid refresh, and cache clearing on account change.
6. **Test failure transitions.** Offline launch, reconnect, captive portal, timeout, 401 during refresh, app kill mid-mutation, duplicate delivery and expired session with queued writes.
7. **Verify on a development build.** Expo Go may hide native networking/config differences. Capture request/response evidence without production data.
8. **Report.** State cache/retry policy, offline guarantees, auth-refresh behavior, evidence from fault injection, and any server contract still missing.

## Failure modes and safety

- **Secret in public config.** `EXPO_PUBLIC_*`/`extra` values are readable from the bundle. Move secrets server-side and rotate if exposed.
- **Refresh stampede.** Concurrent 401s each trigger refresh; rotation invalidates the others. Use a single-flight promise and replay once.
- **Retry storm.** All queries retry on reconnect or retry 4xx forever. Classify errors, add jitter/caps and a global budget.
- **Offline false positive.** `isConnected` is true on a captive portal with no internet. Verify with a request/health check and degrade gracefully.
- **Cache leak across accounts.** Shared query keys or persisted cache survive logout. Scope by user/tenant and clear on logout.
- **Stale UI after mutation.** Optimistic update succeeds visually but the server rejects it and the cache is never rolled back. Implement rollback and invalidation.
- **Lost mutation.** Queue only in memory, or "success" before durable persistence. Persist first, show pending, replay idempotently.
- **Unbounded cache.** Images/responses fill storage; the app slows or crashes. Set budgets/eviction and a reset path.
- **Unbounded request.** No timeout/abort; a hung request keeps a spinner forever. Add deadlines and cancellation on unmount/navigation.
- **Log leakage.** Full URLs/headers/body contain tokens or PII. Redact centrally.
- **Client-side authorization.** Hiding a button is treated as access control. The server must enforce authorization; escalate to `authentication-authorization`.
- **OTA/config drift.** A JS update points at a new API host that the old binary/config cannot use. Verify environment compatibility.
- Production signing, store submission and production OTA promotion are user actions; network/config changes must go through the owner's release process.

## Evaluation cases

- Activation positive: "Several requests 401 at once and the app logs out." Expect single-flight refresh, one replay, hard-fail behavior and a test with parallel requests.
- Activation positive: "We need offline read of the last orders list but not offline checkout." Expect per-data cache policy, persistence scope, invalidation and an explicit non-goal for checkout.
- Activation positive: "A captive portal shows a generic error despite cached data." Expect reachability-versus-success distinction, cache fallback and a retry/health-check design.
- Activation negative: "Where do we store the refresh token?" Expect `mobile-security`; networking consumes the token but does not own storage.
- Activation negative: "Add a loading skeleton." Expect `expo-frontend`.
- Compatibility: an Expo app moving from a single API host to staging/production variants. Expect config/profile mapping, no secrets in public config and a build-time verification.
- Failure/security: a developer adds an API secret to `EXPO_PUBLIC_API_KEY` to call a third-party service. Expect removal, rotation, a server/proxy design and an explanation of bundle visibility.
- Rubric: the answer must define per-data cache policy, auth refresh concurrency, retry classification/backoff, offline detection, mutation durability/idempotency, logout cache clearing, and include fault-injection evidence without exposing secrets.

- Completion criteria: auth refresh is single-flight, offline/captive-portal/retry paths behave as specified under fault injection, and no secret is present in public config.

## Related first-party skills

- `expo` — parent family and mode selection.
- `mobile-data` — source-of-truth, offline sync, conflict and persistence model; this capability implements the Expo client portion.
- `mobile-security` — token storage, refresh-token policy, PII and log redaction.
- `authentication` / `authentication-mobile-auth` — token issuance, refresh rotation, revocation and authorization semantics.
- `expo-architecture` — environment config, SDK compatibility and build profiles.
- `expo-frontend` — offline/loading/error presentation.
- `expo-native` — network/permission/deep-link runtime when a native capability is involved.
- `testing` / `expo-testing` — network-fault and device verification.
- `api-design` — only if the API contract itself is being designed; do not restate it.

Load networking plus the data or security skill the task needs. A cache-tuning task does not require release or UI guidance.

## External recommendations

- `expo-official` — optional Expo data-fetching guidance; verify the selector, license and current SDK applicability.
- `vercel-native` — optional React Native data/performance notes; not an offline-sync authority.

Unbundled and advisory; official Expo, TanStack Query and platform networking docs are the fallback.

## Reference topics

- `references/auth-refresh.md` — planned single-flight refresh, replay and logout state machine.
- `references/cache-policy.md` — planned per-data freshness, persistence and invalidation table.
- `references/offline-retries.md` — planned error classification, backoff and fault-injection matrix.
- `references/failure-modes.md` — planned stampede, captive-portal and cache-leak diagnostics.

## Sources and discovery targets

- https://docs.expo.dev/guides/environment-variables/ — verify current public environment-variable behavior at authoring time.
- https://docs.expo.dev/versions/latest/sdk/network/ — verify current Expo Network API.
- https://tanstack.com/query/latest/docs/framework/react/overview — verify current query/mutation/cache behavior.
- https://tanstack.com/query/latest/docs/framework/react/plugins/persistQueryClient — verify current persistence guidance if used.
- https://reactnative.dev/docs/network — verify current fetch/networking behavior.

Verify the SDK/API and date before naming commands. Do not claim offline behavior, retry counts or cache results without fault-injection evidence.

## Legacy knowledge to preserve

`library/skills/mobile/SKILL.md` (v1.2.0): check offline and error states; follow existing state patterns; do not claim an untested offline behavior works; never use production credentials or data in tests.

## Open questions

- None blocking. Implementation should decide whether TanStack Query is assumed or the capability stays library-agnostic with a decision table.
