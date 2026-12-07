---
id: rails-data
status: planned
kind: capability
category: backend
family: rails
title: "Active Record, migrations, validations and transactions"
updated: 2026-12-07
---

# `rails-data` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Rails' persistence and integrity layer: Active Record modelling, associations, validations, callbacks, transactions, locking and schema migrations. It is concerned with correctness of data under concurrent requests and with safe schema evolution, not with controllers or routing.

It owns:
- Model and association design: `belongs_to`, `has_many`, `has_many :through`, polymorphic associations, `inverse_of`, optional versus required `belongs_to`, and foreign keys.
- Validations: presence, uniqueness (with the database constraint), numericality, custom validators, `valid?`/`errors`, and validation context.
- Callbacks: `before_save`, `after_commit`, `after_create_commit`, and the hazards of side effects inside transactions.
- Transactions: `ActiveRecord::Base.transaction`, `requires_new` savepoints, rollback on exceptions, `after_commit` versus `after_save`, and nested transaction behaviour.
- Locking: optimistic locking with `lock_version`, pessimistic `lock!`/`with_lock`, lock ordering and deadlock retries.
- Querying: `includes`/`preload`/`eager_load`, N+1 detection, `find_each`/`in_batches`, `pluck`, `select`, `exists?`, and `explain`.
- Migrations: `change` versus `up/down`, reversible migrations, `strong_migrations`-style safety, concurrent indexes, backfills, and schema.rb versus structure.sql.
- Constraints and integrity: database null/unique/foreign-key/check constraints, `add_foreign_key`, `validate_foreign_key`, and application-versus-database enforcement.
- Bulk and background data changes: `insert_all`/`upsert_all`, `update_all`, batching, and avoiding callbacks that cannot scale.

It excludes controllers, routes and request/response concerns (`rails-architecture`), authentication and authorization (`rails-security`), deployment, jobs and caching topology (`rails-operations`), and the Ruby language itself (`ruby`). The outcome is data that stays consistent under retries and concurrency, and migrations that can ship during normal deploys.

## Activation boundary

- Positive: "Two concurrent requests update the same shipment and one status change disappears; add optimistic locking and prove the conflict is handled." Expect `lock_version`, `StaleObjectError` handling and a concurrency test.
- Positive: "Add a unique index on `accounts.external_id` for 20 million rows without blocking writes." Expect a concurrent index strategy, duplicate cleanup, constraint validation and deploy ordering.
- Positive: "An `after_save` callback sends email before the transaction commits." Expect migration to `after_commit`, duplicate-send analysis and a failure test.
- Adjacent negative: "The controller has fat actions and strong-parameter sprawl." Use `rails-architecture`.
- Adjacent negative: "Add Devise, Pundit policies and session hardening." Use `rails-security`.
- Non-activation: "Tune Puma workers and configure Solid Queue." Use `rails-operations`; process and job topology are outside the data layer.

## Topics to author

- Association correctness: foreign keys at the database, `dependent:` strategy, `inverse_of` for in-memory consistency, polymorphic tradeoffs and touch/update propagation.
- Validation versus constraint: why `validates :email, uniqueness: true` races without a unique index, and how to surface `RecordNotUnique` as a validation error.
- Transaction boundaries: wrapping multi-row invariants, avoiding external HTTP and mail inside transactions, savepoints with `requires_new`, and exceptions that silently swallow rollback.
- Callback discipline: `after_commit`/`after_rollback`, `on:` timing, transaction callbacks and moving side effects to jobs after commit.
- Optimistic locking: `lock_version`, form round-trip of the lock token, retry UX, and conflict responses at the API boundary.
- Pessimistic locking: `with_lock`, `FOR UPDATE`, consistent lock ordering, statement/lock timeouts, retry on deadlock, and never holding locks across user interaction.
- Eager loading: `includes` choosing preload versus eager_load, `references`, nested associations, `strict_loading` and N+1 tests.
- Migration safety: adding columns with defaults on large tables, concurrent index creation, `safety_assured` only with justification, backfill batching and reversibility.
- Batch operations: `find_each`, `in_batches`, `insert_all`/`upsert_all` bypassing validations/callbacks, and unique-index conflict handling.
- Measurement: `EXPLAIN ANALYZE`, `ActiveRecord::Base.logger`, `bullet`, query count assertions and slow-query logs.

