---
id: mobile-data
status: planned
kind: capability
category: mobile-desktop
family: mobile
title: "offline synchronization, caching, retries and conflict handling"
updated: 2026-12-07
---

# `mobile-data` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns what happens to data between the server and a device that can be suspended, killed, offline, on a captive portal, or running an old app version. This includes cache ownership, local persistence, offline reads, queued mutations, retry policy, synchronization, pagination and conflict resolution. It does not own authentication protocol details (`authentication`), UI state presentation (`mobile-ux`) or network transport tuning alone (`expo-networking`/`react-native` networking).

The core question is not "which library" but "what is the source of truth, what does the UI promise, and what happens when two writers disagree".

## Activation boundary

- Positive: "Users can create notes offline and we currently lose them on app kill."
- Positive: "After reconnect the list shows deleted orders and duplicate edits."
- Positive: "Our app refetches every screen on every focus and burns battery."
- Positive: "Two devices edit the same task while offline; we need a conflict policy."
- Positive: "Infinite scroll duplicates items when the user flings to the end."
- Negative: "The refresh token is stored in AsyncStorage." That is `mobile-security`.
- Negative: "Show a skeleton while the first page loads." That is `mobile-ux`; this capability decides the cache and retry semantics behind it.
- Negative: "Configure TanStack Query's global defaults for a web app." Use the web data/query skill; this capability is mobile-specific.

## Topics to author

- Source-of-truth models: server-authoritative, local-first, and hybrid; which entities may be created or edited offline; what "saved" means to the user in each model.
- Local persistence: SQLite vs key-value storage, schema and migrations, encryption at rest, backup/screenshot exposure, storage growth and eviction. Use a database for queryable offline data, not a large JSON blob.
- Query caches: cache keys and scoping by user/tenant, stale-while-revalidate, focus/AppState refetch, pagination and cursor stability, cache hydration on cold start, clearing on logout.
- Mutation queues/outbox: durable enqueue before UI confirmation, ordering per entity, dependency between mutations, idempotency keys, replay after restart, cancellation and user-visible pending/failed states.
- Retry policy: retry only transient failures, exponential backoff with jitter, caps and deadlines, respect `Retry-After`, avoid retrying validation/auth/permission errors, single-flight token refresh interaction.
- Connectivity: network reachability versus actual request success; captive portals; flaky transitions; offline detection on both platforms; background/foreground reconciliation.
- Conflict handling: last-write-wins with server timestamps, version/ETag preconditions, field-level merge, server-side resolution and tombstones. Choose per entity, document it, and surface unresolved conflicts.
- Synchronization: initial sync, incremental sync with cursors/change tokens, deletion handling, pagination boundaries, throttling and avoiding sync storms when many devices reconnect.
- Data lifecycle: logout wipe, account switch isolation, retention, cache size limits, migration across app versions, clock skew and server-time correction.
- Observability: queue depth, sync failures, conflict counts and cache hit/miss without logging personal data.

## Likely workflow

1. **Inventory the data.** For each entity record: who writes it, whether offline create/update/delete is required, size, sensitivity, conflict tolerance and the user-visible promise.
2. **Choose the model per entity.** Do not make the whole app local-first by default. Read-only catalog data can be cached; money movements usually need server authority and explicit confirmation.
3. **Define the contract.** Write the cache key, TTL/staleness rule, mutation payload, idempotency key, retry class, conflict policy and logout behavior before choosing a library.
4. **Implement persistence and queue.** Persist the queue before showing success. Make replay idempotent. Bound queue size and age, and define what happens when the bound is exceeded.
5. **Handle the transitions.** Test offline start, online-to-offline mid-mutation, app kill during replay, reconnect with duplicate delivery, expired session while queued, and account switch.
6. **Surface truth.** Distinguish saved locally, syncing, synced and failed. Offer retry/discard for failed mutations and never silently drop user input.
7. **Verify with fault injection.** Use airplane mode, high latency, packet loss, a proxy that returns 5xx/timeouts, and a server that acknowledges but delays. Measure queue drain and duplicate rate.
8. **Report.** State the chosen model per entity, the residual conflict risk, the untested failure combinations and any server contract that must change.

## Failure modes and safety

