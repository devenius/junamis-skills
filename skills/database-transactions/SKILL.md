---
name: database-transactions
description: "Use when concurrent database work must preserve an invariant: defining transaction boundaries, choosing an isolation level, preventing lost updates and write skew, selecting row or advisory locks, classifying and bounding retries, handling unique races and upserts, moving side effects to an outbox, and proving the fix with a concurrent test."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: database
  category: data-persistence
  kind: capability
---

# Database transactions

## Purpose and activation

Own correctness under concurrency: where a transaction begins and ends, which isolation level and locks protect each invariant, how anomalies are prevented, and which errors are retried with what policy. The outcome is a transaction boundary and retry contract that holds under real concurrent interleavings.

Activate when:

- two requests can both read the same stock or balance and both write;
- a rule spans rows, so a row lock alone does not protect it;
- deadlocks or lock-wait timeouts appear under load;
- serialization failures are logged and retry policy is undefined;
- a retry can duplicate a charge, email or external effect;
- an upsert or "check then insert" races;
- a transaction holds locks or a snapshot for too long;
- a concurrent test is needed to prove an invariant.

Do not activate for a slow query without contention, schema design, or backup and failover.

## When not to use

| Concern | Use instead |
|---|---|
| A missing index or bad plan causes the latency | `database-performance` |
| Keys, constraints or nullability need redesign | `database-modeling` |
| The rollout of a constraint or backfill needs sequencing | `database-migrations` |
| Backup, restore, replication or failover semantics | `database-reliability` |
| Roles, grants or row-level security | `database-security` |
| Cross-service delivery, sagas and exactly-once design | `message-queues` (planned) and `backend-resilience` |
| HTTP timeouts, circuit breakers or request-level retries | `backend-resilience` |
| ORM session scope and unit-of-work mechanics | `backend-data-access` and the detected ORM skill |
| Engine-specific lock internals | `postgresql-concurrency`; `mysql-performance`, `sqlite-concurrency`, `mongodb-operations` (planned) |

## Project discovery

Record evidence before choosing a mechanism. The invariant, not the symptom, drives the design.

| Area | Evidence to collect |
|---|---|
| Engine, driver, topology | Server and driver version, primary/replica, sharded or single-node, managed limits. |
| Defaults | Isolation default, autocommit, lock-wait and statement timeouts, idle-in-transaction timeout, driver retry behavior. |
| Invariant | The condition that must never be false, and the two histories that could break it. |
| Code path | Where the transaction opens and commits, ORM session scope, isolation, lock modes, retries and side effects. |
| Current contention | Active sessions, wait events, blocking chains, deadlock logs, long or idle transactions. |
| Workload | Read/write ratio, hot rows, transaction duration, batch jobs, queue claim rate. |
| Acceptance | A concurrent test that fails today and passes after the change, plus bounds on wait and retries. |

Engine defaults to verify, never assume:

- PostgreSQL defaults to read committed; repeatable read is snapshot isolation; serializable uses SSI and can abort with `40001`.
- MySQL InnoDB defaults to repeatable read and uses next-key locking; read committed disables gap locking for many searches.
- SQLite allows one writer; WAL gives readers a snapshot while a writer proceeds; `SQLITE_BUSY` is the contention signal.
- MongoDB multi-document transactions require a replica set or sharded cluster; standalone servers do not support them.

## Workflow

1. **Name the invariant and the concurrent operations.** Example: "stock never goes negative" under two decrements; "the ledger sums to the balance" under concurrent transfers.
2. **Write the breaking interleaving.** Two explicit histories with the read and write points. If you cannot write it, you cannot test the fix.
3. **Discover the engine, version and defaults.** Record isolation, autocommit, timeouts, driver retry behavior and topology.
4. **Map the current code path.** Find transaction boundaries, ORM session scope, retries, caches, replicas and side effects inside the transaction.
5. **Choose the weakest sufficient mechanism.** Atomic single statement, then conditional update, then row lock, then serializable, then advisory lock or conflict row. Prefer a constraint where it can express the rule.
6. **Set lock order and timeouts.** Define a global order for multi-row updates. Set `lock_timeout`, `statement_timeout` and idle-in-transaction limits so a stuck transaction fails fast.
7. **Design the retry contract.** List retryable codes, max attempts, backoff with jitter, idempotency mechanism and what the caller sees on exhaustion. Retry the whole transaction, never a fragment.
8. **Make side effects idempotent.** Use an idempotency key, a unique record, or an outbox row committed with the transaction. Never send email or call a provider before commit.
9. **Test the interleaving.** Use two or more real sessions with barriers. Assert the final state and that the losing transaction retried or failed cleanly. Include a deadlock and a duplicate-submit case.
10. **Observe in staging.** Check lock waits, deadlocks, serialization failures and transaction age in engine views.
11. **Report.** Boundary, isolation, locks, retry policy, test evidence, residual risk. Return changes; the user applies them.

