---
name: spring-boot-data
description: "Use for the persistence layer of a Spring Boot service: JPA entity mapping, Spring Data repositories, transaction boundaries and propagation, optimistic locking, N+1 and fetch strategy, Flyway or Liquibase migrations, connection-pool sizing and JDBC boundaries. Activates when a write disappears after an exception, a lazy association issues hundreds of queries, a migration or ddl-auto setting is about to change a schema, or a pool is exhausted, and produces an explicit mapping, transaction and migration change backed by a SQL-count or row-count test."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: spring-boot
  category: backend
  kind: capability
---

# Spring Boot data

## Purpose and activation

Own the persistence path of a Spring Boot service: the entity model, the repository that loads it, the transaction that writes it, the migration that shapes the schema, and the pool that connects it. The recurring defect is not a missing annotation but a mismatch between what the code believes and what the proxy, the persistence context and the database actually do: a self-invoked `@Transactional` method that never opens a transaction, a lazy association read in a loop, a `save()` on a detached entity that silently selects first, or `ddl-auto=update` drifting the production schema away from the reviewed migrations.

The outcome is a persistence change whose mapping, transaction boundary, generated SQL and migration are stated explicitly and proven by a test that counts rows or queries.

Activate when:

- a `@Transactional` method calls another method on the same bean and the second write is not committed or not rolled back;
- a list or detail endpoint issues far more queries than rows after a lazy association was added;
- a `LazyInitializationException`, a detached-entity surprise or a duplicate select appears in a web path;
- a migration, a baseline, a `ddl-auto` setting or a schema-validation failure is in scope;
- the connection pool is exhausted, a transaction holds a connection across a remote call, or a timeout is needed;
- the request asks to map a relationship, choose fetch strategy, size a page, or design a repository method.

Deactivate once the task is HTTP shape, validation or error mapping (`spring-boot-web`), authentication or authorization (`spring-boot-security`), or database-engine administration (`database`).

Version anchor, verified on 2026-12-08: Spring Boot 4.2.0 (released 2026-11-19) requires Java 17 and supports up to Java 27, on Spring Framework 7.1.0 or newer. Spring Data JPA 4.2.0 is the current line; Hibernate ORM 7.4 (7.4.18.Final on 2026-12-07) implements Jakarta Persistence 3.2 and is the ORM paired with Spring Boot 4.1–4.2. HikariCP 7.1.0 is the current connection pool. These are orientation points, not the project's versions: always discover the installed set from the build file and lockfile.

## When not to use

- **Controller, request validation or problem-details error shape**: use `spring-boot-web`; the persistence layer is not the subject.
- **Filter chain, login, roles or token verification**: use `spring-boot-security`.
- **Actuator, metrics, health, logging or deployment**: use `spring-boot-operations`.
- **Engine-level schema design, index selection, query plans, isolation semantics or vacuum**: use `database`, `database-migrations` or `postgresql-*`; this skill owns the application side and hands engine evidence to those.
- **General transaction theory across engines**: use `database-transactions`; this skill applies it to Spring's proxy model.
- **Java language, records, sealed types or virtual threads**: use `java` (planned) and record the gap.
- **A live data-loss incident**: stabilize and restore with `reliability-incident-response` first; resume the code fix after recovery.

## Project discovery

Record evidence; a memory of "a typical JPA service" is not evidence. Every later recommendation inherits these facts.

| Area | Evidence to collect |
|---|---|
| Versions | Spring Boot, Spring Data JPA, Hibernate ORM, Jakarta Persistence, JDK, database engine and driver from `pom.xml`/`build.gradle`, the lockfile and the startup banner |
| Datasource | URL shape, `spring.datasource.*`, pool implementation and size, timeout, whether a secondary/replica datasource exists |
| JPA settings | `spring.jpa.hibernate.ddl-auto`, `spring.jpa.open-in-view`, `show-sql`, naming strategy, dialect, `properties.hibernate.*` |
| Migrations | Flyway or Liquibase present, location, naming, baseline, applied history, who runs them at deploy |
| Entities | Aggregate roots, relationships and owning sides, fetch types, cascades, `@Version`, embeddables, natural keys, `equals`/`hashCode` |
| Repositories | Interface methods, derived queries, `@Query` (JPQL or native), projections, `Pageable`/`Slice`, Specifications, fragments |
| Transactions | `@Transactional` on services or repositories, propagation, isolation, `readOnly`, rollback rules, self-invocation sites |
| Persistence context | Where entities are loaded and detached, `flush`/`clear`, OSIV on or off, DTO versus entity returned to the web layer |
| Test harness | `@DataJpaTest`, `@SpringBootTest`, Testcontainers, H2 versus the real engine, whether SQL is counted |
| Acceptance | The observable check: a row absent after an exception, a query count, a schema that validates, a migration applied and reversible |

