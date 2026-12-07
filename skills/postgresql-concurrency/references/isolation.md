# Isolation and anomalies

## When to load this reference

Load when choosing an isolation level, proving that a cross-row invariant survives concurrent writers, interpreting `could not serialize access due to concurrent update` or `40001`, or explaining why a row lock does not fix write skew. Load it before changing `default_transaction_isolation`.

## PostgreSQL isolation levels

| Level | Snapshot scope | Implementation |
|---|---|---|
| `READ COMMITTED` (default) | New snapshot per statement | Each statement sees rows committed before it started. |
| `REPEATABLE READ` | One snapshot for the transaction | PostgreSQL's snapshot isolation; a concurrent update to a row read earlier raises `40001`. |
| `SERIALIZABLE` | One snapshot plus predicate tracking | Serializable Snapshot Isolation (SSI); may abort transactions that would create a serialization anomaly. |

```sql
SHOW default_transaction_isolation;
SHOW transaction_isolation;

BEGIN ISOLATION LEVEL REPEATABLE READ;
-- work
COMMIT;

BEGIN ISOLATION LEVEL SERIALIZABLE;
-- work; expect 40001 under conflict
COMMIT;
```

`SET TRANSACTION ISOLATION LEVEL ...` must run before the first query in the transaction. The level is per transaction; a pooled connection can retain a session default, so use explicit `BEGIN` options or `SET LOCAL` where appropriate.

## Anomaly by isolation

| Anomaly | Read committed | Repeatable read | Serializable |
|---|---|---|---|
| Dirty read | Not possible | Not possible | Not possible |
| Nonrepeatable read | Possible | Prevented | Prevented |
| Phantom read | Possible | Prevented | Prevented |
| Lost update | Possible | Prevented by `40001` | Prevented |
| Read skew | Possible | Prevented | Prevented |
| Write skew | Possible | Possible | Prevented |
| Serialization anomaly | Possible | Possible | Prevented |

PostgreSQL never permits dirty reads, even at read committed. Its repeatable read also prevents phantoms, which is stronger than the SQL standard's minimum description; do not copy a MySQL or standard-SQL table into a PostgreSQL answer.

## The anomalies in concrete terms

### Lost update

Two transactions read the same value and each writes a value derived from it. The second overwrites the first without seeing it.

```sql
-- Both sessions read balance = 100, then each sets a value based on 100.
BEGIN;
SELECT balance FROM public.accounts WHERE id = 42;
UPDATE public.accounts SET balance = 90 WHERE id = 42;
COMMIT;
```

Read committed lets both commit; the last writer wins. Repeatable read makes the second `UPDATE` fail with `40001` because the row changed after its snapshot. A conditional update (`SET balance = balance - 10 WHERE balance >= 10`) avoids the read-modify-write race at any level.

### Write skew

Each transaction reads a set, checks a rule, and writes a different row. Neither write conflicts at the row level, so both commit and the rule is violated.

```sql
-- Rule: at least one doctor must be on call. Two doctors each go off call.
-- Session 1
BEGIN ISOLATION LEVEL REPEATABLE READ;
SELECT count(*) FROM public.on_call WHERE on_call = true;  -- sees 2
UPDATE public.on_call SET on_call = false WHERE doctor_id = 1;
COMMIT;

-- Session 2 concurrently
BEGIN ISOLATION LEVEL REPEATABLE READ;
SELECT count(*) FROM public.on_call WHERE on_call = true;  -- sees 2
UPDATE public.on_call SET on_call = false WHERE doctor_id = 2;
COMMIT;
```

Both commits leave zero on call. A row lock on each doctor's row does not help: the transactions touch different rows. Fixes:

- `SERIALIZABLE`, which detects the dangerous read-write dependency and aborts one transaction with `40001`;
- a conflict row that both transactions update, serializing them;
- a constraint that makes the state unrepresentable (for example, a partial unique index or an exclusion constraint when the rule can be expressed that way).

### Read skew and phantoms

Read skew is seeing a consistent-looking but mixed state across two reads. Repeatable read prevents it by using one snapshot. A phantom is a row that appears in a repeated predicate; PostgreSQL's repeatable read prevents it, but a query that aggregates over a changing set can still produce a business-level inconsistency that only serializable rules out.

## Serializable Snapshot Isolation

