# Concurrency

Two users edit the same row; one overwrites the other. The ORM does not prevent
this by default. Choose a strategy explicitly for every read-modify-write path.

## Optimistic concurrency

Add a version column (integer or timestamp) that increments on update. The
write includes `WHERE id = ? AND version = ?`; zero affected rows means a
conflict.

- Pros: no locks held between read and write, scales for web requests.
- Cons: the caller must handle the conflict (retry, merge or return 409).
- ORM support: SQLAlchemy `version_id_col`, TypeORM `@VersionColumn`, and
  manual predicates elsewhere. Prisma and Drizzle typically use an explicit
  `where` on the version field.

Rules:

1. Read the version with the row.
2. Update with the version predicate.
3. Detect zero rows affected and decide: retry, merge or report.
4. Never retry blindly if the operation is not idempotent.

## Pessimistic locking

`SELECT ... FOR UPDATE` (or the database equivalent) locks rows until commit.

- Pros: simple reasoning inside a short transaction.
- Cons: lock waits, deadlocks, long transactions block everyone.
- Use for short critical sections, counters or inventory checks, with a
  bounded transaction and a deadlock retry.

Keep locks in a consistent order across code paths to reduce deadlocks.

## Lost update without a version

An ORM `save()` that writes all columns overwrites concurrent changes even if
you changed one field. Either use a version column or update only the changed
columns with a predicate.

## Isolation

The database default is often read committed. It does not prevent lost updates
or write skew by itself. Choose the isolation level from the anomaly you must
prevent, and know that higher isolation means more serialization failures that
must be retried.

- Read committed: no dirty reads; non-repeatable reads possible.
- Repeatable read: stable snapshot; some engines detect conflicts at commit.
- Serializable: strongest; expect serialization failures and retry.

## Retry

Retry only known transient errors: serialization failure, deadlock, lock
timeout where appropriate. After an error, roll back first, then retry the
whole unit of work with a bounded count and backoff. Never retry a constraint
violation or a validation error.

## Conflict mapping

Return a meaningful response: 409 with the current state, or a merge
suggestion. Logging "database error" loses the information the user needs.

## Test scenarios

- Two concurrent updates with the same starting version: exactly one succeeds.
- A retry loop converges or gives up.
- A deadlock is detected and retried, not surfaced as a crash.
- A long transaction holding a lock is bounded by a timeout.

## Checklist

- [ ] Version column or lock on every read-modify-write path.
- [ ] Conflict response defined.
- [ ] Isolation chosen from the required invariant.
- [ ] Retry bounded and limited to transient errors.
- [ ] Concurrent test exists or is marked unverified.