### Transaction boundary

| Rule | Reason |
|---|---|
| One use case per transaction | Smaller blast radius and shorter lock hold. |
| No network, email, file I/O or user interaction inside | The transaction holds locks while waiting on something slower and less reliable. |
| Acquire the connection late, release early | Pool exhaustion and idle transactions are avoidable. |
| Keep the body short and bounded | Long transactions block vacuum, purge and concurrent writers. |
| Commit before emitting events where possible | Use an outbox when the event must be atomic with the data. |
| Do not reuse state read before an abort | A retry starts from a fresh read. |

### Isolation and anomalies

| Level | Prevents | Still allows | Typical use |
|---|---|---|---|
| Read committed | Dirty reads | Nonrepeatable reads, phantoms, lost updates, write skew | Short independent statements. |
| Repeatable read / snapshot | Nonrepeatable reads, phantoms, many lost updates (via conflict) | Write skew, serialization anomalies | Read-consistent transactions with retry. |
| Serializable | Write skew and serialization anomalies | Aborts under contention | Cross-row invariants without a constraint. |

Do not copy one engine's table to another. MySQL repeatable read uses next-key locks and differs from PostgreSQL's snapshot implementation. SQLite serializes writers rather than offering concurrent write transactions. MongoDB transactions provide snapshot isolation with its own retry labels. Verify the target's documented behavior.

### Mechanism selection

| Need | Weakest mechanism | Caveat |
|---|---|---|
| Prevent a lost update on one row | Conditional `UPDATE ... WHERE version = $1` or `SET x = x + 1` | Zero rows affected is a conflict; handle it. |
| Serialize a short read-modify-write | `SELECT ... FOR UPDATE` on the specific row | Holds a lock until commit; predicate must be indexed. |
| Protect a referenced parent key | Key-share lock, often implicit in the foreign key | Stronger locks can block it; verify engine behavior. |
| Prevent write skew | Serializable, a conflict row or a constraint | Expect serialization aborts; retry the whole transaction. |
| Claim jobs without blocking | `SKIP LOCKED` where supported, with a limit | Visibility and fairness are weakened. |
| One global operation across instances | Transaction-scoped advisory lock | Session-scoped locks leak on pooled connections. |
| Duplicate creation | Unique constraint | The database picks the winner; translate the violation. |

### Retry classification

| Signal | Retry? | Notes |
|---|---|---|
| PostgreSQL `40001` serialization failure | Yes | Re-run the whole transaction with a fresh read. |
| PostgreSQL `40P01` deadlock detected | Yes | Fix lock order if it recurs; retry with jitter. |
| PostgreSQL lock or statement timeout | Usually no | Treat as contention or capacity; retry only if the operation is safe and bounded. |
| MySQL `1213` deadlock | Yes | Re-run the transaction; inspect `SHOW ENGINE INNODB STATUS`. |
| MySQL `1205` lock wait timeout | Usually no | The timeout is a signal; a blind retry repeats the wait. |
| SQLite `SQLITE_BUSY` / `SQLITE_BUSY_SNAPSHOT` | Sometimes | Retry with backoff after the writer finishes; set `busy_timeout`. |
| MongoDB `TransientTransactionError` | Yes | The transaction can be retried as a whole. |
| MongoDB `UnknownTransactionCommitResult` | Retry commit, not the body | The write may have committed; do not duplicate effects. |
| Unique violation | No | Resolve as a domain conflict or idempotent duplicate. |
| Connection loss after commit is unknown | Verify before retrying | Requires an idempotency key or commit-status check. |

## Correctness, security, performance and operations

### Correctness

- The invariant has one enforcement point, backed by a constraint or a lock the database actually honors.
- A row lock does not prevent write skew. If the rule spans rows, use serializable, a conflict row or a constraint.
- A retried transaction starts from a fresh read. Never reuse entities or decisions loaded before an abort.
- A unique violation is a normal concurrency outcome, not an internal error; translate it into a domain response.
- Deferred constraints change when the error appears, not whether concurrent conflicts occur.

### Security

- Do not grant broad superuser or session-termination rights to clear locks. Terminating another session is privileged and destructive.
- Lock and query monitoring exposes SQL text, roles and application identifiers; restrict access and redact.
- An advisory lock key is not authorization; any role that can call the function can take the lock.
- Row-level security interacts with locking and job claiming; verify a worker cannot see or claim another tenant's rows.
- Keep credentials and connection strings out of logs and reports.

### Performance

- Short transactions are the primary concurrency control. Move network calls and think-time outside.
- Lock the fewest rows: an unindexed `FOR UPDATE` predicate can lock much of a table and increase deadlocks.
- Serializable and row locks reduce concurrency by design. Measure wait time and retry rate before widening scope.
- Cap retries and add jitter so a contention spike does not become a retry storm.
- A long report holds a snapshot and can block vacuum or purge; run it on a replica or with a bounded timeout where acceptable.

### Operations

