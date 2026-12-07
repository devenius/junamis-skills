# Backfills

Use when existing rows must be written, transformed, deduplicated or normalized. A backfill is a data migration: it needs its own batching, checkpointing, idempotency and verification. Keep it out of the schema DDL migration on any table large enough to matter.

## Design before writing

State:

- **Source and target**: column or table, transformation rule, authority during the transition.
- **Volume**: row count, bytes touched, expected duration at the chosen batch size.
- **Concurrency**: writes arriving during the backfill, and how they are handled.
- **Batch key**: a stable, indexed key for keyset pagination (usually the primary key).
- **Checkpoint**: where progress is recorded so a restart resumes rather than repeats.
- **Throttle**: rows or time per batch, sleep between batches, maximum replication lag.
- **Abort**: the lag, lock-wait or error threshold that stops the job.
- **Verification**: counts, checksums or sampled equality that prove completion.

## Batching

Use keyset pagination, not `OFFSET`:

```
last_key = checkpoint or minimum key
loop:
  rows = SELECT ... WHERE key > last_key ORDER BY key LIMIT batch_size
  if rows empty: done
  transform and write rows in one short transaction
  last_key = max(key in rows)
  save checkpoint(last_key) in the same transaction
  sleep(throttle)
```

Why keyset:

- `OFFSET` scans and discards more rows as it advances; cost grows with progress.
- Keyset uses the index and has stable cost per batch.
- A stable key makes resume exact and retries safe.

Choose the batch by time as well as rows. A batch that takes 50 ms in rehearsal may take seconds on a busy primary. Measure and adjust.

## Idempotency and resume

- Write with a condition that makes a repeated application harmless: `WHERE new_column IS NULL`, a version/updated-at guard, or an upsert with the same computed value.
- Store the checkpoint transactionally with the batch write, so progress and data cannot disagree.
- Make the transformation deterministic for a given row; avoid `now()` or random values unless stored once.
- If concurrent writes can change the source row, either capture a stable snapshot, re-read the row in the batch, or define precedence (application write wins, backfill fills only nulls).
- On restart, verify the last checkpointed key still exists and re-run the last batch if uncertain. Duplicate-safe writes make this cheap.

## Throttling and load control

- Sleep between batches; do not run a tight loop against a primary serving traffic.
- Watch replication lag, disk/WAL or binlog growth, lock waits, CPU and IO. Pause when a threshold is hit; resume from the checkpoint.
- Reduce batch size before increasing sleep if each batch is individually heavy.
- Run during lower traffic when the workload is write-heavy, but do not rely on a quiet window for correctness.
- Avoid long transactions: one batch, one commit. Long snapshots bloat storage and delay cleanup.

## Handling concurrent writes

During expand/contract, old and new code may both write:

- **Dual-write**: both old and new columns are written by the application; the backfill only fills historical rows. Preferred when the transformation is cheap.
- **Trigger or generated value**: the database maintains the new value. Check the write and replication cost; triggers can surprise.
- **Backfill owns nulls only**: application writes take precedence; the backfill skips non-null rows. Simple, but a write with the old value only can leave the new value stale. Define the fallback read.
- **Change data capture**: stream changes to the new structure. More moving parts; justify it.

Whichever you choose, the read path must be correct before, during and after the backfill.

## Duplicates and normalization

For deduplication:

1. Identify duplicates by the real business key, not by casing or whitespace variants unless normalized first.
2. Choose the surviving row deterministically and record the mapping.
3. Repoint references in batches, then remove duplicates.
4. Add the unique constraint only after verification.
5. Keep a reversible mapping until the change is accepted.

Do not delete rows until references are repointed and the mapping is verified.

## Verification

At minimum:

- Source and target row counts reconcile, accounting for rows intentionally skipped.
- No unexpected nulls in required columns.
- `EXCEPT`/`MINUS` or a join finds no rows where old and new differ for transformed rows.
- A random sample is compared field by field, including edge cases: empty string, zero, negative, unicode, time zones, very long values.
- Constraint validation passes on the full set.
- The application reads correct values for rows written before, during and after the backfill.
- Replication lag returned to baseline and stayed there.

Record the queries and observed results. Do not report "backfill complete" from a script exit code alone.

## Failure and recovery

- **Batch fails mid-run**: fix the cause, resume from the checkpoint; idempotent writes absorb the partial batch.
- **Lag exceeds threshold**: pause, wait for catch-up, reduce batch size/time, resume.
- **Duplicate or corrupt transform**: stop, preserve the checkpoint and a sample, correct the rule, and re-run affected ranges by widening the predicate rather than resetting everything.
- **Concurrent write conflict**: define precedence and reconcile; do not let the backfill overwrite a newer application write silently.
- **No rollback**: a backfill that overwrote data in place needs a backup or an exported before-image. State the loss if neither exists.

If the job cannot be run safely with the available access, report `blocked` with the missing environment, data or permissions.
