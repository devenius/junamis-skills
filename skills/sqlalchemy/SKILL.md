---
name: sqlalchemy
description: "Use for SQLAlchemy work in Python that crosses more than one concern: adopting or reviewing SQLAlchemy, deciding Core versus ORM, choosing sync or async engines and drivers, diagnosing session or loading failures, or routing a mixed models/queries/migrations task to the right child. Discovers the SQLAlchemy, Alembic, Python, driver and database versions first, then selects the smallest useful capability."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: sqlalchemy
  category: data-persistence
  kind: framework
---

# SQLAlchemy

## Purpose and activation

Produce a scoped, evidence-backed decision for SQLAlchemy work in a Python application, then hand each concern to the capability that owns it. SQLAlchemy spans a Core statement layer, an ORM unit of work, sync and async engines, several dialects and Alembic schema evolution. The same code behaves differently under `Session` and `AsyncSession`, under SQLite and PostgreSQL, and across the 1.4, 2.0 and 2.1 API generations. Establish what is actually installed and how it is configured before recommending a mapping, query or migration.

Activate when:

- the request is broad ("review our SQLAlchemy setup", "add an order model and fix the slow endpoint", "why do we get detached objects in production") and no single child owns it;
- several concerns interact: mapping, session lifetime, query shape, transactions and migration rollout;
- a new SQLAlchemy application needs a baseline before models or migrations are written;
- the SQLAlchemy generation, sync/async mode, driver or dialect must be discovered before the correct capability is obvious.

Deactivate once the task resolves to one concern: a mapping or session-contract change is `sqlalchemy-models`; a statement, loading, transaction or pool question is `sqlalchemy-queries`; a revision, drift or backfill is `sqlalchemy-migrations`.

## When not to use

- **Portable SQL text, joins, aggregation or injection safety**: use `sql`; SQLAlchemy is only the executor.
- **Schema design, index selection or engine administration**: use `database`, and the detected `postgresql`, `mysql` or `sqlite` skill for engine specifics.
- **ORM-neutral identity map, unit of work, repository or N+1 reasoning**: use `orm-patterns`; this family supplies the concrete SQLAlchemy API.
- **Python typing, async/await, packaging or context managers**: use `python`.
- **FastAPI or Django dependency wiring with no persistence behavior**: use `backend`.
- **A live database outage**: stabilize with `reliability-incident-response` first, then resume.

## Project discovery

Record evidence, not the version you last used. Do not assume the newest release is installed.

| Area | Evidence to collect |
|---|---|
| SQLAlchemy | Installed distribution version (`importlib.metadata.version("SQLAlchemy")`), lockfile pin, and whether the project is 1.4-style, 2.0-style or 2.1. |
| Alembic | Installed version, `alembic.ini`, `env.py`, `target_metadata`, current heads and whether the app uses `create_all` instead. |
| Python | Interpreter version. SQLAlchemy 2.1 requires Python 3.11 or newer; 2.0 supports older interpreters. |
| Driver | `postgresql+psycopg`, `postgresql+asyncpg`, `mysql+pymysql`, `sqlite+aiosqlite` and so on, from the URL, not from a comment. |
| Mode | Sync `Session`/`Engine`, async `AsyncSession`/`create_async_engine`, or both in different processes. |
| Database | Server product and version, test versus production dialect, connection limit and pooler. |
| Engine and pool | `create_engine`/`create_async_engine` arguments, pool class, pooler in front of the database, worker count. |
| Session scope | `sessionmaker`/`async_sessionmaker`, request or task scope, `expire_on_commit`, teardown on every path. |
| Mapping | Declarative base, naming convention, `lazy` defaults, cascade choices, tenant filters and soft delete. |
| Deployment | Migration job, number of live app versions, rollback path and acceptance check. |

```bash
python -c "import sqlalchemy, alembic; print(sqlalchemy.__version__, alembic.__version__)"
python -c "from sqlalchemy import create_engine; print(create_engine)"
rg -n "create_engine|create_async_engine|async_sessionmaker|sessionmaker|DeclarativeBase|declarative_base" .
rg -n "sqlalchemy|alembic|psycopg|asyncpg|aiosqlite|pymysql" pyproject.toml requirements*.txt uv.lock poetry.lock
```

## Workflow

