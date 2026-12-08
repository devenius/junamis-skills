---
name: rails-data
description: "Use for Rails persistence and integrity work: Active Record associations and queries, N+1 diagnosis with includes/preload/eager_load, safe and reversible migrations, concurrent indexes, transactions and locking, validations backed by database constraints, and raw SQL boundaries. Covers Rails' data layer; it does not own controllers/routing, authentication, deployment or the database engine itself."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: rails
  category: backend
  kind: capability
---

# Rails data

## Purpose and activation

Active Record makes persistence look simple and hides the places where correctness depends on the database: a uniqueness validation without a unique index, a callback that fires before commit, a migration that locks a large table, or an `includes` that silently switches between two queries and a join. This skill owns the data layer: models, associations, queries, migrations, transactions, locking and the boundary where raw SQL is justified.

The outcome is data that stays consistent under retries and concurrency, with migrations that can ship during a normal deploy and queries whose cost is measured rather than guessed.

Activate when:

- two requests update the same row and one change disappears;
- a page issues hundreds of queries or a report is slow;
- a migration must add an index, a constraint or a backfill to a large table;
- a callback sends mail or calls an API inside a transaction;
- a validation needs a database constraint behind it;
- bulk updates, `insert_all`, `upsert_all` or batching are considered;
- a raw SQL fragment, `update_all` or `find_by_sql` is proposed.

Do not activate for controller structure (`rails-architecture`), parameter or authorization policy (`rails-security`), job topology or deployment (`rails-operations`), or the PostgreSQL/MySQL engine itself (`database`, `database-performance`).

Version anchor, verified on 2026-12-08: Rails 8.1.4.1 is the current stable line (2026-11-04), requiring Ruby `>= 3.2.0`; Ruby 4.0.10 is the latest stable Ruby (2026-11-18) and Bundler 4.1.1 the latest (2026-11-25). The Rails 8.1 guides describe composite primary keys, encryption, multiple databases and a PostgreSQL-specific guide. Discover the project's adapter and versions before using any helper.

## When not to use

- **Fat controllers, service boundaries or concerns**: use `rails-architecture`.
- **Strong parameters, CSRF, authentication, authorization or upload handling**: use `rails-security`.
- **Jobs, cache, assets or deploy ordering**: use `rails-operations`.
- **Index selection from a query plan, isolation levels, replication or vacuum**: use `database`, `database-performance`, `database-transactions` or `database-reliability`.
- **Broad Rails discovery**: use `rails`.
- **Ruby language semantics**: use `ruby` (planned) and record the gap.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Versions | Rails/Ruby/Bundler from `Gemfile.lock`; adapter and version (`pg`, `mysql2`, `sqlite3`, `trilogy`) |
| Schema source | `db/schema.rb` or `db/structure.sql`; `schema_format` setting; migration count |
| Models | Associations, `inverse_of`, `dependent:`, `optional:`, callbacks, scopes, validations, `lock_version` |
| Constraints | Unique/foreign-key/check/not-null constraints in the schema, not only in models |
| Query path | The failing action's SQL from logs or `EXPLAIN`; query count; slow-query log |
| Transactions | `transaction do` blocks, `after_commit` callbacks, jobs enqueued inside transactions |
| Concurrency | Expected concurrent writers, retry policy, deadlock metrics, job retries |
| Test setup | Fixtures/factories, database cleaner, parallel tests, concurrency tests |
| Acceptance | A failing test, a query-count assertion, or a migration up/down on a disposable database |

```bash
bin/rails db:migrate:status
rg -n "has_many|belongs_to|has_one|after_(save|create|commit)|lock_version|with_lock|includes\(|update_all|find_by_sql" app
```

## Workflow

1. **Discover and reproduce.** Record versions, adapter, schema source, associations and indexes; capture the query count, concurrency interleaving or failing migration with a test. Do not change the schema before naming the invariant being violated.
2. **Choose the integrity mechanism.** Database constraint for uniqueness and referential integrity; transaction plus lock for multi-row invariants; validation for user-facing messages; query shape for read cost.
3. **Write the migration.** Prefer reversible operations, concurrent indexes where the adapter supports them, nullable columns plus a batched backfill, then a constraint. Separate schema change from data change when deploy ordering requires it.
4. **Update the model.** Smallest change to associations, validations, locking or callbacks; move external effects after commit.
5. **Respect conventions and check boundaries.** Match existing patterns; no unpermitted mass assignment, external side effect before commit, destructive migration or secret in logs.
6. **Verify and report.** Run the migration up and down on a disposable database, run the concurrency test, assert query counts and run the relevant suite. State schema and model changes, lock/transaction semantics, measured evidence, rollback path and residual risk.

