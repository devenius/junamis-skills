---
name: flutter-data
description: "Use for Flutter data work: async Futures and Streams, FutureBuilder and StreamBuilder, repository and service layers, HTTP clients, JSON serialization, local persistence with shared_preferences, sqflite, drift or hive, caching and offline sync, and the loading, empty and error states around them. Not for widget styling, state-management architecture, platform permissions or release builds."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: flutter
  category: mobile-desktop
  kind: capability
---

# Flutter data

## Purpose and activation

Own the path data takes through a Flutter app: from a network or database call, through deserialization and a repository, into whatever state object the UI watches, and back out to local persistence and sync. The recurring failure is not a missing package but a broken lifecycle: a future recreated on every build, a stream subscription never cancelled, a token refreshed by five parallel requests, a database migration that loses user rows, or an offline queue that replays a payment twice.

The outcome is a data change with a discovered stack, an explicit async and persistence model, correct loading/error/empty states, and evidence from the project's own checks.

Activate when:

- the request involves fetching, caching, storing, syncing or deserializing data in a Flutter app;
- a `FutureBuilder`, `StreamBuilder`, `FutureProvider`, `StreamProvider` or repository is involved;
- an existing app needs offline behavior, a local database, a migration or a retry policy;
- the same data appears in several places and needs one owner;
- the symptom is a stuck spinner, a stale value, a duplicate write or a memory leak after navigation.

Deactivate once the task is purely visual, purely state-architecture, or purely native integration; load that sibling instead.

## When not to use

- Choosing or restructuring providers, notifiers, Bloc or Riverpod scopes: use `flutter-state`.
- Rendering, layout, theming, animations or accessibility: use `flutter-ui`.
- Platform channels, plugin registration, permissions, notifications, deep links, secure-storage wiring or native builds: use `flutter-platform`.
- Test harness design, golden tests, integration-test setup, profiling or release-mode measurement: use `flutter-performance-testing`.
- Cross-platform product concerns such as offline UX policy, data classification or mobile architecture: use `mobile-data`, `mobile-architecture` or `mobile`.
- Dart language semantics, isolates as a language topic, or package tooling generally: use `dart` (planned).
- Designing the remote API contract, pagination scheme or auth model: use `api-design-rest`, `api-design-versioning` or `authentication`.

## Project discovery

Establish this before recommending an API, package or pattern. Read manifests and lockfiles; record the evidence, not a memory of "latest".

| Area | Evidence to collect |
|---|---|
| Toolchain | `flutter --version` and `dart --version`; `environment` in `pubspec.yaml`; `pubspec.lock`. Flutter 3.50.2 with Dart 3.14.2 was the stable pair on 2026-12-05. Treat it as an anchor to verify, never as an assumption about the project. |
| Dependencies | `http`, `dio`, `shared_preferences`, `sqflite`, `drift`, `hive`/`hive_ce`, `connectivity_plus`, `json_serializable`, `build_runner`, state package and their resolved versions. |
| Targets | Android, iOS, web, macOS, Windows, Linux. Web has no `dart:io`; SQLite and isolates behave differently there. |
| Async shape | Where futures and streams are created, which widget or provider owns them, how they are disposed, and whether the project uses `AsyncValue`, `FutureBuilder` or hand-written state. |
| Persistence | Which store exists, its schema version, migration history, file location, encryption, retention and logout-clearing behavior. |
| Network | Base URLs per environment, auth header or cookie, timeouts, interceptors, retry policy, certificate handling and error mapping. |
| Serialization | Manual `fromJson`/`toJson`, generated code, field naming, nullability, unknown-field handling and date/number formats. |
| Offline | Required behavior, write queue, conflict policy, sync triggers, idempotency keys and what the user sees while offline. |
| Privacy | Which data is sensitive, what may be cached on disk, what must be encrypted or cleared. |
| Tests | Unit, widget and integration commands; fake HTTP clients, in-memory databases and repository fakes already present. |
| Acceptance | Observable states (loading, empty, error, stale, offline, success) and the measurable condition that proves the change. |

If the installed Flutter/Dart version, target platforms or persistence choice cannot be established, stop before writing version-sensitive code and report the missing evidence.

## Workflow