1. **Discover.** Fill the table above and separate observed facts from assumptions. If the installed version or sync/async mode cannot be established, stop and report what is missing rather than guessing.
2. **Frame the outcome.** One sentence plus an acceptance check, for example "the endpoint returns 50 orders in at most three statements and never raises `MissingGreenlet`".
3. **Classify the concerns.** Split the request into mapping/session, query/transaction and migration/deployment. Rank by data-loss and security risk, not by the order the user mentioned them.
4. **Select the minimum children.** Use the table below. Record rejected children and why; a task rarely needs all three.
5. **Establish a baseline.** Capture the failing SQL with bound parameters redacted, statement counts, row counts, session configuration and Alembic state before changing anything.
6. **Change minimally.** Prefer a mapping, index, loader option or reviewed migration over a rewrite. Keep session and transaction boundaries explicit.
7. **Verify.** Run the project's type and lint checks, targeted tests, Alembic status and SQL/statement-count inspection. Test sync and async paths separately if both exist.
8. **Report.** State versions, sync/async mode, SQL or plan evidence, migration state, what was not tested and who must decide the remainder.

### Child selection

| Child | Select when | Do not select when |
|---|---|---|
| `sqlalchemy-models` | Declarative mappings, columns, types, relationships, cascade, naming conventions, session/unit-of-work setup or async session configuration. | The mapping is settled and only statement shape or migration rollout is in question. |
| `sqlalchemy-queries` | `select()`, joins, loader options, N+1, pagination, transactions/savepoints, raw SQL, pooling or query plans. | The problem is DDL, schema history or object-mapping design. |
| `sqlalchemy-migrations` | Alembic setup, autogenerate and review, upgrade/downgrade, drift, branching, expand-contract or backfills. | The task is runtime session or statement behavior. |

### Core versus ORM

- **Core** (`select()`, `text()`, `Table`, `Connection`) is for statement construction and explicit result handling. It has no identity map and no unit of work; rows are data.
- **ORM** (`Session`, mapped classes) adds the identity map, unit of work, relationship loading and lifecycle. Objects stay attached to a session until it closes or they are expired/detached.
- Mixing them is normal but must be deliberate: an ORM `select()` executed through a `Session` still autoflushes pending objects, while a raw `Connection` does not share the session's transaction unless one is passed.
- **Sync versus async** is a hard boundary. `AsyncSession` requires `await` for IO and cannot lazy-load outside an awaited context. A sync engine inside an async request blocks the event loop. Do not mix the two in one request path.
- **2.1 notes**: asyncio use requires the `greenlet` dependency, which 2.1 no longer installs by default (`pip install sqlalchemy[asyncio]`); the PostgreSQL dialect now defaults to psycopg 3 for a plain `postgresql://` URL; autoflush is unconditional. Confirm these on the installed version instead of applying them to 2.0.

## Correctness, security and operations

### Correctness

- One `Session` per request, task or unit of work. A module-level session shared across threads or tasks leaks identity-map state and is not concurrency-safe.
- `flush()` sends SQL but is not a durable commit. `commit()` ends the transaction; `rollback()` is required after a failed flush before the session is reusable.
- Constraints, foreign keys and unique indexes enforce invariants. Application checks race; the ORM does not add them for you.
- Treat applied migrations as immutable; fix forward rather than editing history.

### Security

- The ORM does not enforce authorization. Tenant and ownership predicates must be present in every statement or enforced by database policy.
- Never interpolate values into `text()`; use bound parameters. A SQLAlchemy query builder is not a substitute for parameterization when raw SQL is used.
- Serialize DTOs, not entities, so hidden columns (`password_hash`, tokens) cannot leak and serialization cannot trigger lazy loads.
- Keep credentials out of code, migrations and logs; redact bound parameters when capturing SQL.

### Performance and operations

- Measure statements and rows, not just wall time. N+1 queries and over-fetching are visible in statement counts and compiled SQL.
- Every relationship access is potential IO. In async code it is a correctness bug, not only a performance one.
- Size the pool against database limits and process/worker count; a pool per worker multiplies connections. Use `pool_pre_ping` where stale connections are expected.
- Long-lived transactions hold locks and connections. Keep external calls outside the transaction.

## Failure modes and recovery