## Associations

```ruby
class Invoice < ApplicationRecord
  belongs_to :account, inverse_of: :invoices
  has_many :line_items, dependent: :destroy, inverse_of: :invoice
end
```

- `belongs_to` is required by default since Rails 5; use `optional: true` only with a reason and a nullable column.
- `inverse_of` keeps the in-memory parent and child consistent without a reload.
- `dependent:` chooses behaviour: `:destroy` runs callbacks, `:delete_all` skips them, `:nullify` clears the key, `:restrict_with_error` adds an error. A database `ON DELETE` rule is the durable backstop.
- A `has_many :through` join model can carry validations; `has_and_belongs_to_many` cannot. Polymorphic associations cannot enforce one foreign key per type; prefer a join model when integrity matters.

## Queries and N+1

```ruby
# Two queries, then association lookups are cached:
@invoices = Invoice.where(status: "open").includes(:account, line_items: :product)

# Force a join when you filter on the associated table:
Invoice.includes(:account).where(accounts: { active: true }).references(:account)
```

| Method | Strategy | Use when |
|---|---|---|
| `preload` | Separate query per association | Always safe for has_many; no filtering on the association |
| `eager_load` | `LEFT OUTER JOIN` | You filter or order by the associated table, or need one query |
| `includes` | Chooses preload or eager_load | General case; Rails may switch to a join when you reference the association |
| `references` | Forces a join with `includes` | You filter on the associated table |
| `strict_loading` | Raises on a lazy load | Catch N+1 in development or tests |
| `find_each` / `in_batches` | Batches by primary key / yields relations | Large sets and chunked bulk writes; not with an arbitrary `order` |
| `pluck` / `exists?` | Raw columns / `SELECT 1 LIMIT 1` | Read-only values and presence checks |

Measure with a query-count assertion in a request or model test, `ActiveRecord::Base.logger`, or the `bullet` gem. Do not "fix" an N+1 by adding `includes` to a relation you then `pluck`.

## Migrations

```ruby
class AddExternalIdToAccounts < ActiveRecord::Migration[8.1]
  disable_ddl_transaction!            # required for concurrent index work on some adapters

  def change
    add_column :accounts, :external_id, :string
    add_index :accounts, :external_id, unique: true, algorithm: :concurrently
  end
end
```

- `change` is reversible only for operations Active Record knows how to invert. `remove_column` (without a type), `change_column` and raw `execute` need `up`/`down` or `reversible`.
- `algorithm: :concurrently` avoids blocking writes for index creation where the adapter supports it (PostgreSQL does); it cannot run inside a transaction, hence `disable_ddl_transaction!`. Confirm adapter support and option names in the installed API docs.
- Add a nullable column, backfill in batches, then add the constraint. A `NOT NULL` column without a default fails on existing rows; a default on a large table can rewrite it on older engines.
- Use `add_foreign_key` and `add_check_constraint`; validate constraints in a separate, short migration where the helper supports it. `db/schema.rb` cannot represent everything (functions, triggers, composite foreign keys); use `structure.sql` when needed.
- `bin/rails db:prepare` creates or loads and migrates; it is not a substitute for reviewing pending migrations. `db:migrate:status` shows direction. Never run `db:drop`, `db:reset` or `schema:load` against a shared environment without explicit approval and a backup.

## Transactions and locking

```ruby
ActiveRecord::Base.transaction do
  invoice = Invoice.lock.find(params[:id])   # SELECT ... FOR UPDATE
  invoice.update!(status: "paid")
end
# rescue ActiveRecord::StaleObjectError when lock_version is used -> reload or 409
```

- A transaction rolls back on an exception, not on a failed `save` that returns `false`; use `save!`/`create!` or check the return value. `ActiveRecord::Rollback` is swallowed intentionally, other exceptions propagate.
- Nested `transaction` blocks join the outer transaction by default; `requires_new: true` creates a savepoint (confirm in the API docs).
- `after_commit`/`after_rollback` (and `after_create_commit`) run after the outermost transaction; `after_save` runs inside it. Enqueue jobs after commit or use an outbox.
- Pessimistic locks must be taken in a consistent order, held briefly, and never across user interaction. Set statement/lock timeouts and retry deadlocks with a bound.
- Optimistic locking needs the `lock_version` column in the form and a conflict response; it does not prevent lost updates unless the client round-trips the token.

## Validations and constraints

