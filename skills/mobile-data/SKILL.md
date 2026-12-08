---
name: mobile-data
description: "Use when data must survive a mobile device's poor connectivity and lifecycle: local persistence (SQLite, key-value, secure storage), API clients and query caches, offline reads and queued mutations, retry policy, synchronization and conflict resolution, schema migrations, encryption at rest, cache isolation across accounts and background refresh. Decides the source of truth and the user-visible promise per entity before choosing a library."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: mobile
  category: mobile-desktop
  kind: capability
---

# Mobile data

## Purpose and activation

Own what happens to data between the server and a device that can be suspended, killed, offline, on a captive portal, or running an old app version. The core question is not "which library" but "what is the source of truth, what does the UI promise, and what happens when two writers disagree".

Activate when:

- offline-created data disappears after force-quit or app kill;
- reconnecting shows deleted items, duplicate edits or stale lists;
- every screen refetches on focus and burns battery;
- two devices edit the same entity offline and one edit silently wins;
- infinite scroll duplicates or skips items;
- a local schema must migrate while queued mutations exist;
- a cache leaks one account's data to another after a switch.

## When not to use

- A refresh token is stored insecurely: use `mobile-security` (with this skill only for the cache implications).
- A skeleton, spinner or empty state is the question: use `mobile-ux`; this skill decides the cache and retry semantics behind it.
- Configuring a web app's query defaults: use the web data/query skill; this capability is mobile-specific.
- Pure network transport tuning or HTTP client configuration: use the framework's networking skill (`expo-networking` for Expo).
- A backend API contract or database transaction is the primary problem: use the backend/API skill and `database-transactions`.
- Server-side authorization or token issuance: use `authentication`.

## Project discovery

Inventory before recommending. For each entity, record:

| Field | Why it matters |
|---|---|
| Writers | Who creates, updates and deletes: this device, other devices, the server, an admin. |
| Offline operations | Which of create/update/delete must work offline; which can wait. |
| Size and growth | Rows per user, bytes, image/blob content, retention, eviction. |
| Sensitivity | PII, payment data, health data, tokens; determines encryption and logging. |
| Conflict tolerance | Whether last-write-wins is acceptable or a merge/resolution is required. |
| User-visible promise | What "saved" means: on device, sent, or confirmed by the server. |
| Source of truth | Server-authoritative, local-first or hybrid, per entity. |

Also record the stack: query/cache library and version, persistence library (SQLite, key-value, secure storage), API client, auth/session library, and background-execution constraints. Read the lockfile; do not assume defaults.

## Workflow

1. **Inventory the data.** Fill the per-entity table. Name the promise before the tool.
2. **Choose the model per entity.** Do not make the whole app local-first by default. Read-only catalog data can be cached; money movements usually need server authority and explicit confirmation.
3. **Define the contract.** Write the cache key, TTL/staleness rule, mutation payload, idempotency key, retry class, conflict policy and logout behavior before choosing a library.
4. **Implement persistence and the queue.** Persist the outbox before showing success. Make replay idempotent. Bound queue size and age, and define what happens when the bound is exceeded.
5. **Handle the transitions.** Test offline start, online-to-offline mid-mutation, app kill during replay, reconnect with duplicate delivery, expired session while queued, and account switch.
6. **Surface truth.** Distinguish saved locally, syncing, synced and failed. Offer retry/discard for failed mutations; never silently drop user input.
7. **Verify with fault injection.** Airplane mode, high latency, packet loss, a proxy returning 5xx/timeouts, and a server that acknowledges but delays. Measure queue drain and duplicate rate.
8. **Report.** State the model per entity, residual conflict risk, untested failure combinations and any server contract that must change.

### Source-of-truth models

| Model | "Saved" means | Use for | Risk |
|---|---|---|---|
| Server-authoritative | Server acknowledged | Payments, inventory, permissions | UI must not lie while offline |
| Local-first | Durable on device | Notes, drafts, personal tasks | Conflict and sync complexity |
| Hybrid | Per-operation | Most apps | Inconsistent promises if not documented |

### Conflict policies

- **Last-write-wins with server timestamps** — simple, silently loses edits. Only for low-value fields.
- **Version/ETag precondition** — reject stale writes; the client must show a conflict.
- **Field-level merge** — best when edits touch different fields; needs a base version.
- **Server-side resolution** — the server owns the merge; the client surfaces the outcome.
- **Tombstones/change tokens** — required to propagate deletions; do not merge additions only.

Choose per entity, document it, and surface unresolved conflicts to the user.

## Correctness, security and operations

**Correctness.** Persist before confirming. Replay exactly once using a client-generated operation ID plus server-side idempotency. Order mutations per entity; express dependencies where one mutation needs another's server ID. Classify errors: retry only transient failures with capped exponential backoff and jitter; never retry validation, auth or permission errors. Respect `Retry-After`. Use a global budget so reconnect does not storm the server.

**Security and privacy.** Offline databases and caches contain PII or tokens. Coordinate with `mobile-security` for encryption at rest, key storage, retention and backup exclusion. Scope every cache key by user/tenant, wipe on logout and isolate account switches. Redact sensitive values from logs and crash reports.

**Performance.** Hydrate caches incrementally at startup; do not block first paint on a full sync. Bound image and response caches with eviction. Prefer indexed queries over loading a large JSON blob. Measure queue drain time and startup cost rather than guessing.