1. **Restate the outcome.** Which data, from where, displayed or persisted where, with which states, on which platforms.
2. **Discover** the table above. Capture a baseline: current tests, the failing behavior and the existing logs (with secrets removed).
3. **Bound the task.** Confirm it is `flutter-data` and name the sibling that owns anything outside it.
4. **Choose the data path.** Decide the source of truth, the repository boundary, the cache policy and whether writes are optimistic, queued or blocking.
5. **Model the states.** Enumerate loading, empty, data, error, stale and offline explicitly. Decide what the UI shows for each and whether old data stays visible during refresh.
6. **Implement the smallest slice.** One repository method or one stream at a time; keep DTOs, domain models and persistence rows separate where the project already does.
7. **Handle the edges.** Cancellation on dispose, latest-wins for racing requests, timeout, retry only idempotent calls, migration for existing data, and clearing on logout.
8. **Verify.** Run the project's analyzer, formatter check and tests; add a focused test for the changed path; exercise the offline and error scenario if the app supports it.
9. **Report.** State the artifact, commands and results, states covered, platforms exercised, and what remains unverified.

### Decision points

- **FutureBuilder or a state holder?** For a one-screen read, a builder is fine if the future is created outside `build`. When the value is shared, refreshed or mutated, put it in the project's state solution (`flutter-state`) and expose `AsyncValue`-style states.
- **Stream or repeated future?** Use a stream for a database watch or a socket; use a future for a one-shot request. Do not fake push with polling unless the product accepts the latency.
- **Which store?** Small settings and flags: `shared_preferences`. Structured relational data, queries or migrations: `sqflite` or `drift`. Document-shaped local cache: a maintained key-value store such as `hive_ce`. Files: `path_provider` plus atomic writes. Secrets: platform secure storage (`flutter-platform`), never a plain preferences file.
- **Online-first, cache-first or offline-first?** Decide from the product requirement, not habit. Offline-first needs a write queue, conflict handling and idempotency, not just a cache.
- **Manual or generated JSON?** Manual for a few small models; code generation for many models or evolving schemas. Either way, validate untrusted fields.

## Correctness, security and operations

**Async lifecycle.** Create futures in `initState`, a provider or a repository, never directly in `build`, or every rebuild starts a new request. Cancel stream subscriptions and close controllers in `dispose`. Guard `setState` and builder callbacks after unmount. Use request tokens or `CancelableOperation` so a slow older response cannot overwrite a newer one. Prefer `Future.wait` for independent parallel calls and handle partial failure deliberately (`eagerError` versus collecting all results).

**Networking.** Reuse one configured client and close it with its owner. Set explicit connect, send and receive timeouts; neither `http` nor `dio` has a useful universal default for every call. Check status codes instead of assuming success. Retry only idempotent operations, with capped exponential backoff and jitter, and honor `Retry-After`. Refresh auth tokens once (single-flight) and queue waiters instead of stampeding the refresh endpoint. Never log authorization headers, cookies or bodies containing personal data.

**Serialization.** Treat remote JSON as untrusted input: missing keys, nulls, wrong types, unexpected numbers and unknown enum values must not crash the app. Keep parsing off the UI isolate for large payloads (`compute`/`Isolate.run`). Generated code reduces drift but does not validate semantics; add explicit checks where the contract matters.

**Persistence.** Parameterize every SQL query; never interpolate user input. Version schemas and test the upgrade path from the oldest supported version, including a backup or recovery strategy. Wrap multi-step writes in a transaction. Write files atomically (temporary file then rename) and never store secrets in plain files. Decide and document retention and logout-clearing.

**Offline sync.** `connectivity_plus` reports interface state, not server reachability; do not use it as the only trigger. A durable outbox needs ordering, idempotency keys, retry limits, dead-letter handling and a conflict policy (server version, ETag, timestamp or user merge). Replaying a non-idempotent write is a data-corruption bug.

**Performance.** Paginate and stream large result sets; avoid loading whole tables into memory. Keep rebuilds narrow and don't decode the same payload repeatedly. Measure before optimizing; profiling belongs to `flutter-performance-testing`.

**Operations.** Keep environment URLs and credentials out of source. When a write can affect shared or production data, require explicit confirmation and a rollback path.

## Failure modes and recovery

| Symptom | Likely cause | Recovery |
|---|---|---|
| Infinite spinner | Future rebuilt each build, unhandled error, or no timeout | Create once, add timeout, surface error state |
| Stale data after refresh | Old response wins the race | Latest-wins token or cancellation |
| Duplicate records or payments | Retry or replay without idempotency | Idempotency key, dedupe, server contract |
| Data lost after update | Untested migration or destructive schema change | Backup, test upgrade path, additive migration first |
| Memory growth after navigation | Subscription, controller or client never disposed | Cancel and close in `dispose` |
| App freezes on large response | JSON decode on the UI isolate | Move parse to an isolate, paginate |
| Works online, empty offline | No cache layer or cache cleared on every launch | Define cache policy and offline states |
| Token leaked in logs | Logging full request/response | Redact headers and bodies; rotate the token |
| Sync conflict silently overwritten | Last-write-wins without product decision | Explicit conflict policy and user-visible resolution |

