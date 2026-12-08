---
name: expo-networking
description: "Design how an Expo app talks to APIs and survives bad networks: environment and base-URL configuration, authenticated fetch clients, single-flight token refresh, per-data cache policy, persistence, offline detection, durable mutations, retry/backoff, deep-link auth callbacks, realtime connections and redacted observability. Use when screens refetch on every focus, concurrent 401s log users out, offline writes vanish, or a captive portal breaks cached reads. Does not own token storage, server authorization or UI states."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: expo
  category: mobile-desktop
  kind: capability
---

# Expo networking

A mobile client is offline part of the time, on a captive portal, behind a proxy and on a different OS network stack than the browser. Networking is therefore a policy problem, not a `fetch` call: which host, which token, how fresh, what survives restart, what may be retried, and what the UI may promise. Decide those per data class and make every failure transition observable.

## Purpose and activation

Activate when the task is to:

- configure staging/production API hosts and public runtime configuration in an Expo app;
- introduce or repair an HTTP client, interceptors, timeouts, abort and error normalization;
- attach access tokens and coordinate refresh across concurrent requests;
- define query caching, stale times, persistence and invalidation per data type;
- support offline reads, offline mutations or reconnect behaviour;
- design retry, backoff and jitter without reconnect storms;
- handle an OAuth/deep-link callback safely in a development build;
- add realtime (WebSocket/SSE) behaviour with reconnect and resume;
- diagnose battery drain from focus refetching, cache leaks between accounts or requests that never end.

Outcome: a per-data cache and retry policy, a single-flight auth-refresh path, explicit offline semantics, durable mutation rules, redacted evidence from fault injection, and a list of server contracts still missing.

## When not to use

- The task is where and how the refresh token is stored, biometric gating or token revocation policy: use `mobile-security` (planned) and `security-secrets`; this skill consumes the token but does not own its storage.
- The task is token issuance, refresh rotation, scopes or server-side authorization: use `authentication` and `authentication-authorization`; hiding a control is not access control.
- The task is designing the API contract, pagination shape, idempotency keys or error schema: use `api-design`; this skill consumes the contract.
- The task is local-first conflict resolution, source-of-truth or sync protocol design: use `mobile-data` (planned); this skill implements the Expo client portion.
- The task is loading, empty, error or offline presentation: use `expo-frontend`.
- The task is why a native network module is missing or a permission blocks networking: use `expo-native`.
- The task is test strategy, device matrix or E2E tooling: use `testing` and `expo-testing`.
- The task is production latency or capacity: use `performance` or `observability`; a client suite is not a production measurement.

## Project discovery

Record before changing a request path:

1. **Hosts and environments.** API, auth, upload and realtime hosts per build profile; how staging and production are selected; whether any value is embedded at build time.
2. **Versions.** Expo SDK and patch, React Native, `expo/fetch` versus RN `fetch`, query/cache library and major, storage library, `expo-network`, and any HTTP client. SDK 58.1.1 is the reference anchor; SDK 58 targets RN 0.88. Read the lockfile rather than assuming.
3. **Auth model.** Access/refresh lifetimes, rotation, revocation, storage owner, logout semantics and whether the server supports idempotent replay. Do not inspect secret values.
4. **Data classes.** Catalog, profile, orders, balances, messages, media and realtime; freshness tolerance, sensitivity, offline need and mutation criticality for each.
5. **Existing patterns.** Query keys, client setup, interceptors, error types, persistence, cache clearing, retry policy and AppState/focus behaviour. Extend the project's library before adding another.
6. **Offline reality.** What must work on launch without network, what may show cached data, what must block, and what may queue. Distinguish read-only offline from offline writes.
7. **Observability.** Logger, crash/error tracker, analytics and whether URLs, headers or bodies are captured. Locate redaction before adding request logging.
8. **Acceptance.** Which decisions depend on the result: merge, release, enable offline checkout, migrate an API host or clear caches on logout.

If the API contract lacks idempotency or a refresh endpoint, record that as a blocker rather than inventing client-side guarantees.

## Workflow

