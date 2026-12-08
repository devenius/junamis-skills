# Transactions and locking

Load this when several rows must change together, two writers race, or a job must not see uncommitted data.

## Transaction boundary

```ruby
ActiveRecord::Base.transaction do
  order = Order.create!(customer: customer)
  order.line_items.create!(items)
  Payments::Charge.call!(order)   # only if the charge is transactional/idempotent
end
```

Rules:

- A transaction rolls back on an exception. `save` returning `false` does not roll back by itself; use `save!`/`create!` or check and raise.
- `ActiveRecord::Rollback` is swallowed by the transaction on purpose; any other exception propagates. Do not rescue an exception inside the block and continue as if it rolled back.
- Keep HTTP calls, mail and file writes outside the transaction. They cannot be rolled back and they hold locks while they wait.
- Nested `transaction` blocks join the outer transaction. `requires_new: true` creates a savepoint so an inner failure can roll back without aborting the outer unit (confirm the option in the API docs).
- Enqueue jobs with `after_commit` or an outbox; a job enqueued inside a transaction may run before the row is visible, or run for a row that rolls back.

## Callback timing

| Callback | Runs | Use |
|---|---|---|
| `before_save` / `before_create` | Inside the transaction | Normalize attributes |
| `after_save` / `after_create` | Inside the transaction | In-database follow-ups only |
| `after_commit` / `after_create_commit` | After the outermost commit | Email, webhook, enqueue |
| `after_rollback` | After rollback | Compensating cleanup |

Prefer `after_commit on: [:create]` over a generic `after_save` when the effect is only for new rows. Make the job idempotent: `after_commit` can run twice if the process crashes between commit and enqueue.

## Optimistic locking

```ruby
# invoices.lock_version integer NOT NULL DEFAULT 0
invoice = Invoice.find(id)
invoice.update!(status: "paid")   # raises StaleObjectError if lock_version changed
```

- The form must round-trip `lock_version` (or the API client must send it), otherwise every update wins.
- Rescue `ActiveRecord::StaleObjectError` at the boundary: reload, re-apply the intent, or return 409 with the current state.
- It prevents lost updates, not conflicting business decisions; the retry policy is a product decision.

## Pessimistic locking

```ruby
Account.transaction do
  source = Account.lock.find(source_id)
  target = Account.lock.find(target_id)   # same order everywhere
  source.transfer_to(target, amount)
end
```

- `lock` issues `SELECT ... FOR UPDATE`; `with_lock` wraps a block in a transaction and reloads with a lock.
- Always lock in a canonical order (for example by primary key) to avoid deadlocks.
- Keep the locked section short; never hold a lock across user input, an HTTP call or a slow report.
- Set lock/statement timeouts so a stuck transaction fails instead of blocking the pool.
- Retry deadlocks a bounded number of times with jitter; surface exhausted retries.
- On PostgreSQL, `FOR UPDATE` and `FOR NO KEY UPDATE` differ; use the weakest lock that preserves the invariant.

## Isolation

The default is the database's default (commonly READ COMMITTED). Higher isolation changes visibility and abort behaviour; confirm the engine's semantics with `database-transactions` before raising it. Rails exposes `transaction(isolation: ...)` on supporting adapters; do not assume it for every adapter.

## Bulk writes

```ruby
Invoice.in_batches(of: 1_000) do |batch|
  batch.where(status: "open").update_all(status: "overdue")
end
```

`update_all`, `delete_all`, `insert_all` and `upsert_all` bypass validations and callbacks. They are correct for bulk data only when the database constraints and the surrounding transaction still enforce the invariant. Batch them, make them resumable, and take a backup before a large production change.

## Concurrency test

```ruby
# Sketch: two threads, separate connections, same row
t1 = Thread.new { Invoice.find(id).update!(status: "a") }
t2 = Thread.new { Invoice.find(id).update!(status: "b") }
[t1, t2].each(&:join)
assert Invoice.find(id).status.in?(%w[a b])
assert_equal 1, Invoice.where(id: id).count   # no duplicate side effect
```

A concurrency test needs separate database connections and a real database; SQLite in-memory in one connection does not exercise locking. Report it as a test only if it actually ran.