If a required package, platform, credential or device is unavailable, stop and report the blocker instead of claiming the behavior works.

## Verification and completion criteria

Run the project's own commands and record exact output. Typical evidence:

```bash
flutter --version
flutter pub deps --style=compact
flutter analyze
dart format --output=none --set-exit-if-changed .
flutter test
```

Add the task-specific check: a unit test with a fake HTTP client or in-memory database, a widget test for loading/error/empty/data, a migration test from the previous schema, or an integration test of the offline path. For a performance claim, measure in profile mode with the tooling from `flutter-performance-testing`; never quote an unmeasured improvement.

Complete when:

- the installed Flutter/Dart and package versions are recorded;
- the source of truth, repository boundary, cache policy and offline behavior are explicit;
- loading, empty, error, stale and offline states are each handled and tested where applicable;
- cancellation, timeout, retry and idempotency decisions are stated;
- sensitive data is not logged or stored unencrypted;
- migrations and logout-clearing are verified or flagged;
- commands ran with reported results, and untested platforms or assumptions are listed.

## Related first-party skills

Load on demand; none is mandatory.

- `flutter` — family entry point when the concern is broad or still unclassified.
- `flutter-state` — provider/notifier/Bloc structure that owns the async value once data arrives.
- `flutter-ui` — rendering the states, lists, forms and feedback.
- `flutter-platform` — secure storage, permissions, channels, notifications and deep links.
- `flutter-performance-testing` — measuring jank, memory, startup and test strategy.
- `mobile-data` and `mobile-architecture` — cross-framework offline policy and layering.
- `mobile` — product-level mobile constraints.
- `dart` (planned) — language-level async, isolates and collections.
- `testing` — general test strategy and CI.
- `security-secrets` — secret handling and leakage response.
- `authentication` and `authentication-authorization` — token and session semantics the client consumes.
- `api-design-rest` and `api-design-versioning` — the contract behind a client.

## External recommendations

None. `catalog/external-skills.yaml` was checked: it lists no Flutter-specific recommendation. `vercel-native` targets React Native and does not apply. Use the official Flutter and Dart documentation, the project's installed packages and pub.dev for the exact package version. Recommendations are never installed or bundled automatically.

## Sources

- Flutter, *Flutter SDK releases* (official release manifest, stable 3.50.2 / Dart 3.14.2, released 2026-12-05): https://storage.googleapis.com/flutter_infra_release/releases/releases_linux.json
- Flutter, *Networking* (page updated 2026-05-05): https://docs.flutter.dev/data-and-backend/networking
- Flutter, *JSON and serialization* (page updated 2026-11-20): https://docs.flutter.dev/data-and-backend/serialization/json
- Flutter, *Persist data with SQLite* (page updated 2026-10-13): https://docs.flutter.dev/cookbook/persistence/sqlite
- Flutter, *Store key-value data on disk* (page updated 2026-11-10): https://docs.flutter.dev/cookbook/persistence/key-value
- Flutter, *Guide to app architecture* and *Data layer case study* (pages updated 2026-05-05): https://docs.flutter.dev/app-architecture/guide
- Dart, *Asynchronous programming: futures, async, await* (page updated 2026-11-20): https://dart.dev/libraries/async/async-await
- Dart, *Asynchronous programming: Streams* (page updated 2025-10-18): https://dart.dev/libraries/async/using-streams
- Dart, *Concurrency in Dart* (page updated 2026-12-01): https://dart.dev/language/concurrency
- pub.dev package API for `http` 1.6.0, `dio` 5.11.1, `sqflite` 2.4.6, `drift` 2.35.4, `hive` 2.2.3, `hive_ce` 2.24.0, `shared_preferences` 2.5.6, `connectivity_plus` 7.3.2 and `flutter_riverpod` 3.5.0, read 2026-12-08: https://pub.dev/api/packages/

The project's `pubspec.yaml` and `pubspec.lock` override every general statement here.

## Reference map

| File | Load when |
|---|---|
| [Async and streams](references/async-and-streams.md) | Designing future/stream ownership, builders, cancellation, lifecycle or isolate offloading |
| [Networking and serialization](references/networking-and-serialization.md) | Choosing an HTTP client, configuring timeouts/retries/auth refresh, or handling JSON models |
| [Persistence and offline](references/persistence-and-offline.md) | Choosing a store, planning migrations, caching, an outbox or conflict resolution |
| [Failure modes](references/failure-modes.md) | Diagnosing stuck spinners, stale data, duplicate writes, leaks or lost data |
| [Sources](references/sources.md) | Checking the exact page, package version and retrieval date behind a claim |