1. **Map the flows.** List each endpoint with host, auth, cacheability, sensitivity, offline need and mutation criticality. Identify the existing client, query cache and storage before proposing a new dependency.
2. **Resolve configuration per environment.** Use `EXPO_PUBLIC_*` only for values that are safe in the bundle, referenced with dot notation so Expo can inline them. Keep secrets server-side. Remember SDK 58 loads only the standard `.env` files for the active mode; a `build`/`update` job needs the environment supplied by the build service.
3. **Create one client boundary.** Choose `expo/fetch` or the project's client, set a base URL, timeout/abort, request id and a normalized error shape. Normalize network failure, timeout, HTTP status and invalid payload separately so callers can branch.
4. **Attach auth without reading storage per render.** Keep the current token in memory after a single secure read. Attach it in the client, not in every component.
5. **Make refresh single-flight.** On 401, one shared refresh promise runs; every waiting request awaits it and replays once. If refresh fails definitively, clear auth and cache and route to sign-in. Never let several rotations race.
6. **Set cache policy per data class.** Choose freshness, persistence, scope and invalidation for each type. Scope keys by user/tenant so one account cannot read another's cached data. Clear or namespace persisted caches on logout and account switch.
7. **Define offline semantics.** Use `expo-network` for reachability hints, but treat `isConnected` as a hint only; on iOS `isInternetReachable` mirrors `isConnected`. Confirm with an actual request or health check, and surface cached data with its age instead of a generic error.
8. **Make mutations durable and idempotent.** Persist a queued mutation before showing success, attach an idempotency key, define ordering per entity, retry only transient failures and show pending/failed states with a recovery action. Reconcile optimistic updates on both success and rejection.
9. **Classify retries.** Retry timeouts, connection resets, 408/425/429 and selected 5xx with exponential backoff, jitter and a cap; honour `Retry-After`; do not retry validation, permission or most 4xx responses. Add a global budget and a reconnect gate to avoid a stampede.
10. **Handle auth callbacks and realtime.** Treat deep-link parameters as untrusted, use PKCE/state for OAuth, exchange codes server-side and never accept a token from a URL. For WebSocket/SSE, reconnect with backoff, resubscribe, resume from a cursor where supported and stop on auth failure.
11. **Redact and measure.** Log method, host, status, duration, retry count and cache hit/miss, never tokens, cookies, full URLs with query secrets or response bodies containing PII.
12. **Inject faults and report.** Test offline launch, captive portal, timeout, 401 during refresh, app kill mid-mutation, duplicate delivery, expired session with queued writes and reconnect storms. Report observed evidence, not expected behaviour.

### Cache policy by data class

| Data class | Freshness | Persist? | Scope and invalidation |
|---|---|---|---|
| Catalog/content | Long stale, background refresh | Yes, bounded | Public or tenant; invalidate on version/publish event |
| User profile/settings | Medium stale | Yes, per user | Key by user; clear on logout |
| Orders/balances/financial | Short stale or network-first | Only with encryption and explicit need | Key by user/tenant; never mix accounts; invalidate after mutations |
| Messages/realtime | Live plus short replay window | Optional cursor only | Conversation/tenant; resubscribe on reconnect |
| Auth/session material | Not a query-cache concern | Secure storage only | Clear on logout, rotation failure and account switch |
| Media/images | Content-addressed | Disk cache with eviction | URL/hash; budget and reset path |

### Retry classification

| Condition | Retry? | Notes |
|---|---|---|
| Timeout, connection reset, DNS failure | Yes, bounded | Backoff with jitter; stop when app is backgrounded |
| 408, 425, 429 | Yes | Honour `Retry-After`; cap attempts |
| 500, 502, 503, 504 | Usually | Only idempotent requests or requests with idempotency keys |
| 401 | Once after refresh | Single-flight refresh; hard logout if refresh is invalid |
| 403 | No | Permission/policy failure; surface it |
| 400/409/422 | No | Validation/conflict; reconcile state instead |
| Offline | Queue only if designed | Persist first; replay idempotently when reachable |