```ruby
class Account < ApplicationRecord
  validates :external_id, uniqueness: true     # races without a unique index
end
# db: add_index :accounts, :external_id, unique: true
```

- A validation is a message, not a guarantee. Every uniqueness rule needs a unique index; referential rules need a foreign key; ranges need a check constraint.
- Rescue `ActiveRecord::RecordNotUnique` and add the error to the record; do not let it become a 500.
- `validates_associated` and custom validators can issue queries per record; watch the cost in bulk paths. Database constraints raise `ActiveRecord::StatementInvalid` subclasses; map them at the boundary.

## Raw SQL boundary

```ruby
Invoice.where("total_cents > ?", minimum)   # safe: bound value
Invoice.where("total_cents > #{minimum}")   # unsafe: interpolation
```

Use `sanitize_sql_array`, `Arel` or `find_by_sql` with binds for anything the query interface cannot express. Keep raw SQL in a tested query object, return models or value rows deliberately, and never pass user input as a fragment. `update_all` bypasses validations and callbacks: use it for bulk, batch it, and re-validate invariants at the database.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Validation-only uniqueness | Concurrent insert test | Unique index + `RecordNotUnique` handling |
| Callback before commit | Force a rollback after save | `after_commit` + idempotent job |
| Missing inverse | Model test without reload | `inverse_of` or explicit reload |
| Blocking migration | Lock wait in deploy | Concurrent index, expand/contract |
| N+1 | Query count grows with rows | `includes`/`preload`, `strict_loading` |
| Unbounded bulk update | One `update_all` over millions | `in_batches` with progress and a backup |

More in [failure modes](references/failure-modes.md).

## Verification and completion criteria

```bash
bin/rails db:migrate
bin/rails db:rollback
bin/rails db:migrate:status
bin/rails test test/models test/integration   # or bundle exec rspec
bin/rails runner 'puts Invoice.where(status: "open").includes(:account).to_sql'
```

Add task-specific evidence: a concurrency test that fails before and passes after; a query-count assertion; `EXPLAIN` before/after; a migration run on a copy of production-shaped data.

Complete when:

- models, associations, indexes and transaction boundaries inspected are named;
- the invariant and the mechanism enforcing it are stated;
- the migration is reversible or its irreversibility is documented;
- measured before/after evidence exists;
- rollback path and residual production risk are reported.

## Related first-party skills

- `rails` — family entry and discovery.
- `rails-architecture` — where data code sits relative to services and controllers.
- `rails-security` — authorization over loaded records, parameter boundaries, injection review.
- `rails-operations` — migrations at deploy, jobs after commit, cache invalidation.
- `database`, `database-migrations`, `database-transactions`, `database-performance` — engine-level depth.
- `testing`, `testing-integration`, `testing-property` — test strategy.
- `ruby` (planned) — language semantics; record the gap.

## External recommendations

None. No verified external skill in `catalog/external-skills.yaml` applies to Rails data work; official Rails and database documentation plus the first-party skills above are the fallback. Community gems named in passing (for example `strong_migrations` or `bullet`) are optional tools, not bundled instructions.

## Sources

- Rails Guides, *Active Record Basics*, *Active Record Migrations*, *Active Record Querying*, *Active Record Callbacks*, *Active Record Validations*, *Active Record Associations*, *Active Record PostgreSQL* (Rails 8.1.0 guide set). https://guides.rubyonrails.org/ — accessed 2026-12-08.
- Rails API documentation for the installed version. https://api.rubyonrails.org/ — consulted 2026-12-08.
- RubyGems, `rails` 8.1.4.1 (Ruby `>= 3.2.0`). https://rubygems.org/gems/rails — accessed 2026-12-08.
- Ruby releases, Ruby 4.0.10 (2026-11-18). https://www.ruby-lang.org/en/downloads/releases/ — accessed 2026-12-08.
- RubyGems, `bundler` 4.1.1 (2026-11-25). https://rubygems.org/gems/bundler — accessed 2026-12-08.

Dated register: [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Associations and queries](references/associations-and-queries.md) | Choosing associations, eager-loading strategies, batching or measuring query cost |
| [Migrations and schema](references/migrations-and-schema.md) | Writing a safe migration, handling large tables, reversibility or schema dumping |
| [Transactions and locking](references/transactions-and-locking.md) | Designing a transaction boundary, optimistic/pessimistic locking or deadlock retries |
| [Failure modes](references/failure-modes.md) | A data symptom needs a cause, detection and recovery |
| [Sources](references/sources.md) | Confirming the exact version, guide or date behind a claim |
