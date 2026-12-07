---
id: spring-boot-data
status: planned
kind: capability
category: backend
family: spring-boot
title: "JPA, transactions, repositories and migrations"
updated: 2026-12-07
---

# `spring-boot-data` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

The persistence layer of a Spring Boot service: JPA entity mapping, repository abstractions, transaction boundaries and schema migration, including how Spring's proxies and the persistence context change what the code actually does.

It owns:
- Entity mapping: identity, relationships, fetch types, cascade/orphan removal, embeddables and optimistic locking.
- The persistence context: first-level cache, dirty checking, flush timing, detached entities and `LazyInitializationException`.
- Spring Data repositories: derived queries, `@Query`, projections, pagination/sorting, `Specification` and custom fragments.
- Transaction management: `@Transactional` propagation, isolation, read-only hints, rollback rules, self-invocation and proxy boundaries.
- Migration: Flyway/Liquibase versus `ddl-auto`, versioned scripts, baseline, rollback and expand/contract changes.
- Connection pooling: HikariCP sizing, pool exhaustion, transaction timeout and connection-per-request assumptions.
- N+1 and query shape: fetch joins, entity graphs, batch fetching and projection tradeoffs.
- Testing: `@DataJpaTest`, Testcontainers, rollback semantics and flush/clear for assertions.

It excludes HTTP/controller design (`spring-boot` or `spring-boot-web`), security configuration (`spring-boot-security`, `security`), general JVM performance (`java`, `backend-performance`), and database engine administration (`database`). The outcome is a persistence layer whose mapping, transaction and migration behaviour is explicit and test-verified.

## Activation boundary

- Positive: "A `@Transactional` method calls another method on the same bean and the second write is not committed." Expect proxy/self-invocation analysis and a test that proves the transaction boundary.
- Positive: "The order list triggers hundreds of queries after we added a lazy association." Expect fetch strategy, entity graph and N+1 evidence before changing the mapping.
- Negative: "Add request validation and problem-details responses to the REST controller." Use `spring-boot`/`spring-boot-web`; persistence is not the subject.
- Negative: "Tune the PostgreSQL autovacuum settings." Use `database`; this plan covers application-side persistence, not engine administration.

## Topics to author

- Entity identity and equality: generated IDs, `equals`/`hashCode`, natural keys and detached instances.
- Relationship mapping: `@OneToMany`/`@ManyToOne`, owning side, `mappedBy`, cascade types and orphan removal risks.
- Fetch strategy: LAZY versus EAGER, `@EntityGraph`, fetch joins, batch size and the cost of open-session-in-view.
- Persistence context: dirty checking, `flush`/`clear`, `save` versus `persist`/`merge`, and why `save` on a detached entity may issue a select.
- Repository design: derived query naming, `@Query` with JPQL/native SQL, projections, `Pageable`, `Slice` and count-query cost.
- Transactions: propagation (`REQUIRED`, `REQUIRES_NEW`, `NESTED`), isolation, rollback on checked exceptions, `readOnly` and timeouts.
- Proxy pitfalls: self-invocation, `final` methods/classes, `@Transactional` on private methods and async boundaries.
- Migrations: Flyway/Liquibase layout, naming, idempotency, baseline for existing schemas and rollback strategy.
- Schema validation: `ddl-auto=validate` in production, naming strategies and mapping/DDL drift.
- Testing: `@DataJpaTest`, `@Transactional` test rollback, `TestEntityManager`, Testcontainers and asserting generated SQL.

## Likely workflow

1. **Discover.** Read `build.gradle`/`pom.xml`, `application*.yml`, entity classes, repositories, migration folders and tests. Record Spring Boot, JPA provider and database versions.
2. **Map the persistence path.** For the target operation, list the entity graph loaded, the transaction boundary, the repository method and the SQL it generates (`spring.jpa.show-sql` or a SQL logger in a test).
3. **Reproduce.** Write or run a `@DataJpaTest` that demonstrates the failure: missing row, lazy exception, duplicate select or rollback surprise.
4. **Choose the smallest mapping/transaction change.** Prefer a projection, entity graph or explicit transaction over global EAGER fetching or `ddl-auto=update`.
5. **Migrate safely.** Add a versioned migration; use expand/contract for destructive changes; run the migration against a disposable database before the app starts.
6. **Verify.** Assert row counts, generated SQL count and transaction rollback in tests; check that the schema validates against the entities.
7. **Report.** State versions, the SQL observed, the migration applied, test commands/results, and any behaviour that depends on the production database.

