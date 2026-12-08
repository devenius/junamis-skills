# Associations and queries

Load this when deciding association shape, diagnosing N+1 or controlling query cost.

## Association decision table

| Need | Use | Why |
|---|---|---|
| Child rows with a real foreign key | `has_many` + `belongs_to` + `add_foreign_key` | Referential integrity at the database |
| Many-to-many with attributes | `has_many :through` | Join model carries validations and timestamps |
| Simple many-to-many with no payload | `has_and_belongs_to_many` | Simpler, but no join model |
| One child | `has_one` + `belongs_to` | Add a unique index on the child's foreign key |
| Belongs to one of several parents | Polymorphic | Cannot enforce one foreign key per type; consider a join table |
| Optional relation | `belongs_to ..., optional: true` | Only when null is a real domain state |

Rules:

- Put an index on every foreign key; PostgreSQL does not create one automatically.
- Add `inverse_of` when you build or assign through both sides in one object graph.
- Choose `dependent:` deliberately: `:destroy` runs callbacks (slow, correct), `:delete_all` is fast but skips them, `:nullify` keeps orphans, `:restrict_with_error` refuses with an error. A database `ON DELETE` rule is the backstop for direct SQL.
- Touch/update propagation (`touch: true`) writes on every parent save; it is a hidden write and a lock source.
- Counter caches are denormalized data: add them deliberately and rebuild after imports.

## N+1 diagnosis

Symptoms: query count scales with the number of rows; logs repeat the same SQL with different ids; a page is fast with seeds and slow with 2,000 rows.

```ruby
# In a request or model test
count = 0
callback = ->(*, payload) { count += 1 unless payload[:name] == "SCHEMA" }
ActiveSupport::Notifications.subscribed(callback, "sql.active_record") do
  get "/invoices"
end
assert_operator count, :<, 10
```

Options:

| Option | When | Caveat |
|---|---|---|
| `preload(:account)` | No filter on the association | Always separate queries |
| `eager_load(:account)` | Filter/order by the association | One big LEFT JOIN; can multiply rows |
| `includes(:account)` | General | Rails may switch to eager_load when you reference the association |
| `references(:account)` | With `includes` when filtering | Explicit join |
| `strict_loading` | Catch lazy loads in dev/test | Raises in production too if left on |
| `strict_loading!(mode: :n_plus_one_only)` | Only associations loaded in a loop | Version-dependent; confirm the option |

Nested: `includes(line_items: :product)`. Use `unscope(:includes)` before `pluck` if the eager load becomes useless work.

## Batching and bulk

```ruby
Invoice.where(status: "open").find_each(batch_size: 1_000) do |invoice|
  invoice.recalculate!
end

Invoice.where(status: "open").in_batches(of: 1_000) do |batch|
  batch.update_all(recalculated_at: Time.current)   # no validations or callbacks
end
```

- `find_each` ignores an arbitrary `order` and orders by primary key; it is for iteration, not for a specific ordering.
- `in_batches` yields relations; use it for `update_all`, `delete_all` or `insert_all`.
- `insert_all`/`upsert_all` skip validations and callbacks; they also bypass `created_at` defaults unless you set them. Supply timestamps and re-validate invariants at the database.
- For upserts, a unique index defines the conflict target; confirm the `unique_by` option in the installed API docs.

## Query cost

```bash
bin/rails runner 'puts Invoice.where(status: "open").includes(:account).to_sql'
```

```ruby
Invoice.where(status: "open").explain(:analyze)   # adapter-dependent
```

- `pluck` avoids model instantiation but still runs the same SQL.
- `exists?` is cheaper than `any?` when you only need presence.
- `select` fewer columns only when the model does not need the rest.
- `load_async` can run independent queries in parallel when the executor supports it; it is not free and is version-dependent.
- Watch for queries inside serializers and views: that is where N+1 hides.

## Verification

- A query-count test with a realistic row count.
- `EXPLAIN` for any new filter/order on a large table, checked with the database skill.
- A test that `dependent:` behaviour actually deletes or refuses.
- A test that the unique index rejects a duplicate even when validation is skipped.
