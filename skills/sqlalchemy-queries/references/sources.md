# SQLAlchemy queries sources

## When to load this reference

Load when recording version evidence for a query or transaction review, checking a default, or separating documented behavior from observed behavior. The installed package and the live database outrank this page.

## Source register

| Source | Supports | Version or date | Checked |
|---|---|---|---|
| [SQLAlchemy 2.1 documentation](https://docs.sqlalchemy.org/en/21/) | Current Core and ORM query behavior | 2.1.10, released 2026-12-04 | 2026-12-08 |
| [SQLAlchemy 2.0 documentation](https://docs.sqlalchemy.org/en/20/) | Projects on the maintenance series | 2.0 series | 2026-12-08 |
| [ORM querying guide](https://docs.sqlalchemy.org/en/21/orm/queryguide/index.html) | `select()`, execution, projections, joins | 2.1 | 2026-12-08 |
| [Writing SELECT statements](https://docs.sqlalchemy.org/en/21/orm/queryguide/select.html) | 2.0-style statement construction | 2.1 | 2026-12-08 |
| [Column loading options](https://docs.sqlalchemy.org/en/21/orm/queryguide/columns.html) | `load_only`, `defer`, `with_expression` | 2.1 | 2026-12-08 |
| [Relationship loading techniques](https://docs.sqlalchemy.org/en/21/orm/queryguide/relationships.html) | `selectinload`, `joinedload`, `raiseload`, `unique()` | 2.1 | 2026-12-08 |
| [Session basics](https://docs.sqlalchemy.org/en/21/orm/session.html) | Session use, commit/rollback, `sessionmaker` | 2.1 | 2026-12-08 |
| [Transactions and connection management](https://docs.sqlalchemy.org/en/21/orm/session_transaction.html) | `begin`, autobegin, savepoints, transaction scope | 2.1 | 2026-12-08 |
| [Asynchronous I/O](https://docs.sqlalchemy.org/en/21/orm/extensions/asyncio.html) | `AsyncSession`, implicit IO, `MissingGreenlet`, concurrent-task warning | 2.1 | 2026-12-08 |
| [Connection pooling](https://docs.sqlalchemy.org/en/21/core/pooling.html) | `QueuePool` defaults and pool types | 2.1 | 2026-12-08 |
| [Working with engines and connections](https://docs.sqlalchemy.org/en/21/core/connections.html) | Engine lifecycle, `dispose()`, execution | 2.1 | 2026-12-08 |
| [SQLAlchemy 2.1 migration guide](https://docs.sqlalchemy.org/en/21/changelog/migration_21.html) | Python 3.11 floor, greenlet extra, psycopg 3 default, unconditional autoflush, Row changes | 2.1 | 2026-12-08 |
| [PyPI SQLAlchemy JSON](https://pypi.org/pypi/SQLAlchemy/json) | Release metadata and `requires_python` | 2.1.10, 2026-12-04 | 2026-12-08 |

## Version statements used in this skill

- **SQLAlchemy 2.1.10 is current (2026-12-04); 2.0 is the maintenance series; 1.4 is legacy.**
- **2.1 requires Python 3.11 or newer.**
- **`QueuePool` defaults: `pool_size=5`, `max_overflow=10`, `timeout=30`, `recycle=-1`, `pre_ping` off.**
- **`joinedload` on a collection requires `Result.unique()`; the ORM raises without it.**
- **`AsyncSession` performs no implicit IO; lazy loads outside an awaited context raise `MissingGreenlet`.**
- **2.1 no longer installs `greenlet` by default; use the `asyncio` extra.**
- **2.1 autoflush is unconditional on execution; 2.0 flushed only ORM statements.**
- **2.1 changed the default PostgreSQL driver to psycopg 3 for a plain `postgresql://` URL.**

## Assumptions to label, not assert

| Claim | Required evidence |
|---|---|
| "This is N+1" | Statement count and repeated SQL shape |
| "This page is slow at depth" | Timing at the same data volume, or a plan |
| "The index is used" | `EXPLAIN` with representative parameters |
| "The pool is exhausted" | Timeout errors, pool status, open connections |
| "The retry is safe" | Rollback, retryable error class, bounded attempts, idempotency |
| "The savepoint works" | A test on the actual driver |
| "The query is parameterized" | The compiled statement and a hostile-input test |

## How to use sources

1. Cite the exact version and page.
2. Record the access date; defaults change between releases.
3. Separate documented, observed and assumed.
4. Prefer the installed version's documentation when the project pins an older series.
5. Never cite a benchmark, timing or row count that was not measured.
