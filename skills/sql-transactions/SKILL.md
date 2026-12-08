---
name: sql-transactions
description: "Use when concurrent SQL work must preserve an invariant: understanding ACID, choosing an isolation level, recognizing dirty read, non-repeatable read, phantom, lost update and write skew, using SELECT ... FOR UPDATE and other lock modes, ordering locks to avoid deadlocks, scoping savepoints, and designing an idempotent retry for serialization failures and deadlocks. Portable semantics first, then the engine-specific differences that change the answer."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: sql
  category: languages
  kind: capability
---

# SQL transactions

## Purpose and activation

Own correctness under concurrency at the SQL level: where a transaction begins and ends, which isolation level and locks protect an invariant, which anomaly can still slip through, and how a failed transaction is retried without duplicating effects. The outcome is a transaction and retry contract that holds under real interleavings, not just on a quiet database.

Activate when:

- two sessions can read the same row and both write, corrupting a counter or balance;
- a rule spans several rows, so a single-row lock is not enough;
- deadlocks or serialization failures appear under load;
- an isolation level must be chosen or its guarantees explained;
- `SELECT ... FOR UPDATE`, `SKIP LOCKED`, key-share locks or savepoints are being considered;
- a retry policy is missing or retries duplicate charges, emails or orders;
- a transaction holds locks too long, or a batch job locks a table.

Do not activate for a slow query without contention (that is `sql-queries`), for schema design (`database-modeling`), or for backup and replication (`database-reliability` / engine operations).

## When not to use

- **Query logic, joins, windows**: `sql-queries`.
- **Injection, roles, migration DDL**: `sql-safety`.
- **Cross-service delivery, sagas, exactly-once**: `message-queues` and `backend-resilience`.
- **ORM session scope and unit of work**: `backend-data-access` and the ORM skill.
- **Engine lock internals and monitoring**: `postgresql-concurrency`, `mysql-performance`, `sqlite-concurrency`.
- **Durability, replication, failover**: `database-reliability` and engine operations.
- **The general cross-engine method for invariants**: `database-transactions` (this skill is its SQL-specific companion).

## Project discovery

| Area | Evidence to collect |
|---|---|
| Engine, version, driver | Server version, driver, connection pooler, primary/replica. |
| Defaults | Default isolation level, autocommit, lock wait and statement timeouts, idle-in-transaction timeout. |
| Invariant | The condition that must never be false, e.g. "balance never negative", "ledger sums to balance". |
| Code path | Where the transaction opens and commits, ORM session scope, explicit isolation, lock modes, retries. |
| Contention | Current lock waits, blocking chains, deadlock count, long/idle transactions. |
| Workload | Read/write mix, hot rows, transaction duration, batch jobs, queue claim rate. |
| Retry | Which errors are retried, attempts, backoff, idempotency, what the user sees. |
| Acceptance | A concurrent test that fails before the change and passes after, plus wait/retry bounds. |

Engine defaults must be verified, never assumed:

- PostgreSQL defaults to read committed; repeatable read is snapshot isolation; serializable uses SSI and can abort with `40001`.
- MySQL InnoDB defaults to repeatable read and uses next-key locks; read committed disables gap locking for many searches.
- SQLite allows one writer; WAL gives readers a snapshot while a writer proceeds; contention surfaces as `SQLITE_BUSY`.
- Standard SQL defines four levels, but implementations differ in which anomalies they actually prevent.

## Workflow

1. **Name the invariant and the concurrent operations.** "stock never negative" under two decrements.
2. **Write the breaking interleaving.** Two histories with explicit read and write points; if you cannot write it, you cannot test the fix.
3. **Discover engine, version and defaults.** Record isolation, autocommit, timeouts and topology.
4. **Map the current code path.** Transaction boundaries, session scope, retries, replicas, side effects.
5. **Choose the weakest sufficient mechanism** (see `references/locking.md`): atomic single statement, then conditional update, then row lock, then serializable, then advisory/conflict row. Prefer a constraint when it can express the rule.
6. **Set lock order and timeouts.** One global order for multi-row updates; `lock_timeout`, `statement_timeout`, idle-in-transaction limit.
7. **Design the retry contract.** Retryable codes, max attempts, backoff with jitter, idempotency, terminal behavior.
8. **Make side effects idempotent.** Idempotency key, unique record, or outbox committed with the data; never send email or charge before commit.
9. **Test the interleaving** with two or more real sessions and barriers; assert final state and that the loser retried or failed cleanly.
10. **Observe in staging.** Lock waits, deadlocks, serialization failures, transaction age.
11. **Report** boundary, isolation, locks, retry policy, evidence and residual risk. Return changes; the user applies them.

## Correctness, security and operations

### Correctness

- A row lock does not prevent write skew; if the rule spans rows, use serializable, a conflict row or a constraint.
- A retried transaction starts from a fresh read; never reuse entities loaded before an abort.
- A unique violation is a normal concurrency outcome; translate it into a domain response.
- Deferred constraints change when the error appears, not whether a conflict occurs.
- One invariant, one enforcement point, backed by something the database honors.

### Security

- Do not grant broad or superuser rights to clear locks; terminating another session is privileged and destructive.
- Lock and query monitoring exposes SQL text, roles and identifiers; restrict access and redact.
- An advisory lock is not authorization; anyone who can call the function can take it.
- Row-level security interacts with locking and job claiming; verify a worker cannot claim another tenant's rows.
- Keep credentials and connection strings out of logs and reports.

