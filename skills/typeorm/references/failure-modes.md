# Failure modes and recovery

## Schema and migrations

**`synchronize: true` in a shared environment.**
Symptom: columns disappear, types change, indexes vanish after deploy.
Cause: TypeORM diffs entities against the live database and applies the result, including destructive changes.
Recovery: stop the deploy, compare `schema:log` with the live catalog, restore from backup if data was lost, set `synchronize: false`, and generate a reviewed migration.

**Generated migration is destructive after a rename.**
Symptom: `DROP COLUMN` plus `ADD COLUMN` where you expected a rename.
Cause: generation only sees a diff, not intent.
Recovery: never accept it. Write an expand-contract migration that copies data, or use the rename manually after verifying the dialect.

**Drift.**
Symptom: `schema:log` shows changes nobody wrote.
Cause: manual DDL, `synchronize`, edited applied migrations, out-of-order history.
Recovery: reconcile deliberately; baseline once, then keep one owner of DDL.

**Migration reverted but data gone.**
`migration:revert` runs the `down` method. It does not restore deleted rows, and a type change may be lossy. Prefer forward fixes and backups.

## Loading and queries

**Lazy relation outside its context.**
Symptom: `undefined` or a pending `Promise` after the entity leaves the request/transaction.
Cause: `lazy: true` relations need an active manager.
Recovery: load with `relations` or a join inside the context; serialize a DTO there.

**N+1.**
Symptom: query count grows linearly with rows.
Cause: eager/lazy access or per-row repository calls.
Recovery: log and count queries; join or batch with `In`; re-measure.

**Eager graph explosion.**
Symptom: every query returns a large object graph and is slow.
Cause: recursive or large eager relations.
Recovery: remove `eager`, load explicitly, project only needed fields.

**Join plus `take`/`skip` gives surprising results.**
Inspect the SQL. TypeORM may generate a distinct subquery; raw `limit`/`offset` with joins can slice the joined rows instead of the entities.

**Entity serialized directly.**
Symptom: password hashes, internal fields or a circular-structure error in JSON.
Cause: returning entities from controllers.
Recovery: map to a DTO; keep `select: false` as defense in depth, not the only control.

## Transactions and connections

**Write escaped the transaction.**
Cause: using a global repository inside the transaction callback.
Recovery: use the provided manager everywhere.

**Connection pool exhausted.**
Symptom: acquire timeout, requests hanging.
Cause: leaked QueryRunner, long transactions, pool too large for the database, or too many instances.
Recovery: ensure `release()` in `finally`, shorten transactions, size the pool against server limits.

**Deadlock or serialization failure.**
Cause: lock ordering, concurrent updates, high isolation.
Recovery: consistent lock order, smaller transactions, bounded retry with backoff.

## Security

**SQL injection.**
Symptom: user input interpolated into `where`, `orderBy`, `having` or `query`.
Recovery: named parameters (`:name`) with `{ name }`, or driver placeholders for raw queries. Never concatenate input. Test with hostile input.

**Missing tenant predicate.**
TypeORM does not enforce row-level authorization. A global repository call without the tenant filter leaks other tenants' rows. Add the predicate and test it with a second tenant.

## Reporting

When a version, schema owner or production-scale behavior cannot be established, report `blocked` with the missing evidence. Never claim a query plan, benchmark or migration was verified when it was not.
