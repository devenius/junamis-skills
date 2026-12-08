---
name: orm-patterns
description: "Use for ORM-neutral architecture questions that span more than one concern or ORM: choosing between data mapper and active record, deciding unit-of-work and session scope, diagnosing lazy versus eager loading and N+1 behavior, setting repository boundaries, reviewing generated SQL, or comparing Prisma, Drizzle, TypeORM and SQLAlchemy. Discovers the concrete ORM, version, language and database first, then selects the smallest useful child instead of restating one tool's API as universal."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: orm-patterns
  category: data-persistence
  kind: domain
---

# ORM patterns

## Purpose and activation

Give a portable model of what an ORM actually does, so a decision about
object state, loading, transaction scope or schema ownership can be made
without hiding the database underneath. The value is a comparison model:
the same pattern has different defaults, failure modes and escape hatches in
each framework, so every answer names the concrete ORM and version first.

Activate when:

- the question is architectural and not tied to one ORM: entity lifecycle,
  identity map, unit of work, eager versus lazy loading, N+1, transaction
  boundaries, repository boundaries or generated SQL;
- two ORMs or two data-access styles are being compared or reconciled
  (for example TypeORM plus raw SQL, or SQLAlchemy sync plus async);
- a team is choosing an ORM and needs criteria beyond syntax;
- a symptom could belong to several children and no single one owns it.

Deactivate once the task resolves to one concern; load that child directly.

## When not to use

| Concern | Use instead |
|---|---|
| A concrete ORM's schema, query or migration API | That family and its child (`prisma-queries`, `typeorm-entities`, `sqlalchemy-models`, `drizzle-schema`) |
| Raw SQL, indexes, plans or isolation with no ORM layer | `database`, `database-performance`, `database-transactions` |
| Framework-specific data fetching (server components, dependency injection) | The framework skill plus `backend-data-access` |
| Entity mapping, cascade or concurrency detail | `orm-patterns-mapping` |
| N+1, loading, projections or query transactions | `orm-patterns-querying` |
| Migration tooling, drift or expand/contract | `orm-patterns-migration` |
| Authorization policy, tenant isolation or secret exposure | `security`, `authentication-authorization` |

## Project discovery

Record evidence before giving pattern advice. "ORM" is not a version.

| Area | Evidence to collect |
|---|---|
| ORM and version | Package/declared version from a manifest or lockfile; whether a release candidate is in use. |
| Language and runtime | TypeScript/Node or Python; sync or async; process model (server, worker, serverless). |
| Database | Engine and server version, pooler, replicas, isolation default. |
| Framework | How request scope, dependency injection and transaction boundaries are provided. |
| Session/context model | Where the session, client or EntityManager is created, shared and closed. |
| Mapping | Entities/models, relation ownership, cascade, soft delete, inheritance, converters. |
| Queries | Logging, query count, top paths, raw SQL, eager/lazy defaults. |
| Migrations | Tool, migration table, generated versus hand-written, who applies them. |
| Acceptance | Query count, p95 latency, zero cross-request state, migration proven on a copy. |

```bash
# TypeScript
rg -n '"prisma"|"@prisma/client"|"drizzle-orm"|"drizzle-kit"|"typeorm"' package.json pnpm-lock.yaml
# Python
rg -n 'sqlalchemy|alembic|asyncpg|psycopg' pyproject.toml requirements*.txt poetry.lock uv.lock
```

## Workflow

1. **Name the concrete stack.** ORM, version, language, database, framework
   and sync/async model. If any is missing, ask or record it as an assumption.
2. **Locate the symptom.** Decide whether it is mapping/lifecycle,
   query/loading, transaction scope, migration or plain database behavior.
3. **Make behavior visible.** Capture generated SQL with parameters redacted,
   query counts, object state and transaction boundaries before changing anything.
4. **Choose the pattern deliberately.** Prefer explicit loading and explicit
   transaction scope; treat lazy loading as a convenience with a cost, not as
   an architecture.
5. **Check the ORM's defaults.** Eager/lazy defaults, cascade,
   `synchronize`/`db push`/`create_all`, `expire_on_commit`, relation load
   strategy and flush timing differ by tool and version.
6. **Verify at realistic scale.** A passing unit test with ten rows does not
   prove a loading or index decision.
7. **Record ownership.** State what the ORM owns, what the database owns, and
   what the application must still enforce (authorization, tenant filters,
   invariants).

### Child selection

| Child | Select when | Do not select when |
|---|---|---|
| `orm-patterns-mapping` | Entity identity/lifecycle, unit of work, relationships, cascade, concurrency or DTO boundaries. | The mapping is fine and the problem is query shape or migration. |
| `orm-patterns-querying` | N+1, eager/lazy loading, batching, projections, pagination, transaction scope or generated-SQL review. | The problem is schema evolution or object state. |
| `orm-patterns-migration` | Migration tooling, generated DDL review, drift, compatibility or expand/contract. | The task is runtime behavior of an already-migrated schema. |

### Composition examples

- **Slow list endpoint with 300 queries**: this family, then `orm-patterns-querying`; add `database-performance` only if a plan or index is implicated.
- **Choosing an ORM for a new service**: this family alone, then the chosen ORM family for implementation detail.
- **Mixed TypeORM and raw SQL writes**: this family for the boundary, then `orm-patterns-mapping` and `orm-patterns-querying`.
- **Renaming a mapped column during a rolling deploy**: `orm-patterns-migration` plus `database-migrations`.

## Correctness, security and operations

### Correctness

- An entity is not a row and a row is not an entity. Identity, nullability,
  collections and inheritance do not map one-to-one; name where the model
  diverges instead of assuming the ORM removes the gap.
- A session is a transaction-scoped identity map, not a safe global cache.
  Sharing it across requests, threads or async tasks leaks state and breaks isolation.