## Likely workflow

1. **Discover.** Record Rails, Ruby and database versions; inspect `db/schema.rb` or `structure.sql`, model associations, callbacks, indexes and the failing operation's SQL.
2. **Reproduce.** Capture the query count or concurrency interleaving with a failing test. Do not change schema before understanding the invariant being violated.
3. **Choose the integrity mechanism.** Prefer a database constraint for uniqueness/referential integrity, a transaction/lock for multi-row invariants, and a validation for user-facing messaging.
4. **Write the migration.** Use reversible operations, concurrent index creation and batched backfill; separate schema change from data change when deploy ordering requires it.
5. **Update the model.** Adjust associations, validations, locking or callbacks with the smallest change; move side effects after commit.
6. **Verify.** Run the migration up and down on a disposable database, run the concurrency test, assert query counts and run the relevant test suite.
7. **Report.** State schema and model changes, lock/transaction semantics, measured evidence, rollback path and residual production risk.

## Failure modes and safety

- **Validation-only uniqueness.** Two requests pass `valid?` and both insert. Detection: concurrent insert test; recovery: unique index plus `RecordNotUnique` handling.
- **Callback side effects before commit.** Email or webhook fires, then the transaction rolls back. Detection: force a rollback after save; recovery: `after_commit` and idempotent jobs.
- **Missing inverse / stale association.** In-memory parent and child disagree until reload. Detection: model test without reload; recovery: `inverse_of` and explicit reload points.
- **Blocking migration.** Adding an index or default locks a large table and stalls traffic. Detection: migration review and lock-timeout test; recovery: concurrent index, nullable column, backfill, then constraint.
- **Lock contention / deadlock.** Inconsistent lock order or long transactions cause `DeadlockDetected`. Detection: database logs and retry metrics; recovery: canonical ordering, shorter transactions, bounded retries.
- **Safety boundaries.** `db:drop`, `db:reset`, `schema:load` and destructive migrations must be blocked outside disposable environments; never run unbounded `update_all` on production without batching and a backup/rollback plan; treat `safety_assured` as requiring named approval.

## Evaluation cases

- Activation positive: "Prevent duplicate webhook events at the database level and return a clean conflict." Expect a unique index, `RecordNotUnique` rescue, idempotent handling and a concurrency test.
- Activation positive: "The dashboard loads 2,000 line items and issues 400 queries." Expect `includes`/`strict_loading`, query-count evidence and a bounded page size.
- Adjacent negative: "Move business rules out of the controller into service objects." Expect routing to `rails-architecture`.
- Failure/security: "Use `update_all` to backfill 5 million rows in one migration." Expect a refusal of the unbounded operation, a batched backfill with progress and a rollback/forward-fix plan.
- Rubric: the answer must name the models, associations, indexes, migrations and transaction boundaries inspected; show measured before/after evidence; explain concurrency and rollback; avoid claiming correctness without a test; and define a measurable completion check.

## Related first-party skills

`authentication`, `backend`, `database`, `rails`, `ruby`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper rails techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- `https://guides.rubyonrails.org/active_record_basics.html` — models, CRUD, validations and callbacks at entry level.
- `https://guides.rubyonrails.org/active_record_querying.html` — eager loading, batching, `explain`, locking and query interface.
- `https://guides.rubyonrails.org/active_record_migrations.html` — migration operations, reversibility, indexes and schema files; confirm version-specific behaviour.
- `https://guides.rubyonrails.org/active_record_callbacks.html` and `https://guides.rubyonrails.org/transactions.html` — callback timing and transaction semantics.
- `https://api.rubyonrails.org/` — exact method signatures for the installed Rails version, especially `insert_all`, `upsert_all` and locking helpers.
- Database vendor documentation for concurrent index creation, lock timeouts, `EXPLAIN` and isolation levels for the actual engine.
- Local discovery: `bin/rails --version`, `db/schema.rb`/`structure.sql`, `db/migrate`, model files, `Gemfile.lock` and the test command.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
