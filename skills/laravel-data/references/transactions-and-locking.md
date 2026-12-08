# Transactions and locking

## When to load this reference

Load when a use case writes more than one row, when two requests can race on the same record, or when a job can be retried and must not duplicate its effect.

## Placing the transaction

- One use case owns one transaction. Open it at the action or service boundary, not in the model and not twice.
- `DB::transaction(fn () => ...)` commits on return and rolls back on exception; it retries on deadlock when given an attempts argument (verify the signature for the installed version).
- Do not hold a transaction across an HTTP call, a mail send, a file upload or a long computation. Queue the side effect after commit.
- Nested `DB::transaction` calls use savepoints where the engine supports them; do not rely on nesting for independent commit.

## Reading before writing

A read-modify-write needs a guard:

| Guard | Use when | Trade-off |
|---|---|---|
| `lockForUpdate()` | The same row will be updated; correctness depends on the read | Holds a row lock; keep it short |
| `sharedLock()` | Readers must not see a row mid-update | Blocks writers |
| Unique constraint | The invariant is "only one of these" | Needs a retry on duplicate-key |
| Optimistic version column | Conflicts are rare and retry is cheap | Needs application retry logic |
| Atomic `UPDATE ... WHERE` | The change is expressible in SQL | Fewer round-trips, less readable |

Never do "check then insert" without a unique index or a lock; two requests pass the check at the same time.

## Deadlocks and retries

- Acquire locks in a consistent order across all code paths.
- Keep transactions short and touch the fewest rows possible.
- On a deadlock or serialization failure, retry the whole transaction with backoff and a cap; do not retry only the failed statement.
- Make the retried unit idempotent: an insert with a unique key, an `updateOrCreate` guarded by the key, or a state transition that checks the current state.

## Idempotency

- A retried job must not charge twice, send twice or decrement twice.
- Use a dedupe key stored with a unique constraint, or a state machine that only allows one transition.
- Test the duplicate delivery path explicitly; the happy path will not reveal it.

## Isolation

Isolation-level choice, phantom reads and engine-specific locking semantics belong to `database-transactions`. Record the level the connection actually uses; do not assume the engine default is unchanged across versions.

## Failure patterns

| Symptom | Cause | Fix |
|---|---|---|
| Partial write | Two writes, one commit each | One transaction boundary |
| Lost update | Read then write without a lock | Row lock or version column |
| Deadlock | Opposite lock order | Consistent ordering, shorter transaction |
| Lock wait timeout | A lock held across a slow call | Move the call outside; reduce scope |
| Duplicate row | Check-then-insert race | Unique constraint plus retry |
| Retry double effect | Non-idempotent handler | Dedupe key or state guard |

## Verification

- A two-connection test that interleaves requests and asserts the invariant holds.
- A forced exception between two writes that asserts nothing was persisted.
- A duplicate-delivery test that asserts exactly one side effect.
- Record the engine, isolation level and lock strategy used.
