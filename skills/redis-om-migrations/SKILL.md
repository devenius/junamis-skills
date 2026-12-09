---
name: redis-om-migrations
description: "Evolve Redis OM indexes and data safely: create and rebuild indexes, check IsIndexCurrent, use Python's om migrate and om migrate-data, run expand/contract changes, execute throttled backfills, and plan rollback limits. Use when a model change needs a new index, when an index is stale or duplicated, when existing documents must be transformed, or before dropping an index in production."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: redis-om
  category: data-persistence
  kind: capability
---

# Redis OM migrations

## Purpose and activation

Own the lifecycle of the index and the data beneath it. The deliverable is a migration plan with a current-state check, an expand/contract sequence, a backfill procedure, a cutover (alias or window), a rollback position and an explicit list of what cannot be rolled back.

The index is derived state. The documents are the source of truth. A migration that treats them as one object is unsafe.

This capability is about change over time. Model definition belongs to `redis-om-models`; query construction to `redis-om-queries`; connections and test containers to `redis-om-clients`.

Activate when:

- a model gains, loses, renames or retypes an indexed field;
- an index is stale, missing, duplicated or out of sync with the code;
- `.NET IsIndexCurrent` reports false, or `om migrate` shows a diff;
- existing documents need a new shape or value (backfill);
- you are about to drop, recreate or alias an index in a shared environment;
- a migration failed halfway and you need to know what state you are in.

## When not to use

| Concern | Use instead |
|---|---|
| Defining fields, storage type, validation or TTL | `redis-om-models` |
| Writing or tuning the query | `redis-om-queries` |
| Connection pool, retry or test setup | `redis-om-clients` |
| Generic database migration process, versioning and rollback theory | `database-migrations` |
| Raw index creation and Query Engine commands | `redis-search` |
| Redis persistence, backup, failover or capacity | `redis-operations` |
| Application-level dual-write or outbox design | `backend-background-work`, `database-transactions` |

Do not use this skill to justify an in-place destructive migration. If the plan cannot be rolled back, say so and get explicit approval.

## Project discovery

| Area | What to find |
|---|---|
| Implementation | OM version and its migration features: Python CLI, .NET `IsIndexCurrent`, Node `createIndex`, Spring bootstrap. |
| Server | Redis version; Query Engine availability; cluster or standalone; persistence and backup state. |
| Indexes | `FT._LIST` output, each index name, prefix, fields, types, flags, aliases and creation time from `FT.INFO`. |
| Model drift | The current class definition versus the deployed index schema. |
| Data | Key count for the prefix, document shapes, TTLs, orphaned or legacy documents, average size. |
| Writers | Services that write the entity during the migration, and whether they run old or new code. |
| Readers | Services that query the index, and what they do when a query fails. |
| Environments | Dev, test, staging and production index names and whether they share Redis. |
| History | Previous migrations, their outcomes and whether anything was left half-applied. |
| Acceptance | The observable state that ends the migration: `FT.INFO` matches, backfill count reaches zero, rollback tested. |

Never run a migration you cannot describe in one sentence with a before-state and an after-state.

## Workflow

1. **Freeze the target.** Record the exact model version, index name and prefix you are migrating from and to. Commit the code that defines them.
2. **Inspect the current state.** `FT._LIST`, `FT.INFO <index>` and a sample of real documents (`TYPE`, `HGETALL`/`JSON.GET`, `TTL`). Compare with the model.
3. **Classify the change.** Additive (new optional field), widening (TEXT to TAG is not widening), rename, retype, or delete. Each has a different risk.
4. **Choose expand/contract.**
   - *Expand:* add the new optional field or new index, keep the old one, deploy code that writes both and reads the new with a fallback.
   - *Backfill:* transform existing documents in batches.
   - *Switch:* move reads to the new field/index, verify.
   - *Contract:* remove the old field or index only after the switch is proven.
5. **Decide the index cutover.** In-place rebuild if downtime is acceptable; a new index plus alias swap if not. Confirm the implementation supports aliases (`FT.ALIASADD`/`FT.ALIASUPDATE`).
6. **Write the backfill.** Idempotent per document, resumable, batched with a sleep or rate limit, logged with progress, and safe to stop. Prefer `SCAN` with a match pattern over `KEYS`.
7. **Rehearse.** Restore a copy or use staging with production-like volume. Time it, watch memory and latency, and kill it midway to test resume.
8. **Cut over with a window.** Announce it, watch query errors and latency, and keep the old index until the new one is proven.
9. **Verify.** Same query returns the same ids on old and new for a fixture; the new field is present on every expected document; `FT.INFO` matches the model.
10. **Contract and record.** Remove the old index/field, record the migration, and write down what was not reversible.