**Operations.** Emit queue depth, sync failures and conflict counts without logging personal data. Treat background sync as opportunistic on both platforms: the OS may defer or kill it, so reconcile on foreground. Version the local schema and the persisted navigation/queue payload across app updates.

Version-dependent advice: background-execution limits, storage APIs and query-library defaults change across OS and package majors. Verify against the installed versions and current documentation; anchors are in `references/sources.md`.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| False success | UI shows "sent" before durable persistence or server ack | Persist first; label state accurately |
| Lost offline writes | Queue in memory only, or overwritten by a refetch | Durable storage keyed by account; protect the queue from cache clears |
| Duplicate mutations | Retries without idempotency create duplicate orders/comments | Client operation ID plus server idempotency |
| Retry storm | Every screen retries on reconnect; auth failures retry forever | Backoff with jitter, error classification, global budget |
| Stale overwrite | Last-write-wins discards another device's edit | Version preconditions and a documented conflict path |
| Cross-user cache leak | User B sees user A's data after switch | Scope keys by user; wipe on logout; escalate as a security issue |
| Tombstone gap | Deleted items reappear | Carry deletions or a change token |
| Pagination duplication | Offset pagination plus inserts | Stable cursors; deduplicate by ID |
| Sensitive data at rest | Plaintext PII/tokens in the database | Encrypt, restrict backups, set retention |
| Background assumption | Sync expected to run promptly | Opportunistic sync; reconcile on foreground |
| Storage blow-up | Unbounded caches fill the device | Budgets, eviction, user-visible reset |

Recovery: when a failure cannot be reproduced, state the exact network condition, device, build and sequence, and mark it unverified. Never reset a user's database to "fix" a sync bug without an explicit confirmation and a backup path.

## Verification and completion criteria

Complete when:

- each entity has a documented source of truth, promise and conflict policy;
- a queued offline mutation survives a process kill and syncs exactly once after reconnect;
- retries are classified, capped and bounded globally;
- logout and account switch leave no other account's data reachable;
- sensitive stores are encrypted and excluded from logs/backups as required;
- migration from the previous schema preserves the queue;
- the fault-injection matrix was run (or explicitly listed as unrun) with observed results;
- residual conflict risk and any required server change are reported.

Evidence: logs of enqueue/replay with operation IDs, duplicate counts, queue depth over time, database inspection after a kill, and the exact build/device. Do not claim an offline behavior works unless it was observed.

## Related first-party skills

Load the data capability plus at most the security or UX side the task actually touches.

- `mobile` — parent constraints and framework detection.
- `mobile-security` — encryption at rest, token lifecycle, PII redaction and secure storage.
- `mobile-ux` — pending/syncing/failed/offline states and conflict UI.
- `mobile-performance` — cache size, startup hydration and list data costs.
- `mobile-testing` / `testing` — network-fault and lifecycle test execution.
- `expo-networking` / `react-native` / `flutter-data` / `android` / `ios` — framework-specific storage, AppState and networking once detected.
- `authentication` / `authentication-mobile-auth` — session expiry, refresh and revocation semantics that affect queued requests.
- `database-transactions` — only when a local or server transaction boundary is central; do not restate it.

## External recommendations

- `expo-official` (selector `expo-data-fetching`) — optional Expo data-fetching guidance for Expo projects. Verify the selector, license and SDK applicability; disabled by default.
- `vercel-native` (selector `react-native-skills`) — optional React Native list/data performance guidance; it is not an offline-sync reference.

Recommendations are advisory and unbundled. First-party fallback: official TanStack Query, SQLite/Expo SQLite and platform storage documentation.

## Sources

- TanStack Query, *Overview* (tanstack.com/query/latest/docs/framework/react/overview): cache, mutation and persistence concepts; verify the installed major. Accessed 2026-12-08.
- Android Developers, *Offline-first* and *Android versions* (developer.android.com/topic/architecture/data-layer/offline-first, developer.android.com/about/versions): local-first data-layer guidance, write strategies and conflict resolution; Android 17 (API level 37) is the current platform release. Accessed 2026-12-08.
- React Native, *AsyncStorage* (reactnative.dev/docs/asyncstorage, 0.88, last updated 2026-10-27): the page states AsyncStorage was removed from React Native core; use a community package or `expo-sqlite/kv-store`. Accessed 2026-12-08.
- Expo, *Expo SQLite* (docs.expo.dev/versions/latest/sdk/sqlite/, SDK 58 reference v58.0.0): database API, key-value `Storage`, transactions, migrations and SQLCipher support. Accessed 2026-12-08.
- Expo, *Safe areas* (docs.expo.dev/develop/user-interface/safe-areas/, modified 2026-11-30): safe-area context library and SDK 58 behavior. Accessed 2026-12-08.

Background-execution limits are OS- and version-specific; verify them in the installed platform documentation before promising a background sync.

Exact URLs, versions and caveats are in `references/sources.md`.

## Reference map

| File | Load when |
|---|---|
| [Sync model](references/sync-model.md) | Choosing source of truth, queue design, idempotency and a conflict policy per entity |
| [Storage and migrations](references/storage-and-migrations.md) | Choosing SQLite versus key-value, designing schema, encryption, eviction and migration order |
| [Offline testing](references/offline-testing.md) | Planning fault injection and the evidence to capture for an offline change |
| [Failure modes](references/failure-modes.md) | Diagnosing lost writes, duplicates, retry storms or cross-account leaks |
| [Sources](references/sources.md) | Checking the exact page, version and retrieval date behind a data claim |
