# Engine translation

## When to load this reference

Load when a logical model must become definitions for the detected engine, or when a reviewer needs to know whether an invariant can be declarative on PostgreSQL, MySQL, SQLite or MongoDB. Load it before promising a constraint form; verify every item on the installed major.

Start by recording the exact engine and version. Managed services restrict extensions, superuser access and some settings, so a feature that exists upstream may be unavailable.

## Translation matrix

| Logical need | PostgreSQL | MySQL / InnoDB | SQLite | MongoDB |
|---|---|---|---|---|
| Required value | `NOT NULL` | `NOT NULL` | `NOT NULL` | `$jsonSchema` `required` |
| Range or shape rule | `CHECK` (passes on `NULL`) | `CHECK` (enforced in 8.0.16+; verify target) | `CHECK` (verify version) | `$jsonSchema` / query validator |
| Unique business key | `UNIQUE`, `PRIMARY KEY` | `UNIQUE`, `PRIMARY KEY` | `UNIQUE`, `PRIMARY KEY` | Unique index |
| Conditional uniqueness | Partial unique index | Functional index or generated column workaround | Partial index | Partial unique index |
| Parent must exist | `FOREIGN KEY` | `FOREIGN KEY` (InnoDB) | `FOREIGN KEY`, off by default per connection | Application-enforced; no joins |
| Non-overlap | `EXCLUDE` (GiST, often `btree_gist`) | Not declarative; conflict row or trigger | Not declarative; trigger or conflict row | Not declarative; application or schema design |
| Deferred check | Deferrable FK/unique/exclusion; `CHECK` cannot be deferred | No deferred checks; FK checks immediate | Deferrable FK if declared | Not applicable |
| Enum | Lookup table or enum type | `ENUM` or lookup table | Lookup table plus `CHECK` | String plus validator |
| Exact money | `numeric(p,s)` | `DECIMAL(p,s)` | `NUMERIC` affinity is not exact typing | `Decimal128` |
| Zone-aware instant | `timestamptz` | `TIMESTAMP` semantics depend on session zone; store UTC deliberately | Text/ISO-8601, integer epoch or Julian; no native type | BSON `Date` (UTC) |
| Case-insensitive key | `citext` extension or functional unique index | Collation on column | `COLLATE NOCASE` | Collation on index |
| Soft-delete uniqueness | Partial unique index `WHERE deleted_at IS NULL` | Generated column plus unique index | Partial index | Partial unique index |

## PostgreSQL notes

- Unique and primary-key constraints create their own B-tree. A separate index on the same columns is redundant unless it differs in predicate, opclass or ordering.
- A foreign key does not create an index on the referencing columns. Add one when parent deletes or updates would scan the child.
- `CHECK` is satisfied by `NULL`; it cannot reference other rows, and it assumes immutability. Express cross-row rules with unique, exclusion or foreign-key constraints instead.
- Exclusion constraints enforce overlap and other pairwise rules; they need an appropriate index method and operator class.
- Partial unique indexes enforce "one active row" rules. The predicate must match the write path.
- `NULLS NOT DISTINCT` is available on PostgreSQL 15 and later; verify before relying on it for unique semantics.
- Deferrable constraints exist for foreign keys, unique and exclusion constraints; `CHECK` is immediate. Deferral changes when the error appears, not whether concurrent conflicts happen.
- Generated columns, identity columns and `uuidv7()` are version-gated. Confirm the target release.

## MySQL notes

- InnoDB is the presumed engine for foreign keys and transactions; confirm with `SHOW TABLE STATUS` rather than assuming.
- `CHECK` constraints are parsed but not enforced before 8.0.16. On an older server, a `CHECK` is documentation only; enforce in the application or with a trigger and say so.
- MySQL has no deferred constraint checks. A multi-statement load that temporarily violates a foreign key must order statements or disable checks deliberately, with a recovery plan.
- InnoDB's default isolation is repeatable read with next-key locking. That affects write concurrency, not the logical model, but it changes how a conflict row behaves.
- A unique index treats `NULL` values as distinct; decide whether that matches the rule.
- Foreign keys require matching types and, for non-primary keys, an index on the referenced columns. Verify the exact requirement on the target version.
- Online DDL and instant column operations are version- and operation-specific; never assume a metadata-only change.

## SQLite notes

- SQLite uses type affinity, not rigid typing, unless the table is `STRICT` (3.37.0+). A column can store a different storage class than its declared type; add checks when that matters.
- Foreign keys are disabled by default per connection. `PRAGMA foreign_keys = ON` must run on every connection, and it cannot be changed mid-transaction.
- `ALTER TABLE` is limited: rename table/column, add column, drop column on versions that support it. Most other changes require a table rebuild with data copy, which belongs to `database-migrations`.
- There is no native date/time type; choose text ISO-8601, integer epoch or Julian day and enforce one format.
- `INTEGER PRIMARY KEY` is the rowid alias. `WITHOUT ROWID` tables change index and key behavior; choose deliberately.
- Partial indexes are supported and are the usual way to enforce soft-delete uniqueness.
- Constraints and triggers are enforced per connection; a tool that opens the file without foreign keys can still create orphans.

## MongoDB notes

- `$jsonSchema` validation applies to inserts and updates according to `validationLevel`; it is not a relational constraint and does not create uniqueness or references.
- Uniqueness requires a unique index. A unique index on a missing field treats missing as null in some contexts; verify the exact behavior.
- There are no foreign keys. Embed data that is always read together and bounded; reference data that is large, shared or independently updated, and enforce existence in the application.
- Multi-document transactions require a replica set or sharded cluster, not a standalone server. Design most invariants to fit one document.
- A document has a size limit (16 MiB at the time of writing); unbounded arrays are a modeling defect.
- `_id` is unique per collection. Do not reuse it as a cross-collection foreign key without an application rule.
- Schema validation is not a migration: existing documents are not rewritten when the validator changes unless the validation level and update path say so.

## Choosing the enforcement point

1. Use a type or `NOT NULL` when it expresses the rule.
2. Use `CHECK` for row-local rules that the engine actually enforces.
3. Use unique, partial unique, foreign key or exclusion for cross-row and cross-table rules.
4. Use a trigger only when no declarative form exists; document lock and concurrency behavior and test concurrent writers.
5. Use an application check only when the race is acceptable or the rule is external; record the residual risk and a reconciliation.

Never translate an invariant into a form the engine does not enforce and call it enforced. "Documented in a comment" is not an enforcement mechanism.

## Version verification checklist

- [ ] Engine name, major and minor recorded from the server, not from a package file.
- [ ] Managed-provider restrictions checked for extensions, superuser and settings.
- [ ] Every constraint form used exists and is enforced on that version.
- [ ] Deferrability and `NULL` semantics confirmed for the exact form.
- [ ] Online or concurrent DDL path identified for any live change.
- [ ] Behaviour of the driver or ORM does not silently bypass the constraint.

## Sources

- PostgreSQL 19, *Constraints*, accessed 2026-12-08: https://www.postgresql.org/docs/current/ddl-constraints.html
- MySQL 8.4 Reference Manual, *CHECK Constraints*, accessed 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/create-table-check-constraints.html
- MySQL 8.4 Reference Manual, *InnoDB Locking*, accessed 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html
- SQLite, *Datatypes In SQLite* (updated 2026-12-05), accessed 2026-12-08: https://sqlite.org/datatype3.html
- SQLite, *Foreign Key Support* (updated 2026-12-05), accessed 2026-12-08: https://sqlite.org/foreignkeys.html
- MongoDB, *Schema Validation*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/core/schema-validation/