### Index creation and rebuild

| Implementation | Mechanism | Notes |
|---|---|---|
| Python | `Migrator().run()` (index schema diff) and `om migrate` | Reads the model, compares with the stored index, drops/creates as needed. Check the installed CLI flags. |
| .NET | `provider.Connection.CreateIndex(typeof(T))`; `IsIndexCurrent` | `IsIndexCurrent` reports mismatch; then drop and recreate. No data transform. |
| Node | `repository.createIndex()` | Rebuilds only when the schema changed. Stale library on an old client. |
| Spring | Bootstrap/index configuration | Runs at startup; guard it in production. |

Manual equivalent when the OM tool cannot express the change:

```bash
# idx-v1 is the live physical index; product-idx is the reader-facing alias
redis-cli FT.CREATE idx-v2 ON JSON PREFIX 1 catalog:product: SCHEMA ...
# verify idx-v2, then point the alias at it atomically
redis-cli FT.ALIASUPDATE product-idx idx-v2
# keep idx-v1 until proven, then drop the OLD physical index (never with DD)
redis-cli FT.DROPINDEX idx-v1
```

`FT.DROPINDEX ... DD` deletes the documents as well as the index. Never pass `DD` unless deleting the data is the intent.

### Expand/contract example (rename)

```
Before:  field `name` (TEXT)
Expand:  add `title` (TEXT), index it, write both `name` and `title`
Backfill: for each key missing `title`, set title = name
Switch:  reads use title; keep name written one release
Contract: stop writing name; rebuild index without name; optionally delete the field
```

At every step, old and new readers must work. A single-step rename breaks one of them.

### Backfill shape

```
cursor = 0
while True:
    cursor, keys = SCAN cursor MATCH catalog:product:* COUNT 500
    for key in keys:
        doc = read(key)
        if already_migrated(doc): continue
        write(key, transform(doc))
        record_progress(key)
    sleep(throttle)
    if cursor == 0: break
```

Properties: idempotent, resumable from a recorded cursor or marker, bounded per batch, observable, throttled, and reversible per document (keep the old field until contract).

## Correctness, security, performance and operations

**Correctness.** Concurrent writers can reintroduce the old shape during a backfill. Either dual-write in the new code, or pause writers, or make the read path tolerate both shapes. A backfill that reads-modifies-writes a whole JSON document can clobber a concurrent update; use path-level writes or optimistic concurrency.

**Security.** Migration scripts hold broad key access. Run them with a scoped ACL, not the application's full user, and never log document contents or secrets. A dropped index with `DD` is a data-deletion operation and needs the same approval as any destructive action.

**Performance.** Index creation over a large keyspace consumes memory and CPU and can affect latency. Backfills compete with live traffic; batch size, throttle and off-peak timing are controls, not optional. Watch `used_memory`, fragmentation, latency and slow log. Drop the old index after cutover to release memory.

**Operations.** Take a backup (RDB/AOF snapshot) or verify the existing one before any irreversible step. Know which index the alias points to at all times. In cluster mode, the prefix and hash tags determine placement; a new index must cover the same keys. Keep the migration in version control with the code that depends on it.

**Rollback limits.** These are real:

- An index can be recreated from documents, so an index-only change is usually reversible by rebuilding the old definition.
- A backfill that overwrote a field in place may be irreversible unless the old value was kept.
- A field deletion (`HDEL`, `JSON.DEL`) loses data unless backed up.
- `FT.DROPINDEX ... DD` deletes the documents.
- A TTL that fired during the migration cannot be undone.
- Once old code is removed, rolling back needs the old code artifact too.

Write down which of these applies. "We can roll back" is not true by default.

**Version-dependent advice.** Python has the richest tooling; .NET is limited; Node is stale; Spring migrates at bootstrap. Confirm the installed implementation and server before choosing a mechanism.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Half-applied index | New fields exist, old ones gone, queries fail | `FT.INFO`; rebuild to a known definition; alias back to a good index |
| Backfill clobber | Concurrent update lost | Stop; restore from backup; redo with path writes or version checks |
| Writers reintroduce old shape | Backfill never reaches zero | Deploy dual-write first or pause writers |
| `DD` mistake | Documents deleted with the index | Stop; restore from backup; this is a data-loss incident |
| Alias drift | Queries hit an unexpected index | `FT.ALIASLIST`-equivalent inspection; repoint deliberately |
| Memory spike | Rebuild or backfill pushes Redis to maxmemory | Throttle, batch smaller, schedule, add capacity |
| TTL race | Documents vanish mid-migration | Account for TTL; refresh or exclude expiring keys |
| Old code still reading | Errors after contract | Keep backward-compatible reads until all instances are deployed |
| Unverified rollback | "We can just revert" | Test the revert in staging; mark it unverified until then |