```bash
./mvnw -q dependency:tree -Dincludes=org.springframework.boot,org.hibernate.orm,org.springframework.data  # or gradle dependencies
rg -n "ddl-auto|open-in-view|show-sql|hibernate\.|spring\.datasource|flyway|liquibase" src/main/resources
rg -n "@Transactional|@Entity|@OneToMany|@ManyToOne|@EntityGraph|fetch\s*=|cascade\s*=|orphanRemoval|@Version" src/main/java
```

If the engine, the ORM major or the migration tool cannot be established where the advice depends on it, stop and report the missing evidence.

## Workflow

1. **State the outcome.** One or two sentences: which operation must be correct, and how it is observed (a row count, a query count, a rollback).
2. **Inventory the path.** For the target operation, name the entity graph loaded, the repository method, the transaction owner, the SQL it emits and the migration that created the schema.
3. **Reproduce before changing.** Write or run a `@DataJpaTest` or a slice test that shows the failure: missing row, duplicate select, lazy exception, rollback surprise or pool wait.
4. **Classify the change.** Is it mapping/fetch, transaction/proxy, repository/query, migration/schema or pool/JDBC? Name the sibling concern you are deliberately not touching.
5. **Choose the smallest fix.** Prefer a projection, entity graph, explicit transaction or narrower method over global `EAGER` fetching, `open-in-view` or `ddl-auto=update`.
6. **Migrate safely.** Add a versioned migration; use expand/contract for anything destructive; run it against a disposable database before the app starts.
7. **Verify.** Assert row counts, generated-SQL count and rollback behavior in tests; confirm the entity model validates against the migrated schema.
8. **Report.** State versions, observed SQL, the migration applied, commands run and their results, and what depends on the production engine.

### Decision points

| Symptom | First question | Usual owner |
|---|---|---|
| Write lost after exception | Is the call crossing a proxy, and is the exception checked or runtime? | Transaction / proxy |
| Many queries for one page | Is an association lazy and read in a loop, or is count-query cost the problem? | Mapping / fetch |
| Lazy exception in controller | Is OSIV masking a detached-entity design, or is a DTO missing? | Mapping / boundary |
| Slow or failing deploy | Is `ddl-auto` mutating the schema, or is a migration blocking? | Migration |
| Requests waiting on connections | Is a transaction held across a remote call, or is the pool undersized? | Pool / JDBC |

## Correctness, security and operations

**Correctness.** The persistence context is a first-level cache with dirty checking: an entity loaded and mutated inside a transaction is flushed without an explicit `save()`, and `flush()` only synchronizes SQL, it does not commit. `save()` is `persist` for a new entity and `merge` for one with an id, so saving a detached entity can issue a select before the update. `@Transactional` is proxy-based: a self-invocation, a `final` method, a private method or a call from another thread bypasses it. By default only unchecked exceptions and `Error` roll back; a checked exception commits unless `rollbackFor` is set. Read-only hints are an optimization, not a security boundary.

**Locking.** `@Version` gives optimistic locking: a lost update becomes an `OptimisticLockException` on flush, which must be retried deliberately, not swallowed. Pessimistic locks (`LockModeType.PESSIMISTIC_WRITE`) hold database locks for the transaction's duration and must be short and consistently ordered to avoid deadlock.

**Security.** Return DTO projections, not entities, from the web layer; an entity graph can serialize fields a caller must not see. Authorization must be checked at the resource before the repository call, not inferred from the query. Treat connection strings, migration credentials and SQL logs as secrets; a `show-sql` or bind-parameter log can leak personal data.

**Performance.** Fetch strategy is per-query, not per-entity: a fetch join or `@EntityGraph` fixes a specific path while leaving others lazy. A fetch join on a to-many association with pagination forces in-memory paging or a duplicate-row count, so prefer a two-step `Slice`/id query. Batch fetching (`default_batch_fetch_size`, `@BatchSize`) bounds N+1 without changing the model. Pool size is bounded by the database's connection limit and by the number of app instances: an unbounded pool turns latency into an outage.

**Operations.** Production uses `ddl-auto=validate` or `none` with migrations as the only schema owner. A migration must be immutable once applied; fix forward. Measure pool saturation (active, idle, pending, acquisition time) before resizing, and set a transaction timeout so one slow query cannot hold a connection indefinitely.

**Version-dependent advice.** Spring Boot 3 moved to the `jakarta.*` namespace and Hibernate 6; Hibernate 7.4 targets Jakarta Persistence 3.2. Spring Boot 4 pairs with Spring Data JPA 4.x and Hibernate 7.4. Property names, default `ddl-auto`, and the OSIV default can change between majors: confirm each in the installed version's common-properties appendix before quoting it.

## Failure modes and recovery

