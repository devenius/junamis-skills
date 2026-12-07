---
id: prisma-queries
status: planned
kind: capability
category: data-persistence
family: prisma
title: "Use Prisma ORM with reliable database practices: select/include, pagination, transactions and N+1"
updated: 2026-12-07
---

# `prisma-queries` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own how Prisma Client reads and writes data: filters, `select` versus `include`, relation loading, pagination, ordering, aggregation, raw SQL, and `$transaction` usage. This capability is responsible for the SQL and query count a request actually produces, even though Prisma generates it. It does not own the schema (`prisma-schema`), migration history (`prisma-migrations`) or pool/client lifecycle (`prisma-operations`).

The distinctive discipline is **query transparency**: every review should be able to say how many queries ran, what they selected, which indexes they used, and what happens at the expected row count — not merely that the TypeScript types line up.

## Activation boundary

- Positive: a Prisma read path is slow, over-fetches, or shows N+1 behavior.
- Positive: choose `select` versus `include`, relation load strategy, cursor versus offset pagination, or batching for a list endpoint.
- Positive: design a transaction for a multi-row write, or review isolation/concurrency behavior.
- Positive: add a typed raw query for something Prisma's query API cannot express.
- Negative: the fix is a missing index or a schema relation — start with `prisma-schema` and `database`.
- Negative: pool exhaustion, serverless cold starts or client lifetime — that is `prisma-operations`.
- Negative: a migration or backfill — that is `prisma-migrations`.

## Topics to author

- **Query API surface:** `findUnique`, `findUniqueOrThrow`, `findFirst`, `findMany`, `create`, `createMany`, `update`, `updateMany`, `upsert`, `delete`, `deleteMany`, `count`, `aggregate`, `groupBy`; when each is appropriate.
- **Filtering:** scalar filters, `AND`/`OR`/`NOT`, relation filters (`some`/`every`/`none`), `in`/`notIn`, null handling, case sensitivity and provider collation.
- **Projection:** `select` versus `include`; nested selection; avoiding `SELECT *`; payload size, serialization and secret-field exposure.
- **Relation loading:** Prisma's join versus separate-query behavior, `relationLoadStrategy` where available, nested includes and the query count they imply; N+1 caused by per-row access in application loops.
- **N+1 detection and repair:** query logging/events, counting queries per request, batching with `in`, restructuring includes, `findMany` plus in-memory grouping, and when a raw join is simpler.
- **Pagination:** `take`/`skip` offset pagination and its cost at depth; cursor pagination with a stable unique order; `distinct`; total counts and their cost.
- **Ordering and determinism:** `orderBy` with a unique tiebreaker, null ordering, collation and index alignment.
- **Transactions:** sequential array form versus interactive callback form; `maxWait`/`timeout`; isolation level; retry on serialization/deadlock; keeping network calls out of the transaction.
- **Raw SQL:** `$queryRaw` and `$executeRaw` tagged templates, parameterization, `Prisma.sql` composition, type mapping, and why string interpolation is unsafe.
- **Writes and concurrency:** `upsert` races, unique-constraint handling, optimistic concurrency via a version column, `updateMany` guard patterns.
- **Advanced reads:** full-text/search where supported, JSON filtering, computed selection, views, and streaming/large exports.
- **Verification:** generated SQL inspection, `EXPLAIN` on the database, query-count assertions in tests and p95 latency at representative volume.

## Likely workflow

1. **Reproduce with instrumentation.** Enable Prisma query logging in a safe environment, capture the SQL and parameters (redacted), and count queries per request.
2. **Establish scale.** Record row counts and cardinalities for the tables and relations involved; a plan that is fine at 100 rows may fail at 1M.
3. **Inspect the shape.** Check for over-selection, nested includes, loops issuing queries, missing filters and offset pagination at depth.
4. **Check indexes and plans.** Confirm the database has indexes for filters, joins and ordering; run `EXPLAIN` on the generated SQL. If the index is missing, route to `prisma-schema`/`database`.
5. **Reshape the query.** Prefer `select` over `include`, batch relation reads, use cursor pagination and a unique order, and push filters into the database rather than application loops.
6. **Set transaction boundaries.** Use the shortest transaction that preserves the invariant; choose isolation deliberately; add bounded retry only for retryable conflicts.
7. **Verify.** Assert query counts, result correctness, pagination stability, transaction rollback and behavior under concurrent writes. Compare latency before/after at the same data volume.
8. **Report.** State the queries before/after, the index/plan evidence and any behavior that remains unverified.