## Correctness, security, performance and operations

**Correctness.** Assert the server-visible outcome, not just a resolved promise: the mutation was persisted, the token refreshed once, the cache was invalidated, the queued write replayed without duplication. A request that never times out leaves a spinner forever; a cache that never expires shows stale money.

**Security.** TLS only; do not add cleartext exceptions casually. Treat deep links as attacker-controlled and never accept tokens or personal data from them; prefer verified universal/app links and PKCE for OAuth. Keep secrets out of JS and `EXPO_PUBLIC_*`, because public variables are inlined in plain text. Client-side authorization is not authorization; the server must enforce it. Redact at the emitter and route secret/token handling to `security-secrets`.

**Performance and battery.** Deduplicate identical requests, avoid fetch-on-focus for everything, tune stale times per data type, cancel on unmount/navigation, bound cache and image storage, and stop retry loops when backgrounded. A reconnect storm is a battery and availability incident.

**Operations.** Record request duration, status class, retry count, cache result and queue depth without payloads. Keep a kill switch for offline writes and a reset path for corrupted persistence. When the network contract changes, verify the old binary/config still works with any OTA update.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Secret in public config | Key visible in bundle or `EXPO_PUBLIC_*` | Treat as disclosed, rotate, move the call to a server/proxy |
| Refresh stampede | Parallel 401s each rotate; some log out | Single-flight promise, one replay, one logout decision |
| Retry storm | Every query retries on reconnect or retries 4xx | Classify errors, add jitter/caps and a global budget |
| Offline false positive | `isConnected` true on a captive portal | Confirm with a request/health check; fall back to cache with age |
| Cache leak across accounts | Persisted data visible after logout/account switch | Scope keys by user/tenant; clear or namespace on logout |
| Stale UI after mutation | Optimistic change stays after server rejection | Roll back on error and invalidate the affected keys |
| Lost offline mutation | Queue in memory only or success before persistence | Persist first, attach idempotency key, replay and reconcile |
| Duplicate delivery | Same write applied twice after reconnect | Server idempotency plus client dedupe key |
| Unbounded cache | Storage grows until the app slows or crashes | Budgets, eviction, image limits and reset path |
| Hung request | No timeout/abort; spinner persists | Deadlines, abort on navigation/unmount |
| Log leakage | URLs/headers/bodies contain tokens or PII | Redact centrally; purge retained logs |
| OTA/config drift | Update points at a host the binary cannot use | Keep environment compatibility; verify with the exact binary |

## Verification and completion criteria

Use the project's commands and record exact output. The user runs builds, device tests and production changes.

- Focused unit tests for error normalization, retry classification, refresh coordination and cache-key scoping.
- Fault injection with the platform network conditioner or a proxy: offline launch, airplane mode, high latency, packet loss, captive portal, 5xx, timeout and mid-mutation kill.
- Parallel-request test proving one refresh and one replay, plus a hard-failure test proving logout and cache clearing.
- Persistence test: cold start with cache, logout, account switch and corrupted/expired storage.
- Reconnect test: queued writes replay once, in order per entity, without duplication.
- Redaction check: exercise success and error paths and assert no token, cookie or PII appears in logs, crashes or analytics.
- Bundle/config check: confirm only public values are inlined and no secret is present.

