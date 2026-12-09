# Data migrations and backfills

## When to load this reference

Load when existing documents must change shape or value, when planning expand/contract, or when deciding what can be rolled back.

## Expand/contract, step by step

```
State 0: field `name` (TEXT), code reads name
State 1: add `title` (TEXT) + index; code writes name and title, reads title or name
State 2: backfill title = name for every document missing title
State 3: code reads title only; still writes name
State 4: code stops writing name; rebuild index without name
State 5: delete name from documents (optional)
```

Invariants:

- At every state, both the oldest and newest deployed reader work.
- Each step is independently deployable and reversible to the previous state.
- The backfill is idempotent: rerunning does not change already-migrated documents.

## Backfill properties

| Property | How |
|---|---|
| Idempotent | Check a marker or the target value before writing. |
| Resumable | Record the SCAN cursor or a per-document marker; restart safely. |
| Batched | `SCAN ... COUNT n`; never `KEYS`. |
| Throttled | Sleep or rate-limit; watch latency and memory. |
| Observable | Counters for seen, changed, skipped, failed; log key ids, not contents. |
| Reversible | Keep the old field until contract; never overwrite without a copy. |
| Concurrency-safe | Path-level writes or optimistic version checks, not whole-document read-modify-write. |
| Scoped | Exact prefix match; an ACL limited to that prefix. |

Pseudo-code:

```
cursor = load_checkpoint() or 0
while True:
    cursor, keys = redis.scan(cursor, match="catalog:product:*", count=500)
    for key in keys:
        if not needs_migration(key):
            skipped += 1; continue
        migrate_one(key)          # idempotent, path-level
        changed += 1
    save_checkpoint(cursor)
    throttle()
    if cursor == 0:
        break
```

## Python `om migrate-data`

Redis OM Python 1.2 includes a data-migration CLI alongside `om migrate`. The documented concepts are migration files with a transform, status tracking, dependency ordering and dry-run. Exact commands and file layout change between releases, so:

```bash
python -m om migrate-data --help
```

Read the installed help and the migrations documentation before writing a migration. Do not copy command syntax from a blog. The tool is convenient, but the properties above still apply: it can still clobber concurrent writes or run too fast.

## Concurrency

- **Dual-write first.** If new code writes both shapes, the backfill only touches old documents and never races the new writer.
- **Pause writers** during a short window if you cannot dual-write.
- **Optimistic concurrency:** compare a version field before writing; retry on mismatch.
- **JSON path writes** (`JSON.SET key $.title`) change one field and leave the rest.
- **Hash field writes** (`HSET key title ...`) are naturally field-level.

A whole-document read-modify-write is the main source of lost updates.

## Rehearsal

1. Restore a production-like copy or use staging with realistic volume.
2. Time the full run and each batch.
3. Watch `used_memory`, latency, slow log and index failures.
4. Kill it midway; restart and confirm resume.
5. Run the verification queries on old and new.
6. Run the rollback once.

## Rollback limits

| Change | Reversible? | How |
|---|---|---|
| Index-only rebuild | Usually | Rebuild the old definition or alias back. |
| Added field | Yes | Ignore or delete the new field. |
| Renamed field, old kept | Yes | Point reads back to old. |
| In-place overwrite | No, unless copied | Restore from backup. |
| Deleted field | No, unless backed up | Restore from backup. |
| `FT.DROPINDEX ... DD` | No | Restore from backup. |
| Expired TTL | No | Cannot be undone. |
| Contracted code | Needs the old artifact | Redeploy the previous release. |

Write the applicable rows into the plan and get approval for the irreversible ones.

## Verification

```bash
# coverage: documents still missing the new field
redis-cli --scan --pattern 'catalog:product:*' | wc -l
# spot-check a migrated and an unmigrated document
redis-cli JSON.GET <key> $
redis-cli TTL <key>
# index state
redis-cli FT.INFO product-idx
```

Compare a fixture query on the old and new index: the ids must match for fields that did not change, and the new field query must return exactly the migrated set.

## Failure handling

- Stop on error rate or latency threshold, not after the damage is done.
- Record the last good checkpoint.
- Decide forward-fix versus restore with the owner; do not rerun a destructive step blindly.
- Preserve evidence: `FT.INFO`, sample key ids, counts, logs without secrets.