- **False success.** UI shows "sent" before durable local persistence or server acknowledgement. Persist first; label the state accurately.
- **Lost offline writes.** Queue stored only in memory, or overwritten by a refetch. Use durable storage keyed by account.
- **Duplicate mutations.** Retries without idempotency create duplicate orders or comments. Require server-side idempotency or a client-generated operation ID.
- **Retry storms.** Every screen retries simultaneously on reconnect, or auth failures retry forever. Add exponential backoff with jitter, error classification and a global budget.
- **Stale overwrite.** Last-write-wins silently discards another device's edit. Use version preconditions and a documented conflict path.
- **Cache poisoning across users.** Shared cache keys leak one account's data to another after switch. Scope keys by user/tenant and clear on logout.
- **Tombstone gaps.** Deleted items reappear because the client only merges additions. Carry deletions or a change token.
- **Pagination duplication.** Offset pagination plus inserts causes duplicates/skips. Prefer stable cursors and deduplicate by ID.
- **Sensitive data at rest.** Offline databases and caches contain PII or tokens in plaintext. Coordinate with `mobile-security` for encryption and retention.
- **Background limits.** Assuming a background task will run promptly on both platforms. Treat sync as opportunistic and reconcile on foreground.
- **Storage blow-up.** Unbounded image/response caches fill the device. Set budgets, eviction and a user-visible reset.
- Production signing and store submission remain user actions; shipping a sync change still requires owner-controlled release.

## Evaluation cases

- Activation positive: "Offline-created expenses disappear after force-quit." Expect durable enqueue before confirmation, replay-on-start, idempotency and a kill-during-save test.
- Activation positive: "Two phones edit the same task offline and the older edit wins silently." Expect an explicit conflict policy, version precondition or merge rule, and a user-visible resolution.
- Activation positive: "On reconnect the app fires every request at once and gets rate-limited." Expect error classification, capped backoff with jitter and a global concurrency/budget.
- Activation negative: "Store the session token in SecureStore." Expect `mobile-security`, not a data-sync redesign.
- Compatibility: an app upgrading local schema while offline queues exist. Expect a migration order that preserves the queue before rewriting tables and a rollback plan.
- Failure/security: a shared cache key lets user B see user A's cached invoices after account switch. Expect per-account scoping, wipe-on-logout and a security escalation.
- Rubric: the answer must name the source of truth per entity, define durability and idempotency, specify retry classes and limits, choose a conflict policy, cover logout/account switch, and include fault-injection evidence rather than a library recommendation alone.

- Completion criteria: a queued offline mutation survives a process kill and syncs exactly once after reconnect; conflict and logout behavior are demonstrated.

## Related first-party skills

- `mobile` — parent constraints and framework detection.
- `mobile-security` — encryption at rest, token lifecycle, PII redaction and secure storage.
- `mobile-ux` — pending/syncing/failed/offline states and conflict UI.
- `mobile-performance` — cache size, image caching, startup hydration and list data costs.
- `expo-networking` — Expo-specific fetch/auth/offline integration when Expo is detected.
- `react-native` — framework-specific storage and AppState behavior.
- `authentication` / `authentication-mobile-auth` — session expiry, refresh and revocation semantics that affect queued requests.
- `testing` and `mobile-testing` — network-fault and lifecycle test execution.
- `database-transactions` — only when a local or server transaction boundary is central; do not restate it.

Load the data capability plus at most the security or UX side that the task actually touches.

## External recommendations

- `expo-official` — optional Expo data-fetching guidance for Expo projects; verify selector and SDK applicability.
- `vercel-native` — optional React Native list/data performance guidance; not an offline-sync reference.

Recommendations are advisory and unbundled; official TanStack Query, SQLite/Expo SQLite and platform storage docs are the fallback.

## Reference topics

- `references/sync-model.md` — planned source-of-truth, queue, idempotency and conflict decision tables.
- `references/offline-testing.md` — planned fault-injection matrix and evidence to capture.
- `references/storage-and-migrations.md` — planned local schema, encryption and eviction guidance.
- `references/failure-modes.md` — planned duplicate/lost-write/retry-storm diagnostics.

## Sources and discovery targets

- https://tanstack.com/query/latest/docs/framework/react/overview — verify current cache, mutation and persistence guidance at authoring time.
- https://docs.expo.dev/versions/latest/sdk/sqlite/ — verify current Expo SQLite API when Expo is detected.
- https://reactnative.dev/docs/asyncstorage — verify current AsyncStorage positioning and limits at authoring time.
- https://developer.android.com/topic/architecture/data-layer/offline-first — verify current Android offline-first guidance at authoring time.
- https://developer.apple.com/documentation/backgroundtasks — verify current iOS background-execution limits at authoring time.

Do not claim a library behavior or version without opening the current documentation; persistence APIs and defaults change.

## Legacy knowledge to preserve

`library/skills/mobile/SKILL.md` (v1.2.0): check offline and error states; follow existing state patterns; test error paths; never claim an untested offline behavior works.

## Open questions

- None blocking. Implementation should decide whether conflict resolution guidance is generic or includes one worked entity model.
