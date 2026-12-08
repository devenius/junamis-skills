# Repositories and migrations

## When to load this reference

Load when writing or reviewing Spring Data repository methods, projections, pagination or Specifications; or when planning Flyway/Liquibase migrations, schema validation, baselining or an expand/contract change.

## Repository design

- **Derived queries** are expressive but fragile: a long method name is a query you cannot read. Switch to `@Query` when the name exceeds a few predicates or the intent is unclear.
- **`@Query`**: prefer JPQL for portability; a native query is justified when it uses engine features, but it bypasses the provider's entity mapping and fetch handling. Bind parameters (`:name`), never concatenate input into the query string.
- **Projections**: interface, record/class DTO via constructor expression, or dynamic `Tuple`. Project to reduce columns and to keep entities out of the web layer.
- **Pagination**: `Page<T>` runs an extra count query; `Slice<T>` avoids it when only "is there a next page" matters; `List<T>` with `Pageable` is unbounded without a limit. Inspect the generated count query for fetch joins.
- **`Specification`/Criteria** for dynamic filters; keep the repository interface readable and move composition into a helper.
- **Custom fragments**: declare `XxxRepositoryCustom`, implement it with `EntityManager`, and let `XxxRepository extends JpaRepository<Entity, Id>, XxxRepositoryCustom` compose them.
- **`@Modifying`** bulk updates bypass the persistence context: set `clearAutomatically`/`flushAutomatically` deliberately and re-read after.
- **Return types**: `Optional<T>` for a single optional row, never `null`; a stream must be consumed inside the transaction.

## Migrations

Choose one owner of schema changes and make it the only owner.

| Tool | Model | Notes |
|---|---|---|
| Flyway | Versioned SQL (and Java) migrations, `V<version>__<name>.sql` | Deterministic SQL, easy review; repeatable `R__` scripts for views |
| Liquibase | Changelog changesets (XML/YAML/JSON/SQL), `changelog-master` | Database-agnostic, rollback blocks, contexts/labels |

Rules:

1. **Migrations are the schema owner in production.** Set `spring.jpa.hibernate.ddl-auto=validate` (or `none`) there. `update` is for a throwaway local database at most; `create-drop` is for tests.
2. **Never edit an applied migration.** Add a new one; `flyway validate`/Liquibase checksums will reject edits anyway.
3. **Baseline an existing schema deliberately.** Generate a baseline migration from the current schema, record the baseline version, and make sure the history table matches reality before enabling validation.
4. **Expand/contract for destructive or incompatible change:** add the new column/table and backfill, dual-write/read-compatibly, switch readers, then drop the old one in a later release. A drop or type change in the same release as the code change can break the still-running old version.
5. **Keep migrations idempotent where the tool allows** and give each a clear, unique version. Avoid mixing unrelated changes in one migration.
6. **Rollback:** Flyway's community `undo` is limited; Liquibase rollback needs explicit blocks. If there is no automated rollback, document the forward-repair migration and the backup/restore step.
7. **Data migrations are not DDL:** bound batches, avoid a single unbounded `UPDATE`, and watch locks and replication lag.

## Schema validation and naming

- `ddl-auto=validate` fails startup when the entity mapping and the migrated schema disagree (column missing, type mismatch, wrong nullability). Treat that failure as a real drift signal, not something to silence.
- Pin the naming strategy (`spring.jpa.hibernate.naming.physical-strategy`) so the generated names match the migration, rather than letting a default change rename tables.
- Explicit `@Table`/`@Column` names for anything the migration creates by hand.
- In a mixed-version deploy, the database is used by old and new code at once; the migration must be compatible with both.

## Testing

- `@DataJpaTest` is a slice: it auto-configures JPA, an embedded database by default (replace it with Testcontainers for a real engine), and rolls back each test. Use `TestEntityManager` for setup and `entityManager.flush()`/`clear()` to force real SQL before asserting.
- A test that never flushes asserts on the persistence context, not the database. Flush and clear before a count or re-read.
- `@Transactional` on a test rolls back by default; a test of real commit behavior needs `@Commit` or `TransactionTemplate`.
- Testcontainers with `@ServiceConnection` (Spring Boot 3.1+) wires the container to the datasource without hand-written properties; confirm the module and the installed Boot version.
- Run migrations in the test too (`flyway`/`liquibase` enabled) so the test schema is the migrated schema, not a generated one.

## Verification

- `flyway:info` / `liquibase status` shows no pending or failed changes after deploy.
- `ddl-auto=validate` starts cleanly against the migrated database.
- A migration rehearsal on a restored copy: before/after row counts and a rollback or forward-repair exercise.