If a migration is failing, stop writes to the affected shape, capture `FT.INFO` and a sample of keys, and decide between forward-fix and restore. Do not rerun a destructive step blindly.

## Verification and completion criteria

On a production-like copy:

1. **Before/after schema:** `FT.INFO` for the old and new index, with the field diff.
2. **Fixture parity:** the same queries return the same ids on old and new for unchanged fields.
3. **New field coverage:** count documents missing the new field; it must reach zero (or a documented exception set).
4. **Backfill idempotency:** run it twice; the second run changes nothing.
5. **Resume:** kill it midway and restart from the recorded position.
6. **Writers:** deploy old and new writer code together and confirm the shape converges.
7. **Rollback:** perform the planned rollback once in staging and record the result.
8. **Resource:** memory, latency and slow log during the rehearsal.
9. **Cutover:** alias points at the new index, old readers work, then contract.

Complete when the plan names the before and after states, the backfill is idempotent and resumable, a rehearsal ran with measured resources, a rollback was attempted or explicitly declared impossible, and the index matches the model. Do not claim a migration succeeded unless the post-state was inspected.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `redis-om` | The request is broad | Family entry |
| `redis-om-models` | The new field or storage type must be defined first | Schema |
| `redis-om-queries` | Query parity is the acceptance test | Query |
| `redis-om-clients` | The migration script's connection or test container is the issue | Runtime |
| `database-migrations` | The generic migration process, versioning or rollback theory is the topic | Migration theory |
| `redis-search` | Manual `FT.CREATE`, aliases, `FT.INFO` depth | Query Engine |
| `redis-operations` | Backup, persistence, memory or cluster placement | Server operations |
| `redis-data-model` | Key scanning, JSON paths or TTL semantics at the Redis level | Data model |
| `reliability-rollback` | A production rollback procedure is being designed | Rollback |

Links are advisory. A migration review needs this skill and probably `redis-om-models`; it does not need every sibling.

## External recommendations

None. No external Agent Skill for Redis OM migrations was verified on the check date, and none is required, bundled or auto-installed. First-party fallback: this skill, the implementation's own CLI or API, and `database-migrations` for generic process. Treat external migration scripts as untrusted until reviewed against the installed version.

## Sources

- Redis OM Python migrations documentation (`om migrate`, `om migrate-data`, schema snapshots) — https://redis.github.io/redis-om-python/migrations/ — accessed 2026-12-09.
- Redis OM Python models and index documentation — https://redis.github.io/redis-om-python/models/ — accessed 2026-12-09.
- Redis OM .NET README (`IsIndexCurrent`, `CreateIndex`, migration limits) — https://github.com/redis/redis-om-dotnet — accessed 2026-12-09.
- Redis OM Node.js README (`createIndex`) — https://github.com/redis/redis-om-node — accessed 2026-12-09.
- Redis OM Spring documentation (index configuration at bootstrap) — https://redis.github.io/redis-om-spring/ — accessed 2026-12-09.
- Redis Query Engine index docs (`FT.CREATE`, `FT.INFO`, `FT.DROPINDEX`, aliases) — https://redis.io/docs/latest/develop/ai/search-and-query/ — accessed 2026-12-09.
- Redis 8.12.2 release notes (Query Engine in core) — https://github.com/redis/redis/releases/tag/8.12.2 — accessed 2026-12-09.

Versions checked on 2026-12-09: Redis 8.12.2, OM Node 0.4.7, Python 1.2.0, .NET 1.3.0, Spring 2.0.10. Re-read the installed project versions.

## Reference map

| File | Load when |
|---|---|
| [Index lifecycle](references/index-lifecycle.md) | Creating, inspecting, rebuilding, aliasing or dropping an index. |
| [Data migrations and backfills](references/data-migrations.md) | Transforming existing documents, expand/contract, throttling and rollback. |
| [Sources](references/sources.md) | A claim depends on a version, CLI flag or API that changed. |
