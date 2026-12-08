# Migrations and schema

Load this when a migration must be safe on a large table, reversible, or coordinated with a deploy.

## Migration shape

```ruby
class AddStatusToInvoices < ActiveRecord::Migration[8.1]
  def change
    add_column :invoices, :status, :string
    add_index :invoices, :status
  end
end
```

- `Migration[8.1]` pins the compatibility class; a newer Rails can run an older migration.
- `change` is reversible only for invertible operations. `remove_column` needs a type to reverse; `change_column`, `execute` and data changes need `up`/`down` or `reversible`.
- Use `reversible do |dir| dir.up { ... }; dir.down { ... } end` for data steps that cannot be inferred.
- Raise `ActiveRecord::IrreversibleMigration` when a down path would destroy data you cannot restore.

## Large tables

A migration that locks a big table can stall every request. The safe pattern is expand/contract:

1. **Expand:** add a nullable column, or create the index concurrently.
2. **Backfill:** a separate, batched job or migration using `in_batches`, with progress and idempotency.
3. **Constrain:** add the NOT NULL/check/foreign key, validating separately when the adapter allows.
4. **Switch:** deploy code that reads/writes the new column.
5. **Contract:** remove the old column only after the old code is gone.

```ruby
class AddExternalIdIndex < ActiveRecord::Migration[8.1]
  disable_ddl_transaction!

  def change
    add_index :accounts, :external_id, unique: true, algorithm: :concurrently, if_not_exists: true
  end
end
```

- Concurrent index creation is adapter-specific (PostgreSQL supports it); it cannot run in a transaction, hence `disable_ddl_transaction!`. Confirm the option name for your adapter.
- A unique index on duplicate data fails; find and resolve duplicates first, then validate.
- Adding a column with a default can rewrite the table on older engines or large MySQL tables; add it nullable, backfill, then set the default.
- `add_foreign_key` takes time for the initial validation; on large tables add `validate: false`, then run `validate_foreign_key` in a separate migration if the installed version supports it.

## Schema dumping

- `db/schema.rb` is Ruby and portable but cannot represent every database object (functions, triggers, composite keys, exclusion constraints).
- `db/structure.sql` is an SQL dump and preserves engine-specific objects; set `config.active_record.schema_format = :sql`.
- Choose one and commit it. Do not mix formats or hand-edit the dump.
- `bin/rails db:schema:load` is for fresh databases, not for a shared environment.

## Deploy ordering

| Step | Runs | Must be compatible with |
|---|---|---|
| Migrate | Once per release, before new web/worker code | Old code still running |
| Web/worker restart | Per host | New schema |
| Backfill | After deploy, as a job | Both |
| Contract | Next release | Only new code |

Do not add a NOT NULL column without a default while old code still inserts. Do not remove a column old code reads. Do not run a destructive migration in the same release as a code rollback candidate.

## Commands

```bash
bin/rails db:migrate
bin/rails db:rollback STEP=1
bin/rails db:migrate:status
bin/rails db:prepare
bin/rails db:schema:dump     # or db:structure:dump
```

Run up and down on a disposable copy. `db:migrate:status` shows `up`/`down` per migration; a partially applied migration is a deploy incident, not a retry.

## Checklist

- [ ] Operation is reversible, or irreversibility is documented.
- [ ] No long lock on a large table (index concurrent, nullable column, separate constraint).
- [ ] Backfill is batched and resumable.
- [ ] Old code remains compatible during the rollout.
- [ ] Schema dump committed and matching.
- [ ] Tested up and down on a disposable database.
- [ ] Rollback plan and backup stated.
