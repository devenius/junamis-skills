# Storage and migrations

Choose storage by access pattern and sensitivity, then design the migration before the schema grows.

## Storage choice

| Need | Choose | Avoid |
|---|---|---|
| Queryable offline data, joins, pagination | SQLite (native, Expo SQLite, Flutter sqflite/drift) | Large JSON blobs in key-value |
| Small flags, settings, last-sync token | Key-value store | Storing tokens here |
| Tokens, keys, small secrets | iOS Keychain / Android Keystore-backed storage | Plain preferences or AsyncStorage |
| Files, images, exports | Filesystem with a size budget | Unbounded cache directories |
| Sensitive relational data | Encrypted SQLite (SQLCipher) with the key in secure storage | Unencrypted database on shared backups |

Notes verified at authoring:

- AsyncStorage is not part of React Native core; use `@react-native-async-storage/async-storage` or, in Expo, `expo-sqlite/kv-store`.
- Expo SQLite (SDK 58) offers prepared statements, transactions, key-value `Storage`, and optional SQLCipher. SQLCipher is not available in Expo Go and requires a prebuild/rebuild.
- `PRAGMA key` is silently ignored if the binary lacks SQLCipher; check `PRAGMA cipher_version` first.

## Schema design for offline data

- Give every synced row a stable server ID **and** a local ID for rows created offline.
- Store `updated_at` (server time), a local `dirty` flag, a version/ETag, and a `deleted_at` tombstone.
- Index the columns you filter and sort by; offline lists typically sort by date and filter by status.
- Keep the outbox in its own table with foreign keys to the affected entity.
- Avoid storing derived values that can be recomputed; they drift.

## Migration order

A migration must run before any screen reads data, and must not lose queued writes:

1. **Back up first** (copy the database file) when the migration can fail.
2. **Read `user_version`** (SQLite `PRAGMA user_version`) and compare with the target.
3. **Migrate in a transaction** per version step: create new tables, copy, drop/rename, insert.
4. **Preserve the outbox** before rewriting entity tables; re-point foreign keys if IDs change.
5. **Set `user_version`** in the same transaction as the last step.
6. **Fail closed**: if migration throws, roll back and show a recovery path; never continue on a half-migrated schema.
7. **Never delete user data** to resolve a migration bug without explicit confirmation and a backup.

Test migrations on: a fresh install, an old database with queued writes, a database from two versions back, and an interrupted migration.

## Encryption at rest

- Encrypt the database, not individual fields, when most rows are sensitive.
- Keep the key in Keychain/Keystore, not beside the database.
- Exclude the database and caches from iCloud/Google backups if policy requires.
- Protect against screenshots on sensitive screens where the platform allows.
- Rotate keys with a migration, not an in-place overwrite.

## Eviction and growth

- Set a byte budget per cache (images, responses) and per offline store.
- Evict least-recently-used non-dirty rows first; never evict unsynced outbox rows.
- Provide a user-visible "free up space" or reset that preserves pending writes or warns.
- Monitor growth with a metric, not by waiting for a crash.

## Account isolation

- Include `account_id` in every cached row and query, or use a separate database file per account.
- Wipe or park on logout; cancel in-flight work first.
- Test A → logout → B → login and search B's UI for A's data.

## Verification

- `PRAGMA integrity_check` after migration.
- Row counts and outbox counts before and after.
- A kill during migration leaves the old version intact.
- Encrypted file is unreadable without the key.
- No plaintext PII in logs or backup directories.