SSI tracks reads and writes to detect dangerous structures: a transaction read something another transaction wrote, forming a cycle that could not be serialized. It does not block reads and writes up front; it aborts a transaction at commit or during execution when the cycle is detected.

```sql
BEGIN ISOLATION LEVEL SERIALIZABLE;
SELECT ...;
UPDATE ...;
COMMIT;  -- may raise 40001
```

Consequences:

- `40001` is normal under contention, not a bug. Retry the whole transaction from the beginning.
- False positives are possible; SSI may abort a transaction that would have been safe. Retry rate is a design metric.
- Predicate locking has memory limits; a very large read set can increase false positives or abort rates.
- A `READ ONLY` transaction cannot create a serialization anomaly, but it can still be aborted if it participates in a dangerous structure.
- `READ ONLY DEFERRABLE` waits for a snapshot that is known safe, which is useful for long reports but can wait.

```sql
BEGIN ISOLATION LEVEL SERIALIZABLE READ ONLY DEFERRABLE;
-- long report
COMMIT;
```

Do not use serializable for every transaction by default. Use it where a cross-row invariant cannot be enforced by a constraint or a single conditional statement, and measure the retry rate.

## Read committed mechanics worth knowing

Under read committed, an `UPDATE` that finds a row concurrently updated re-evaluates the `WHERE` clause against the new version (EvalPlanQual). This can cause an update to affect a row that did not match at statement start, or to skip a row that no longer matches.

```sql
-- Conditional claim: safe under read committed because the predicate is rechecked.
UPDATE public.jobs
SET status = 'running', started_at = now()
WHERE id = (
  SELECT id FROM public.jobs
  WHERE status = 'pending'
  ORDER BY run_at
  LIMIT 1
  FOR UPDATE SKIP LOCKED
)
RETURNING id;
```

`SELECT ... FOR UPDATE` under read committed locks the latest committed version; under repeatable read, if the row changed since the snapshot, it raises `40001`.

## Retry shape

```text
attempt = 0
loop:
  try:
    BEGIN
    perform the whole unit of work with a fresh read
    COMMIT
    return success
  catch sqlstate in ('40001', '40P01'):
    ROLLBACK
    attempt += 1
    if attempt > cap: return conflict
    sleep(backoff(attempt) + jitter)
```

Rules:

- Retry the transaction, never a statement inside an aborted transaction.
- Re-read all state; do not reuse objects loaded before the abort.
- Make external effects idempotent or move them to an outbox committed with the transaction.
- Do not retry validation, authorization, unique-key misuse or an unknown commit outcome.
- Cap total elapsed time, not only attempts, and add jitter to avoid synchronized retries.

## Constraints as concurrency controls

| Rule | Mechanism |
|---|---|
| No duplicate booking for one slot | Unique or exclusion constraint on the slot and time range |
| One active record per owner | Partial unique index on `owner_id WHERE status = 'active'` |
| Balance cannot go negative | `CHECK (balance >= 0)` plus a conditional update |
| No overlapping ranges | Exclusion constraint with a range type and `btree_gist` |
| At least one on-call doctor | Constraint is hard to express; serialize or use a conflict row |

A deferrable constraint moves the check to commit but does not remove the need to handle a concurrent conflict; it changes when the failure appears. Prefer immediate constraints unless a multi-statement load genuinely needs deferral. Mechanism selection is this skill's; constraint and index DDL belongs to `postgresql-schema`.

## Sources

- PostgreSQL 19, *Transaction Isolation* (released 2026-11-19), accessed 2026-12-07: https://www.postgresql.org/docs/19/transaction-iso.html
- PostgreSQL 19, *Concurrency Control*, accessed 2026-12-07: https://www.postgresql.org/docs/19/mvcc.html
- PostgreSQL 19, *SET TRANSACTION*, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-set-transaction.html
- PostgreSQL 19, *BEGIN*, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-begin.html
- PostgreSQL 19, *Appendix A: PostgreSQL Error Codes*, accessed 2026-12-07: https://www.postgresql.org/docs/19/errcodes-appendix.html
- PostgreSQL 19, *CREATE TABLE* — constraints, accessed 2026-12-07: https://www.postgresql.org/docs/19/sql-createtable.html
- PostgreSQL 19, *Indexes* — unique and exclusion constraints, accessed 2026-12-07: https://www.postgresql.org/docs/19/indexes.html