- Set timeouts below the client timeout so the database fails first, and use `SET LOCAL` where a setting must not leak through a pooler.
- Monitor lock waits, deadlock counts, serialization failures, retry rate and the oldest active transaction.
- Log lock waits above a threshold; tune deadlock detection only with evidence.
- Any session termination, forced rollback or lock intervention needs approval, a named target and a blast-radius statement.
- Changes to isolation, lock modes or retry policy are proposed and tested; the user applies them.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Check-then-act race | Duplicate rows or negative stock under load | Add the database constraint, handle the violation, then clean duplicates. |
| Lost update | Two read-modify-write transactions overwrite each other | Atomic update, version check or row lock. |
| Write skew | Both commit although a cross-row rule is violated | Serializable, conflict row or constraint; add a concurrent test. |
| Retrying non-idempotent work | Two charges or emails after an abort | Idempotency key, unique record, outbox; verify commit status. |
| Catching all errors as retryable | Permanent errors loop; constraint violations retried pointlessly | Classify explicitly; surface terminal failures. |
| Long or idle transaction | Locks and snapshots held; maintenance lags | Set timeouts; fix the boundary; release the connection. |
| Inconsistent lock order | Deadlocks between multi-row updates | Standardize order or use one statement; retry `40P01`/`1213`. |
| Isolation assumption mismatch | Works on one engine, fails on another | Read the target's documented semantics; test on that engine. |
| Unbounded retries | Retry storm amplifies contention | Cap attempts and elapsed time; add jitter; shed load. |
| Side effect before commit | Email or charge sent, then rollback | Move to outbox or after-commit; never call externally inside. |
| Destructive retry | A partially applied batch is re-run from the start | Resume from a checkpoint; make the batch idempotent. |

Recovery: stop the harmful transaction, preserve the lock and wait evidence, identify the blocker chain, then fix the boundary or order. Do not terminate sessions as the first response.

## Verification and completion criteria

The transaction design is complete when:

- the invariant and the breaking interleaving are written down;
- the engine, version, isolation level, lock modes and timeout values are recorded;
- the chosen mechanism is the weakest sufficient one, with a stated reason;
- retryable errors are classified, attempts and elapsed time are capped, and the transaction body is idempotent;
- side effects are after commit or in an outbox with a unique key;
- a concurrent harness with two or more sessions demonstrates the fix and fails on the old code;
- a forced serialization failure and a deadlock are retried without duplicating effects;
- lock scope is bounded by an indexed predicate, and no test session is left idle in transaction;
- residual race, engine uncertainty or unmeasured risk is stated;
- no test, benchmark or intervention is reported as run unless it was actually run.

## Related first-party skills

Load only what the task needs; genuinely planned cross-domain IDs are marked `(planned)`.

| Skill | Load when | Boundary |
|---|---|---|
| `database` | Shared correctness rules or family context is needed | Family entry point |
| `database-modeling` | Constraints and keys can make the race impossible | Schema invariants |
| `database-performance` | Lock waits versus plan cost must be separated | Query and index evidence |
| `database-migrations` | A backfill or constraint change must be resumable | Sequencing and rollback |
| `database-reliability` | Commit durability under replication or failover matters | Durability and topology |
| `postgresql-concurrency` | The target is PostgreSQL | PostgreSQL isolation and locking |
| `backend-resilience` | Retry budget spans HTTP, jobs and the database | End-to-end policy |
| `backend-data-access` | ORM session scope or unit of work is the question | Persistence seam |
| `message-queues` (planned) | Outbox delivery, sagas or exactly-once across services | Distributed design |
| `sql` (planned) | `ON CONFLICT`, `SKIP LOCKED` or dialect syntax is the question | Statement-level SQL |

## External recommendations

None. Concurrency behavior must be verified on the installed engine, version and pooler; no external skill, extension or tuning pack is required or bundled. First-party fallback is this skill, the matching engine concurrency skill and the official documentation below.

## Sources

- PostgreSQL 19, *Transaction Isolation* (released 2026-11-19), accessed 2026-12-08: https://www.postgresql.org/docs/current/transaction-iso.html
- MySQL 8.4 Reference Manual, *InnoDB Locking*, accessed 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html
- SQLite, *Transaction* (updated 2026-02-18), accessed 2026-12-08: https://sqlite.org/lang_transaction.html
- MongoDB, *Transactions*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/core/transactions/

## Reference map

- [Isolation and anomalies](references/isolation-and-anomalies.md): load when choosing a level or proving that an anomaly is prevented.
- [Locking](references/locking.md): load for row, table, key-share and advisory locks, scope, order and timeouts.
- [Retries](references/retries.md): load when classifying errors, designing backoff or handling unknown commit outcomes.
- [Testing concurrency](references/testing-concurrency.md): load when building the barrier-based harness and assertions.
- [Failure modes](references/failure-modes.md): load when diagnosing deadlocks, write skew, duplicate side effects or recovery.