Complete when each data class has an explicit freshness/persistence/scope decision; auth refresh is single-flight and replay is bounded; retries are classified with backoff, jitter, caps and `Retry-After`; offline/captive-portal behaviour is defined and observed; mutations are durable, ordered and idempotent; cache clears or namespaces on logout/account switch; deep-link callbacks are validated and PKCE-protected; logging is redacted; and every claim names the environment, binary and fault-injection evidence or is marked unverified.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `expo` | The question is broad or the runtime mode is unclear | Family routing |
| `expo-architecture` | Environment config, SDK compatibility or build profiles determine the host | Project configuration |
| `expo-native` | A native module, permission, link or network stack detail is involved | Native runtime |
| `expo-frontend` | Offline, loading, error and retry presentation is the remaining work | UI states |
| `expo-testing` | Network faults and device evidence need an environment matrix | Test execution |
| `authentication` | Token issuance, refresh rotation, scopes or revocation is being designed | Auth protocol |
| `authentication-mobile-auth` | Native OAuth, PKCE and redirect handling need protocol guidance | Mobile auth flow |
| `authentication-authorization` | Server-side roles, tenants and denial semantics are the risk | Authorization model |
| `mobile-data` (planned) | Offline sync, conflict resolution and source of truth are the real question | Local-first data design |
| `mobile-security` (planned) | Token storage, biometric gating or PII retention policy is in scope | Mobile security |
| `security-secrets` | A credential may be exposed or needs rotation/redaction | Secret lifecycle |
| `api-design` | The API contract, pagination or idempotency semantics must change | API design |
| `testing` | The evidence must fit a broader risk portfolio | Test strategy |
| `observability` | Client telemetry needs a production signal design | Observability |

Load networking plus the security, data or API skill the task needs; a cache-tuning task does not require release or UI guidance.

## External recommendations

None for this capability. The Expo family records optional `expo-official` and `vercel-native` guidance, but neither is bundled or authoritative for API, cache or offline design, and per-skill license and SDK applicability must be checked before use. First-party fallback: this skill, its references, the installed library's documentation and the official sources below.

## Sources

- Expo, *Environment variables in Expo* (updated 2026-11-24; `EXPO_PUBLIC_*` inlining, file resolution and secret warning), https://docs.expo.dev/guides/environment-variables/ — accessed 2026-12-08.
- Expo, *Expo SDK reference: `expo/fetch`* (v58.0.0; WinterCG fetch, global on native), https://docs.expo.dev/versions/latest/sdk/expo/ — accessed 2026-12-08.
- Expo, *Network* (SDK 58; `expo-network` ~58.0.6; connectivity versus internet reachability), https://docs.expo.dev/versions/latest/sdk/network/ — accessed 2026-12-08.
- Expo, *Linking* (SDK 58; `expo-linking` ~58.0.17; `createURL`, `parse`, initial URL), https://docs.expo.dev/versions/latest/sdk/linking/ — accessed 2026-12-08.
- Expo, *Linking into your app* (updated 2026-07-17; custom schemes and deep-link handling), https://docs.expo.dev/linking/into-your-app/ — accessed 2026-12-08.
- React Native, *Networking* (RN 0.88; ATS, Android cleartext, fetch limitations, WebSocket; updated 2026-11-12), https://reactnative.dev/docs/network — accessed 2026-12-08.
- React Native, *Security* (RN 0.88; secrets, storage, deep-link and PKCE guidance; updated 2026-10-27), https://reactnative.dev/docs/security — accessed 2026-12-08.
- TanStack, *Query overview* (server-state caching, deduplication and background updates), https://tanstack.com/query/latest/docs/framework/react/overview — accessed 2026-12-08.
- Expo, *app.json / app.config.js* (v58.0.0; `extra`, build-time config and update settings), https://docs.expo.dev/versions/latest/config/app/ — accessed 2026-12-08.

Version-dependent note: Expo SDK, React Native, query-cache major and platform network policy differ by release. SDK 58.1.1 is an orientation anchor, not an installed-version claim. Read the project's versions and the detected library's docs before naming APIs or defaults.

## Reference map

| File | Load when |
|---|---|
| [Auth and refresh](references/auth-and-refresh.md) | Designing token attachment, single-flight refresh, replay, logout and account-switch behaviour |
| [Cache and offline](references/cache-and-offline.md) | Choosing per-data freshness, persistence, invalidation, offline reads, durable writes and realtime resume |
| [Retries and observability](references/retries-and-observability.md) | Classifying errors, setting backoff/jitter/caps, aborting requests, redacting logs and adding metrics |
| [Failure modes](references/failure-modes.md) | Diagnosing stampedes, retry storms, captive portals, cache leaks, lost mutations and secret exposure |
| [Sources](references/sources.md) | Checking an SDK, library, date or official claim before citing it |
