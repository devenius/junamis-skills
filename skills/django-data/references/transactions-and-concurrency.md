# Transactions, locking and concurrency

Load this when two writers can touch the same rows, when a side effect must not survive a rollback, or when a migration or batch job holds a long transaction.

## Atomic boundaries

```python
from django.db import transaction

with transaction.atomic():
    order = Order.objects.select_for_update().get(pk=order_id)
    order.status = "paid"
    order.save(update_fields=["status"])
    transaction.on_commit(lambda: send_receipt.delay(order.pk))
```

Rules that prevent most incidents:

- Keep the block short and free of network calls, email, HTTP, file I/O and task dispatch. Those belong in `on_commit`.
- Nested `atomic()` blocks create savepoints. An exception caught inside the outer block does not undo the inner work unless you roll back to the savepoint.
- If you catch `IntegrityError` and want to continue, wrap the risky operation in its own `atomic()` so the outer transaction is not left broken.
- `on_commit` callbacks run only after the outermost transaction commits; with `ATOMIC_REQUESTS` that is at the end of the request. In tests, `TestCase` wraps each test in a transaction, so callbacks may not run unless `captureOnCommitCallbacks(execute=True)` is used or the test is a `TransactionTestCase`.
- `ATOMIC_REQUESTS=True` can be convenient, but it makes every request one transaction, including long external calls. Prefer explicit blocks around the invariant.

## Row locking

```python
with transaction.atomic():
    account = Account.objects.select_for_update().get(pk=pk)
    ...
```

- `select_for_update()` must run inside a transaction; otherwise Django raises `TransactionManagementError`.
- Lock scope is the rows matched by the query. A `filter()` that matches more rows locks more rows. Use `.select_for_update(of=("self",))` on PostgreSQL where supported to avoid locking joined rows.
- Define a global lock order (for example always by ascending primary key) to avoid deadlocks between transfers.
- `nowait=True` fails fast; `skip_locked=True` is useful for worker queues. Both are backend-dependent and raise `NotSupportedError` where unavailable.
- On backends without row locking (SQLite) the option has no protective effect; a concurrency test there proves nothing about production. Use a database that supports the behaviour you deploy.
- Set a lock timeout at the database or connection level so a stuck transaction fails instead of exhausting the pool.

## Lost updates and alternatives

| Pattern | Correct when | Cost |
|---|---|---|
| `select_for_update()` | The decision depends on the current value and must be serialized | Holds a row lock for the transaction |
| Conditional `update()` | The update is a single SQL statement with a guard | No lock held after the statement; caller must detect zero rows updated |
| `F()` expression | The change is a relative delta, not a value computed in Python | Cannot enforce business rules that need the new value |
| Unique constraint + retry | The race is an insert | Requires handling `IntegrityError` and retrying |
| Serializable isolation | The invariant spans many rows and retries are acceptable | Serialization failures must be retried by the application |

```python
updated = Account.objects.filter(pk=pk, balance__gte=amount).update(
    balance=F("balance") - amount
)
if not updated:
    raise InsufficientFunds
```

A "check then save" without a lock or guard is the classic lost update, even when it looks atomic in one process.

## Isolation

Django exposes `ATOMIC_REQUESTS`, `isolation_level` (per database, backend-dependent) and `transaction.atomic()`; it does not invent an isolation model. Know the default of the engine: PostgreSQL defaults to read committed, MySQL/InnoDB to repeatable read, SQLite serializes writes. A long read in repeatable read can see a snapshot that no longer matches the rows it locks. For cross-database guidance load `database-transactions`.

## Concurrency tests

A lock change is unverified until two sessions contend:

```python
import threading
from django.db import connection, transaction
from django.test import TransactionTestCase

class TransferTests(TransactionTestCase):
    def test_lost_update_prevented(self):
        # Two threads, barrier-synchronized, each transfers from the same account.
        # Assert the final balance and that no update was silently lost.
        ...
```

- `TransactionTestCase` is required because `TestCase` wraps everything in one transaction and hides real commits.
- Close connections in each thread (`connection.close()`), because Django connections are thread-local.
- Use a barrier to force overlap; a test that runs the two operations sequentially proves nothing.
- Assert the invariant, not just the absence of an exception.

## Operations

- Batch jobs and data migrations must commit in chunks, not one transaction per table.
- A worker with a long transaction blocks vacuums, DDL and other writers; monitor transaction age.
- Retry deadlocks and serialization failures at the outer boundary with jitter and a bounded attempt count; do not retry a non-idempotent side effect.
- In tests, assert rollback behaviour by forcing an exception and checking that no row was written.