- **One global `Session` across requests or tasks.** Symptom: stale reads, cross-request leakage, race errors. Recover by moving to request-scoped `sessionmaker`/`async_sessionmaker` with teardown on every path.
- **`DetachedInstanceError`.** The session closed before attribute access. Load what the response needs explicitly, or serialize inside the session scope into a DTO.
- **`MissingGreenlet` under `AsyncSession`.** A lazy relationship or expired attribute was touched outside an awaited call. Add explicit loader options and close the serialization boundary before the session ends.
- **N+1 queries.** Lazy relationship access per row, often during serialization. Fix with `selectinload`/`joinedload` (and `unique()` for joined collections) or batched `IN` queries.
- **`expire_on_commit=True` plus post-commit serialization.** Extra SELECTs or detached access. Choose `expire_on_commit` deliberately against the serialization strategy.
- **Flush mistaken for commit, or a caught exception without rollback.** The session is left unusable. Roll back, then retry or re-raise.
- **Savepoint assumptions.** `begin_nested` behavior depends on the driver's savepoint support; verify it rather than assuming an independent transaction.
- **Missing foreign-key indexes.** Joins and cascades scan. Add indexes for the FK and frequent filters in the mapping.
- **Autogenerate accepted unreviewed.** It can render a rename as drop+add. Read every `op.*` call.
- **Destructive downgrade assumed to restore data.** Downgrade reverses schema code, not deleted rows.
- **Sync driver inside an async loop.** Blocks the event loop. Use the async driver or a thread boundary.
- **Pool exhaustion.** Check pool size, worker count, pooler mode and leaked connections before raising limits.
- **Unparameterized `text()`.** Injection. Rewrite with bound parameters and test hostile input.

Recovery: stop at the agreed threshold, preserve the failing SQL and version evidence, and never improvise destructive DDL on a primary. If the SQLAlchemy/async/driver combination cannot be established, mark the work blocked and name the access or environment needed.

## Verification and completion criteria

The family task is complete when:

- installed SQLAlchemy, Alembic, Python, driver and database versions are recorded from evidence;
- sync or async mode, session scope and engine/pool configuration are stated;
- selected and rejected children are justified, and the smallest set was used;
- every change has a verification method and an expected observation;
- a rollback or containment path exists for irreversible steps;
- no check is reported as passed unless it was actually run.

```bash
python -c "import sqlalchemy; print(sqlalchemy.__version__)"
alembic current && alembic heads
python -m pytest -q            # the project's own test command may differ
```

Also capture statement counts with `echo=True` or engine logging in a safe environment, and run the application smoke test against both old and new schema where a deploy is involved.

## Related first-party skills

Load on demand; none is mandatory.

- `sqlalchemy-models`: mappings, relationships, types, constraints, session scope and unit of work.
- `sqlalchemy-queries`: `select()`, loader strategy, N+1, pagination, transactions, raw SQL and pooling.
- `sqlalchemy-migrations`: Alembic setup, autogenerate review, branches, drift and expand-contract.
- `database`: schema design, indexes, plans, transactions and engine-neutral behavior.
- `python`: typing, async/await, context managers and packaging.
- `orm-patterns`: vendor-neutral identity map, unit of work, repositories and N+1 reasoning.
- `database-transactions`: isolation, locking and retry semantics.
- `database-migrations`: canonical expand-contract and migration-safety method.
- `backend`, `testing`, `security`, `authentication-authorization`, `observability` and `devops-deployment`: integration, verification, exposure, tenancy, metrics and rollout concerns.

## External recommendations

None. `catalog/external-skills.yaml` has no verified SQLAlchemy or Alembic recommendation; use the official documentation listed below and the database provider's docs.

## Sources

Primary sources checked on 2026-12-08; exact versions and caveats are in `references/sources.md`.

- SQLAlchemy 2.1 documentation, <https://docs.sqlalchemy.org/en/21/> (SQLAlchemy 2.1.10, released 2026-12-04; 2.0 is the maintenance series).
- SQLAlchemy 2.1 migration guide, <https://docs.sqlalchemy.org/en/21/changelog/migration_21.html> (Python 3.11 floor, asyncio greenlet extra, psycopg 3 default, unconditional autoflush).
- SQLAlchemy 2.0 documentation, <https://docs.sqlalchemy.org/en/20/> for projects still on the 2.0 series.
- Alembic 1.20.1 documentation, <https://alembic.sqlalchemy.org/en/latest/>.

## Reference map

- `references/child-routing.md`: load when selecting among the three children or deciding whether a task belongs to the family at all.
- `references/core-orm-and-sessions.md`: load when the question is Core versus ORM, session lifetime, sync versus async, or transaction ownership.
- `references/versions-and-drivers.md`: load when the SQLAlchemy generation, Python floor, driver or dialect changes the recommendation.
- `references/failure-modes.md`: load when diagnosing detached objects, greenlet errors, N+1, pool exhaustion or migration drift.
- `references/sources.md`: load when recording version evidence or checking whether a claim is documented, observed or assumed.
