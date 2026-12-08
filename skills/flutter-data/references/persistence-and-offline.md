# Persistence and offline

Load when choosing a local store, designing a schema or migration, adding a cache, or implementing offline writes and sync.

## Choosing a store

| Data | Store | Why |
|---|---|---|
| Small settings, flags, last-used values | `shared_preferences` | Simple key-value, platform-backed; not for large blobs or secrets |
| Structured, queryable, relational data | `sqflite` or `drift` | SQL, indexes, transactions, migrations |
| Document-shaped cache or large key-value sets | `hive_ce` (maintained fork) | Fast box storage; still needs schema discipline |
| Files, images, exports | `path_provider` plus the file system | Streaming and atomic rename |
| Tokens, keys, small secrets | Platform secure storage (`flutter-platform`) | Keystore/Keychain-backed |
| Very large or searchable local data | SQLite with FTS, or a dedicated engine | Do not load everything into memory |

Package versions on 2026-12-08: `shared_preferences` 2.5.6, `sqflite` 2.4.6, `drift` 2.35.4, `hive` 2.2.3 (last published 2022), `hive_ce` 2.24.0. Verify in the project lockfile; do not assume the newest resolves.

`shared_preferences` now offers an async API (`SharedPreferencesAsync`) and a cached variant (`SharedPreferencesWithCache`) alongside the legacy `getInstance()`. Check the installed version's documentation and use one model consistently; mixing them can produce stale reads.

## Schema and migrations

- Version every schema (`version` in sqflite, `schemaVersion` in drift) and write an upgrade path for each supported old version, not just the previous one.
- Prefer additive migrations: add tables or nullable columns, backfill, then tighten.
- Wrap a migration in a transaction where the engine supports it.
- Test from a real old database fixture, including data, not only from an empty database.
- Never drop a table in a migration without a backup or explicit user consent.
- Drift generates schema snapshots for verification tests; use them if the project has them.
- Hive boxes have no built-in migration: version the box name or an internal field and migrate on open.

## Transactions and consistency

- A multi-step write (order plus line items) belongs in one transaction.
- Do not await unrelated UI work inside a transaction; keep it short.
- Use unique constraints and `ConflictAlgorithm` deliberately instead of manual de-duplication.
- Use parameterized statements (`whereArgs`, drift's typed queries). Never interpolate values into SQL.

## Caching

Define three things before writing a cache:

1. **Key**: user, resource and query parameters; include the account so one user cannot read another's cache.
2. **Invalidation**: TTL, version/ETag, explicit purge after a write, or logout clearing.
3. **Bound**: maximum entries or bytes, with eviction.

A cache without invalidation shows stale data; a cache without a bound grows until the OS kills the app. Do not cache secrets or sensitive payloads unencrypted.

## Offline-first writes

Offline support is a data model, not a flag.

- **Outbox**: persist each pending mutation with a stable client id, an idempotency key, payload, attempt count and status.
- **Ordering**: define whether operations for one entity must apply in order; per-entity queues are usually safer than one global queue.
- **Retry**: capped attempts with backoff; move poison messages to a dead-letter state instead of blocking forever.
- **Idempotency**: the server must deduplicate by key, or a retry after a timeout creates a duplicate.
- **Conflict**: decide per field or per record: server wins, client wins, last-write-wins with a clock risk, or a merge shown to the user.
- **Triggers**: app start, reconnect, manual refresh. `connectivity_plus` reports an interface, not server reachability; probe the server or let a failed request drive retry.
- **UI**: show pending, synced and failed states; never show an optimistic write as confirmed.

## Deletion, retention and privacy

- Clear private data on logout and on account switch.
- Encrypt sensitive databases or use platform-backed keys; rotate on compromise.
- Document retention and provide a way to delete local data.
- Backups and OS-level cloud backup may copy the database; exclude sensitive files if the platform allows.

## Platform differences

- Web has no `dart:io`; SQLite and file access need different packages and may use IndexedDB or WASM. Test the web target if it ships.
- iOS/Android file paths differ; always use `path_provider` and `path.join`, never hard-coded separators.
- desktop targets have a real filesystem but different sandbox and permission models.

## Verification

- Unit-test repository methods against an in-memory database.
- Test a migration from the oldest supported schema with representative rows.
- Simulate offline: disable the interface or inject a failing client, perform a write, restart the app, and confirm exactly-once sync.
- Inspect the database with the platform tool or drift's inspector; never assume a write landed because the call did not throw.
