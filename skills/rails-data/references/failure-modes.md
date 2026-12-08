# Rails data failure modes

Load this when a persistence symptom needs a cause, a detection and a recovery path.

| Symptom | Likely cause | Detect | Recover |
|---|---|---|---|
| Duplicate rows despite uniqueness validation | Check-then-insert race | Two concurrent inserts in a test | Add a unique index; rescue `RecordNotUnique` and add an error |
| `RecordNotUnique` becomes a 500 | Constraint raised without handling | Exception in the log | Rescue at the boundary; map to 422 |
| Email sent for a rolled-back order | `after_save` side effect | Force a rollback after save | `after_commit` + idempotent job |
| Job sees no record | Enqueued inside the transaction | Job runs before commit | Enqueue after commit or use an outbox |
| Stale association in memory | Missing `inverse_of` | Model test without reload | `inverse_of` or explicit reload |
| Lost update | Two writers read-modify-write | Concurrency test | `lock_version` or `with_lock` with retry |
| Deadlock | Inconsistent lock order or long transaction | `ActiveRecord::Deadlocked`; database logs | Canonical order, shorter transaction, bounded retry |
| Migration blocks traffic | Index or default on a large table | Lock wait in deploy log | Concurrent index, nullable column, batched backfill |
| Migration cannot roll back | Irreversible `change` or data step | `db:rollback` on a copy | Explicit `up`/`down` or `reversible`; document irreversibility |
| Backfill times out | One `update_all` over millions | Long-running SQL | `in_batches` with progress, resumability and a backup |
| N+1 in a serializer | Lazy association walk | Query count grows with rows | `includes`/`preload`, `strict_loading`, query-count test |
| `includes` becomes a huge join | Filtering on the association switched to eager_load | SQL shows one wide LEFT JOIN | `preload` without the filter, or narrow the join |
| Different data in dev and prod | Seeds or SQLite vs production adapter | Compare schema and adapter | Reproduce on the production adapter version |
| Silent no-op update | `update_all` bypassed callbacks or a default scope hid rows | Row count returned is 0 | Inspect the relation SQL; use explicit ids |

## Uniqueness race, worked

```ruby
# model
validates :external_id, uniqueness: true   # alone: race window

# migration
add_index :accounts, :external_id, unique: true

# controller/service
begin
  Account.create!(params)
rescue ActiveRecord::RecordNotUnique
  record.errors.add(:external_id, :taken)
  render :new, status: :unprocessable_entity
end
```

Test it by inserting the same value from two connections (or by stubbing the validation to pass) and asserting one row plus a handled error.

## Destructive operations

- `db:drop`, `db:reset`, `db:schema:load` and `delete_all` against a shared environment require explicit owner approval, a backup and a stated restore path.
- `update_all` on production needs a bounded batch, a progress log and a forward-fix plan.
- Removing a column or table needs the old code to be gone and a backup of the data.
- `safety_assured` (strong_migrations) is an approval to bypass a warning, not a fix; name who approved it and why.

## Reporting

State the failing operation, the invariant, the SQL or test that proved the cause, the schema/model change, the measured before/after, the rollback path and what was not exercised. Do not claim concurrency safety without a test that actually ran.