- **Self-invocation bypass.** The transactional method is called on `this`, so no proxy is crossed. Detect with a rollback test; fix by moving the method to another bean or injecting the proxy.
- **N+1 explosion.** One query per row after a lazy association is accessed in a loop. Detect by counting SQL in a test; fix with a fetch join, entity graph, batch size or projection, and re-check pagination and count cost.
- **Lazy outside session.** Rendering a detached entity throws `LazyInitializationException`. Fix by fetching inside the service or returning a DTO; do not enable OSIV globally to hide it.
- **Unsafe `ddl-auto`.** `update` silently mutates production and drifts from migrations. Require `validate`/`none` and a reviewed migration.
- **Destructive migration.** A column drop or type change runs before old code is drained, or has no rollback. Use expand/contract, a verified backup and a rehearsal on a restored copy.
- **Pool exhaustion.** Long transactions hold connections while calling remote services. Detect via pool metrics and timeout errors; narrow the transaction and set a timeout.
- **Detached-entity overwrite.** `merge` on a sparse detached object nulls unloaded fields. Load, mutate and flush inside one transaction, or use a targeted update.
- **Unverified claim.** Never report a query count, row count or migration as applied when it was not observed. Mark the work `blocked` and name the missing database or test.

Recovery: stop at the agreed threshold, prefer a forward-repair migration over hand-editing a schema, and label every recommendation that depends on an unverified engine fact as an assumption with the check that would confirm it.

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
./mvnw -q test -Dtest='*RepositoryTest,*ServiceTest'   # or ./gradlew test --tests ...
./mvnw -q spring-boot:run -Dspring-boot.run.profiles=local   # against a disposable database
./mvnw -q flyway:info   # or liquibase status, when configured
```

Add task-specific evidence:

- a rollback test: the write is absent after the exception, present when it should commit;
- a SQL-count assertion for the paginated path, before and after the fix;
- a schema validation run (`ddl-auto=validate`) against the migrated database;
- a migration applied to a disposable database, with the before/after row counts;
- a pool observation under the intended concurrency, or an explicit statement that it was not run.

Complete when versions are recorded; the entity graph, transaction owner, repository method and SQL are mapped; the failure was reproduced before the fix; the migration is versioned and reversible or expand/contract; tests are reported with their result; and residual risk (engine-specific behavior, production data volume) is listed.

## Related first-party skills

Load only what the task needs; family and parent links are advisory, not transitive dependencies.

- `spring-boot` and `spring-boot-architecture` — bootstrap, configuration, beans and profiles that the persistence layer inherits.
- `spring-boot-web` — controller, validation and error mapping; where a DTO boundary or lazy exception surfaces.
- `spring-boot-security` — method security and data-access authorization.
- `database`, `database-migrations`, `database-transactions` — engine-neutral schema, migration sequencing and transaction theory.
- `postgresql`, `postgresql-queries`, `postgresql-concurrency` (when PostgreSQL is the engine) — plan reading, isolation and lock evidence.
- `backend`, `backend-data-access` — service-side data-access boundaries and pooling.
- `testing`, `testing-integration` — test strategy and Testcontainers harness design.
- `java` (planned), `kotlin` (planned) — language features in entities and services; record the gap rather than inventing guidance.

## External recommendations

None. Persistence behavior is defined by Spring Data JPA, Jakarta Persistence, Hibernate ORM and the database engine; no external skill is required, bundled or silently applied. First-party fallback: this skill, its references and the related skills above.

## Sources

- Spring Boot 4.2.0, *System Requirements* (Java 17–27, Spring Framework 7.1.0+). https://docs.spring.io/spring-boot/system-requirements.html — accessed 2026-12-08.
- Spring Boot project page, 4.2.0. https://spring.io/projects/spring-boot — accessed 2026-12-08.
- Spring Data JPA project page, 4.2.0. https://spring.io/projects/spring-data-jpa — accessed 2026-12-08.
- Hibernate ORM, *Releases* (7.4 latest stable, 8.0 in development; Jakarta Persistence 3.2 for 7.4). https://hibernate.org/orm/releases/ — accessed 2026-12-08.
- Spring Framework project page, 7.1.0. https://spring.io/projects/spring-framework — accessed 2026-12-08.
- Spring Boot, *SQL Databases* and *Data Access how-to*. https://docs.spring.io/spring-boot/reference/data/sql.html and https://docs.spring.io/spring-boot/how-to/data-access.html — accessed 2026-12-08.

The dated register with per-claim anchors is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Mapping and fetch](references/mapping-and-fetch.md) | Designing entity relationships, identity, cascades, fetch strategy, projections or batch fetching, or diagnosing N+1 |
| [Transactions and proxies](references/transactions-and-proxies.md) | Choosing propagation, isolation or rollback rules, debugging a lost write, or reasoning about the persistence context and locking |
| [Repositories and migrations](references/repositories-and-migrations.md) | Writing derived queries, `@Query`, projections, pagination or Specifications, and planning Flyway/Liquibase changes and schema validation |
| [Failure modes](references/failure-modes.md) | A persistence symptom needs a cause, a detection method and a safe recovery path |
| [Sources](references/sources.md) | Confirming a version, default or page behind a claim, or recording review evidence |