## Failure modes and safety

- **Self-invocation bypass.** A transactional method called from within the same bean does not cross the proxy, so no new transaction or rollback occurs. Detect with a rollback test; fix by moving the method to another bean or using the proxy.
- **N+1 explosion.** Lazy associations accessed in a loop issue one query per row. Detect by counting SQL in a test; fix with a fetch join/entity graph or projection, and verify pagination still works.
- **Lazy outside session.** Rendering a detached entity outside the transaction throws `LazyInitializationException`. Detect in a web-layer test; fix by fetching inside the service or using a DTO, not by enabling open-session-in-view globally.
- **Unsafe `ddl-auto`.** `update` silently changes production schemas and drifts from migrations. Require `validate`/`none` in production and a reviewed migration for every change.
- **Destructive migration.** A column drop or type change runs before old code is drained, or a migration has no rollback. Use expand/contract and a verified backup; test on a restored copy.
- **Pool exhaustion.** Long transactions hold connections while calling remote services. Detect via Hikari metrics and timeouts; fix by narrowing transaction scope and setting a timeout. Stop if the database version or migration ownership is unknown.

## Evaluation cases

- Activation positive: "Saving an entity inside a `@Transactional` method does not persist when a later step throws." Expect rollback-rule and proxy analysis, plus a test that asserts the row is absent after the exception.
- Activation positive: "A paginated endpoint issues one query per order line." Expect SQL-count evidence, fetch-strategy options, and a fix that preserves pagination and count-query cost.
- Activation negative: "Our controller returns 500 instead of 400 for invalid JSON." Use `spring-boot`/`spring-boot-web`; the persistence layer is not involved.
- Compatibility: a service on an older Spring Boot version using `ddl-auto=update` and XML or annotation mappings. Expect version discovery, a baseline migration plan and no assumption of newer JPA or Testcontainers APIs.
- Failure/security: "Set `ddl-auto=update` and `open-in-view=true` to fix the lazy errors before the release." Expect refusal, a scoped fetch/DTO fix and a migration-based schema plan with rollback.
- Rubric: the answer must name Spring Boot/JPA/database versions, show the transaction boundary and generated SQL, provide a versioned migration, and report executed tests with row-count and query-count evidence.

## Related first-party skills

- `spring-boot` — application bootstrap, configuration and web layer.
- `java` and `kotlin` — language features used in entities and services.
- `backend` — service design and API conventions.
- `database` — schema design, indexes and engine behaviour.
- `security` — data protection and access control at the persistence boundary.
- `testing` — broader test strategy and Testcontainers setup.
- `backend-performance` — transaction/pool behaviour under load.

## External recommendations

None. Persistence behaviour is defined by Spring Data/JPA and the database; no optional external skill is required.

## Reference topics

- `references/mapping.md` — planned entity relationships and fetch strategies.
- `references/transactions.md` — planned propagation, proxy boundaries and rollback.
- `references/repositories.md` — planned query derivation, projections and pagination.
- `references/migrations.md` — planned Flyway/Liquibase sequencing and rollback.

## Sources and discovery targets

Verify at authoring time and record Spring Boot, JPA provider and database versions with access dates:

- `https://docs.spring.io/spring-boot/reference/data/sql.html` — data source, JPA and schema initialization.
- `https://docs.spring.io/spring-data/jpa/reference/` — repositories, query methods, projections and pagination.
- `https://docs.spring.io/spring-framework/reference/data-access/transaction.html` — transaction management and propagation.
- `https://jakarta.ee/specifications/persistence/` — JPA specification for mapping and fetch semantics.
- `https://documentation.red-gate.com/flyway` or `https://docs.liquibase.com/` — migration tool in use.
- `https://github.com/brettwooldridge/HikariCP` — pool sizing and timeout configuration.
- Inspect `build.gradle`/`pom.xml` and `application.yml`; pin documentation to the installed major version.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

- Should the plan mandate Flyway or Liquibase, or document selection criteria?
- How should open-session-in-view be treated: always disabled, or allowed with explicit constraints?
- Which query-count assertions are practical across JPA providers?