- `flush` is not `commit`, and a rollback does not restore in-memory state.
- Constraints belong in the database. ORM validation and hooks can be
  bypassed by bulk operations and raw SQL.

### Security

- Entities are not API contracts. Serializing them directly can leak password
  hashes or internal flags, and can trigger lazy loads after authorization was decided.
- Tenant and authorization filters are application or database policy, not an
  ORM guarantee. Check them at the query that loads the data, not only at the
  parent object.
- Treat generated SQL and logs as potentially sensitive; redact parameters.

### Performance

- Measure query count, rows returned and plan before changing anything. The
  ORM is often not the bottleneck; a missing index or a serializer loop is.
- Every eager load trades round trips for row multiplication and payload.
  Choose per call site, not globally.
- Offset pagination, unbounded `IN` lists and deep nested includes degrade at
  scale; state the bound you assume.

### Operability

- Long-lived sessions hold connections and locks. Bound transaction length
  and keep network calls outside them.
- Migration and `synchronize`/`push` behavior is environment-specific; never
  treat development auto-sync as a production process.
- Version-dependent advice: Prisma 7 and 8 differ substantially; Drizzle 0.45
  and the 1.0 release candidate differ in relations API; SQLAlchemy 2.0 and
  2.1 differ in details; TypeORM 0.3 and 1.x differ. State the line you verified.

## Failure modes and recovery

- **Treating the ORM as the architecture.** Domain invariants end up nowhere
  or in callbacks that bulk operations bypass. Put them in the domain and database.
- **Lazy loading as a default.** Causes N+1, detached-object errors and IO
  during serialization. Make loading explicit at the boundary.
- **Eager loading everything.** Cartesian products, duplicate rows and huge
  payloads. Load per use case.
- **Unit of work spanning a request but leaking into a background task, or
  per-call and breaking invariants.** Choose one documented scope.
- **Lost updates without a version column or lock.** Add concurrency control
  on read-modify-write paths.
- **Mixing ORM and raw SQL in different sessions/transactions.** Share one transaction context or explain why not.
- **Blind trust in autogenerated migrations or `db push`.** Review every statement; a rename can arrive as drop-plus-add.

Recovery: when the behavior cannot be observed (no database, no logs, no
version), mark the work blocked and name the missing evidence rather than guessing.

## Verification and completion criteria

Complete when:

- the concrete ORM, version, language, database and framework are recorded;
- the symptom is localized to a child or to the database, and non-selection is justified;
- query count, SQL or object-state evidence is captured before and after;
- the transaction and session scope is explicit;
- the database-versus-ORM-versus-application ownership split is stated;
- no check is reported as passed unless it was run.

```bash
# Query counting is tool-specific; capture the setting, not a fabricated number.
rg -n 'log_queries|logging|echo=|DEBUG|query.?count' src config 2>/dev/null
wc -l skills/orm-patterns/SKILL.md
```

## Related first-party skills

Load on demand; none is mandatory.

- `orm-patterns-mapping`: lifecycle, identity, relationships, concurrency and DTO boundaries.
- `orm-patterns-querying`: N+1, loading strategies, batching, pagination and transaction scope.
- `orm-patterns-migration`: tooling models, generated-DDL review, drift and expand/contract.
- `database`: engine-neutral persistence, schema, indexes, plans and engine selection.
- `database-transactions`: isolation, deadlocks and retry semantics.
- `database-migrations`: canonical expand/contract and migration safety.
- `backend-data-access`: repository and pool boundaries from the service side.
- `prisma`, `drizzle`, `typeorm`, `sqlalchemy`: concrete ORMs; load only the one in use and the needed child.
- `typescript`, `python`: language-level typing and async boundaries.
- `testing`: query-count, fixture and concurrency tests.
- `security`, `authentication-authorization`: field exposure and tenant isolation.
- `observability`: query latency, N+1 detection and pool metrics.

Do not load all four ORM families. The normal composition is this domain plus
one concrete family and only the needed child.

## External recommendations

None. Use the official documentation of the ORM and database in use. Pattern
literature such as Fowler's *Patterns of Enterprise Application Architecture*
catalog is background, not a bundled skill.

## Sources

- Martin Fowler, *Patterns of Enterprise Application Architecture* catalog,
  accessed 2026-12-08: https://martinfowler.com/eaaCatalog/
  (Unit of Work, Identity Map, Data Mapper, Active Record, Lazy Load, Repository).
- SQLAlchemy 2.1.10 documentation (released 2026-12-04), Session Basics,
  accessed 2026-12-08: https://docs.sqlalchemy.org/en/21/orm/session_basics.html
- TypeORM 1.1.4 (released 2026-12-03), project documentation,
  accessed 2026-12-08: https://typeorm.io/
- Prisma ORM documentation, release status (7.10.1 stable; 8 release
  candidate), accessed 2026-12-08: https://www.prisma.io/docs/orm/release-status
- Drizzle ORM documentation, relations (0.45 stable line; 1.0 release
  candidate), accessed 2026-12-08: https://orm.drizzle.team/docs/relations
- Use The Index, Luke, accessed 2026-12-08: https://use-the-index-luke.com/

## Reference map

- [Pattern model](references/pattern-model.md): load when reasoning about data mapper versus active record, identity, unit of work, repository boundaries or loading.
- [ORM comparison](references/orm-comparison.md): load when comparing or reconciling Prisma, Drizzle, TypeORM and SQLAlchemy behavior.
- [Child routing](references/child-routing.md): load when selecting or sequencing children and adjacent skills.
- [Diagnostics](references/diagnostics.md): load when you need to make queries, object state or transaction boundaries visible.
- [Sources](references/sources.md): load when checking a version claim or recording evidence.
