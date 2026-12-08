# Locks and backfills

Schema changes and data movement have different risk profiles. Do them in
separate steps and measure both.

## Lock risk

Most DDL takes a metadata lock, and many operations take a stronger lock for
part of their duration. A strong lock queued behind a long query blocks every
later request on that table.

Questions to answer on a production-like copy:

1. What lock does this statement take, and for how long?
2. Does it rewrite the table or scan it?
3. Can it wait behind another transaction, and can later traffic queue behind it?
4. Is there a lock timeout and an abort path?

Mitigations, engine-dependent:

- set a short lock timeout and retry in a quiet window;
- build indexes concurrently where the engine supports it (and outside a
  transaction where required);
- split into several small statements;
- add constraints in a validated second step where supported;
- use online-schema-change tooling only with a reviewed dry run.

Engine notes to verify in the engine skill:

- PostgreSQL has transactional DDL, but locks still block traffic; some
  operations cannot run in a transaction.
- MySQL performs implicit commits around DDL and has its own online-DDL
  behavior; not every `ALTER` is in-place.
- SQLite has limited `ALTER`; many changes require a table rebuild, and
  `PRAGMA foreign_keys`/legacy alter behavior matter.

Do not present one engine's capability as universal.

## Backfills

A backfill is a data migration, not DDL. Requirements:

- **Batched**: by primary key range, small enough to keep locks short.
- **Idempotent**: re-running a batch produces the same result (`UPDATE ... WHERE
  new_col IS NULL AND id BETWEEN ...`).
- **Resumable**: store the last processed key so a failure resumes.
- **Throttled**: sleep between batches; watch replication lag and latency.
- **Separated**: not inside the DDL transaction.
- **Observable**: rows processed, rate, errors, remaining.
- **Bounded**: an abort threshold and a stop switch.

Sketch:

```text
last = load_checkpoint()
while True:
    rows = select ids from target where id > last and needs_backfill order by id limit N
    if not rows: break
    update target set new = transform(old) where id in (rows) and new is null
    last = max(rows)
    save_checkpoint(last)
    sleep(delay)
```

In an ORM, prefer a bulk update or raw parameterized SQL over hydrating every
entity: entity-level backfills are slow and can trigger hooks and N+1.

## Verification

- Row counts: eligible, processed, remaining.
- A checksum or sample comparison of old versus new representation.
- Constraints pass after the backfill.
- Lag and latency stayed under threshold.
- Re-running the backfill changes nothing (idempotence).

## Destructive DDL

Dropping or renaming a column or table is irreversible for the data. Before it:

1. Search all code, jobs, reports and other services for references.
2. Confirm the compatibility window has closed.
3. Take and verify a backup.
4. Get explicit approval with a data-loss classification.
5. Prefer a later release for the drop.

## Migration job discipline

- One job, with a database advisory lock or the deploy system's lock.
- Ordered before the app that needs it, after the app that no longer needs the
  old shape for contract steps.
- Monitored for duration, lock waits and errors.
- With a documented abort and forward-fix.