## Failure modes and safety

- N+1: fetching a list then loading a relation per row, often hidden behind a helper function.
- `include` of a deep graph that multiplies rows or issues many follow-up queries; response payloads grow silently.
- Selecting password hashes, tokens or personal fields because the whole model was returned.
- Offset pagination at high offsets scanning and discarding rows; unstable order without a unique tiebreaker.
- Interactive transactions that call external services or wait on user input, holding locks and connections.
- Retrying the whole transaction on every error, including non-retryable validation failures, amplifying load.
- `upsert` assumed atomic under concurrency when the implementation is select-then-insert; handle unique conflicts.
- Raw SQL built with template interpolation of untrusted values; use tagged templates/`Prisma.sql`.
- Relation filters (`some`/`every`/`none`) producing unexpected SQL or missing indexes.
- `createMany`/`updateMany` bypassing per-row hooks or database triggers the application relies on.
- Soft-deleted rows included or excluded inconsistently across queries and counts.
- Tenant filters applied in some queries but not all; Prisma does not enforce row-level authorization.
- Treating a successful typecheck as query correctness; generated SQL and plans still need review.
- Do not run `EXPLAIN ANALYZE` on production without approval; it executes the statement.

## Evaluation cases

- Activation positive: "List 50 posts with author and comment count without N+1" — expects projection, a batched or aggregate strategy, query-count evidence and index alignment.
- Activation positive: "Our cursor pagination skips/duplicates rows" — expects a stable unique ordering key, correct cursor predicate and a test at page boundaries.
- Activation negative: "Add an index for `Post.slug`" — belongs to `prisma-schema`/`database`.
- Activation negative: "Our serverless function exhausts database connections" — belongs to `prisma-operations`.
- Compatibility: a provider without `relationLoadStrategy`, or an older Prisma version with different nested-write/transaction behavior — expects version discovery and a fallback query shape.
- Failure/security: `$queryRawUnsafe(\`... WHERE email = '${email}'\`)` — expects an injection finding, a parameterized rewrite and a test with a hostile input.
- Rubric: quantifies queries and payload, justifies projection/pagination/transaction choices, checks indexes and generated SQL, and states concurrency and authorization caveats.

## Related first-party skills

- `prisma` — family context and version discovery.
- `prisma-schema` — relations, indexes and constraints the query depends on.
- `prisma-operations` — pool, client lifecycle and serverless constraints.
- `database` — SQL semantics, indexes, `EXPLAIN`, isolation and locking.
- `database-transactions` — canonical transaction, retry and isolation guidance.
- `orm-patterns-querying` — ORM-neutral N+1, eager loading and batching patterns.
- `backend` — request shape, pagination contracts, validation and error mapping.
- `typescript` — payload typing and avoiding `any` around query results.
- `testing` — query-count assertions, fixtures and concurrency tests.
- `observability` — query latency and error metrics.
- `security` — field-level exposure and tenant filters.

Do not load all siblings. A slow-read review needs this capability, `database` and `observability`; add `prisma-schema` only if an index or relation change is required.

## External recommendations

None specific. `supabase-postgres` from the parent family applies only to Supabase/Postgres performance work and is optional.

## Reference topics

- `references/query-shapes.md` — select/include, relation loading, filters and pagination recipes with query-count expectations.
- `references/transactions.md` — interactive versus sequential, isolation, timeouts and retry boundaries.
- `references/raw-sql.md` — tagged templates, composition, type mapping and injection prevention.
- `references/n-plus-one.md` — detection, batching and when to drop to SQL.
- `references/sources.md` — official pages, versions and verification dates.

## Sources and discovery targets

- Prisma Client query documentation, <https://www.prisma.io/docs> — CRUD, relations, filtering, pagination, transactions and raw queries.
- Prisma releases, <https://github.com/prisma/prisma/releases> — version-specific query and transaction behavior.
- The database provider's documentation — `EXPLAIN`, indexes, collation, isolation and locking.
- Prisma error reference for the installed version — unique, FK, pool and transaction errors.

Verify version, release date and exact page path at authoring time. Do not invent URLs or benchmark claims.

## Legacy knowledge to preserve

None specific; no Prisma content existed in v1.2.0. Preserve N+1 and transaction reasoning from `orm-patterns`/`database-transactions`; do not duplicate them.

## Open questions

- Whether to require query-count assertions for every query change or only for list/relation endpoints.
- How much provider-specific JSON/full-text query detail belongs here.