### Performance

- Short transactions are the primary concurrency control; move network calls and think-time outside.
- Lock the fewest rows: an unindexed `FOR UPDATE` predicate can lock much of a table.
- Serializable and row locks reduce concurrency by design; measure wait time and retry rate before widening.
- Cap retries with jitter so a contention spike does not become a retry storm.
- A long report holds a snapshot and can block vacuum or purge; run on a replica or with a timeout.

### Operations

- Set timeouts below the client timeout; use `SET LOCAL` so a setting does not leak through a pooler.
- Monitor lock waits, deadlocks, serialization failures, retry rate and the oldest active transaction.
- Any session termination, forced rollback or lock intervention needs approval, a named target and a blast-radius statement.
- Changes to isolation, lock mode or retry policy are proposed and tested; the user applies them.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Check-then-act race | Duplicate rows or negative stock | Add a constraint, handle the violation, clean duplicates |
| Lost update | Two read-modify-writes overwrite | Atomic update, version check or row lock |
| Write skew | Both commit, cross-row rule broken | Serializable, conflict row or constraint; concurrent test |
| Retrying non-idempotent work | Two charges or emails | Idempotency key, unique record, outbox; verify commit status |
| Catching all errors as retryable | Permanent errors loop | Classify explicitly; surface terminal failures |
| Long/idle transaction | Locks and snapshot held | Timeouts; fix boundary; release connection |
| Inconsistent lock order | Deadlocks | Standardize order or one statement; retry deadlock |
| Isolation assumption mismatch | Works on one engine, fails on another | Read that engine's semantics; test on it |
| Unbounded retries | Retry storm | Cap attempts/elapsed time; jitter; shed load |
| Side effect before commit | Email sent then rollback | Outbox or after-commit |
| Destructive retry | Partial batch re-run | Checkpoint; idempotent batch |

Recovery: stop the harmful transaction, preserve lock/wait evidence, identify the blocker chain, fix the boundary or order. Do not terminate sessions as a first response.

## Verification and completion criteria

Complete when:

- the invariant and the breaking interleaving are written;
- engine, version, isolation, lock modes and timeouts are recorded;
- the mechanism is the weakest sufficient one, with a reason;
- retryable errors are classified, attempts and time capped, and the body is idempotent;
- side effects are after commit or in an outbox with a unique key;
- a multi-session harness demonstrates the fix and fails on the old code;
- a forced serialization failure and a deadlock retry without duplicating effects;
- lock scope is bounded by an indexed predicate; no test session is left idle in transaction;
- residual race, engine uncertainty or unmeasured risk is stated;
- no test, benchmark or intervention is reported as run unless it was.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `sql` | The task spans the language or needs routing | Family entry |
| `sql-queries` | The statement's shape or plan is the cause | Query construction |
| `sql-safety` | The write path takes input or uses a privileged role | Injection and privilege |
| `database-transactions` | The invariant spans services or the engine is undecided | Cross-engine method |
| `database-modeling` | A constraint could make the race impossible | Schema invariants |
| `database-performance` | Lock waits versus plan cost must be separated | Query and index evidence |
| `database-reliability` | Commit durability under replication matters | Durability |
| `postgresql-concurrency` | Target is PostgreSQL | PG isolation and locking |
| `mysql-performance` | Target is MySQL | InnoDB locks and monitoring |
| `sqlite-concurrency` | Target is SQLite | WAL and busy handling |
| `backend-resilience` | Retry budget spans HTTP, jobs and DB | End-to-end policy |
| `orm-patterns` | Session scope or unit of work is the question | Persistence seam |

## External recommendations

None. `catalog/external-skills.yaml` has no verified entry that applies to SQL transaction design, and no external skill is required or bundled. First-party fallback is this skill, `database-transactions`, the matching engine concurrency skill and the official documentation below.

## Sources

- ISO/IEC 9075-2:2023, *SQL Foundation*, 6th edition (2023-06; Cor 1:2026), accessed 2026-12-08: https://www.iso.org/standard/76584.html
- PostgreSQL 19.0, *Transaction Isolation* (released 2026-11-19), accessed 2026-12-08: https://www.postgresql.org/docs/current/transaction-iso.html
- PostgreSQL 19.0, *SELECT* (locking clause), accessed 2026-12-08: https://www.postgresql.org/docs/current/sql-select.html
- MySQL 8.4 Reference Manual, *InnoDB Locking* (8.4 LTS), accessed 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html
- SQLite, *Transactions* (updated 2026-02-18), accessed 2026-12-08: https://sqlite.org/lang_transaction.html

## Reference map

- [Isolation and anomalies](references/isolation-anomalies.md): load when choosing a level or proving an anomaly is prevented.
- [Locking](references/locking.md): load for `FOR UPDATE`, key-share, `SKIP LOCKED`, advisory locks, order and timeouts.
- [Savepoints and retries](references/savepoints-retries.md): load for partial rollback, error classification and backoff.
- [Failure modes](references/failure-modes.md): load when diagnosing deadlocks, write skew, duplicate effects or recovery.
- [Sources](references/sources.md): load when checking versions and URLs.
