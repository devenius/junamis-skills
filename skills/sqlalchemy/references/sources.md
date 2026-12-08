# SQLAlchemy sources

## When to load this reference

Load when recording version evidence, checking whether a claim is documented or assumed, writing the source section of a SQLAlchemy report, or resolving a disagreement between project files and documentation. The installed distribution and the live database outrank every entry here.

## Source register

| Source | Supports | Version or date | Checked |
|---|---|---|---|
| [SQLAlchemy 2.1 documentation](https://docs.sqlalchemy.org/en/21/) | Current Core, ORM, session, query, async, pool and dialect behavior | 2.1.10, released 2026-12-04 | 2026-12-08 |
| [SQLAlchemy 2.0 documentation](https://docs.sqlalchemy.org/en/20/) | Projects on the maintenance series | 2.0 series | 2026-12-08 |
| [What's new in SQLAlchemy 2.1](https://docs.sqlalchemy.org/en/21/changelog/migration_21.html) | Python 3.11 floor, asyncio greenlet extra, psycopg 3 default, unconditional autoflush, Row changes | 2.1 | 2026-12-08 |
| [What's new in SQLAlchemy 2.0](https://docs.sqlalchemy.org/en/21/changelog/whatsnew_20.html) | 2.0-style `select()`, `Mapped`/`mapped_column`, removal of legacy patterns | 2.0 | 2026-12-08 |
| [Declarative table configuration](https://docs.sqlalchemy.org/en/21/orm/declarative_tables.html) | `DeclarativeBase`, `Mapped`, `mapped_column`, `__table_args__` | 2.1 | 2026-12-08 |
| [Relationship configuration](https://docs.sqlalchemy.org/en/21/orm/relationships.html) | `relationship`, direction, `back_populates`, secondary tables | 2.1 | 2026-12-08 |
| [Relationships API](https://docs.sqlalchemy.org/en/21/orm/relationship_api.html) | `lazy='select'` and `cascade='save-update, merge'` defaults, `passive_deletes` | 2.1 | 2026-12-08 |
| [Using the Session](https://docs.sqlalchemy.org/en/21/orm/session.html) | Session basics, commit/rollback, `sessionmaker`, expiry | 2.1 | 2026-12-08 |
| [Session API](https://docs.sqlalchemy.org/en/21/orm/session_api.html) | `sessionmaker(autoflush=True, expire_on_commit=True)` defaults | 2.1 | 2026-12-08 |
| [Transactions and connection management](https://docs.sqlalchemy.org/en/21/orm/session_transaction.html) | `Session.begin`, autobegin, savepoints, transaction scope | 2.1 | 2026-12-08 |
| [ORM querying guide](https://docs.sqlalchemy.org/en/21/orm/queryguide/index.html) | `select()`, execution, projections, loading | 2.1 | 2026-12-08 |
| [Writing SELECT statements](https://docs.sqlalchemy.org/en/21/orm/queryguide/select.html) | 2.0-style statement construction | 2.1 | 2026-12-08 |
| [Relationship loading techniques](https://docs.sqlalchemy.org/en/21/orm/queryguide/relationships.html) | `selectinload`, `joinedload`, `raiseload`, `unique()` requirement | 2.1 | 2026-12-08 |
| [Asynchronous I/O (asyncio)](https://docs.sqlalchemy.org/en/21/orm/extensions/asyncio.html) | `AsyncSession`, `async_sessionmaker`, greenlet extra, implicit IO | 2.1 | 2026-12-08 |
| [Connection pooling](https://docs.sqlalchemy.org/en/21/core/pooling.html) | `QueuePool` defaults: `pool_size=5`, `max_overflow=10`, `timeout=30`, `recycle=-1`, `pre_ping` off | 2.1 | 2026-12-08 |
| [Working with engines and connections](https://docs.sqlalchemy.org/en/21/core/connections.html) | Engine/connection lifecycle, `dispose()` | 2.1 | 2026-12-08 |
| [Alembic documentation](https://alembic.sqlalchemy.org/en/latest/) | Migration environment and operations | 1.20.1, released 2026-10-21 | 2026-12-08 |
| [Alembic autogenerate](https://alembic.sqlalchemy.org/en/latest/autogenerate.html) | `compare_type`, `compare_server_default`, `alembic check`, hooks | 1.20.1 | 2026-12-08 |
| [Alembic batch mode](https://alembic.sqlalchemy.org/en/latest/batch.html) | SQLite `render_as_batch` and table rebuilds | 1.20.1 | 2026-12-08 |
| [Alembic branches](https://alembic.sqlalchemy.org/en/latest/branches.html) | Multiple heads and merge revisions | 1.20.1 | 2026-12-08 |
| [Alembic offline mode](https://alembic.sqlalchemy.org/en/latest/offline.html) | `--sql` script generation | 1.20.1 | 2026-12-08 |
| [Alembic naming constraints](https://alembic.sqlalchemy.org/en/latest/naming.html) | Why constraint naming conventions matter | 1.20.1 | 2026-12-08 |
| [PyPI SQLAlchemy JSON](https://pypi.org/pypi/SQLAlchemy/json) | Installed-release metadata and `requires_python` | 2.1.10, released 2026-12-04 | 2026-12-08 |
| [PyPI Alembic JSON](https://pypi.org/pypi/alembic/json) | Release metadata and `requires_python` | 1.20.1, released 2026-10-21 | 2026-12-08 |

Driver metadata was read from the same PyPI JSON API on 2026-12-08: psycopg 3.3.10, asyncpg 0.32.0, aiosqlite 0.22.1, PyMySQL 1.2.4, mysqlclient 2.3.2 and psycopg2-binary 2.9.13. These are install-time versions, not a compatibility guarantee for a particular database server.

## Version statements used in these skills

- **SQLAlchemy 2.1.10 is the current release (2026-12-04); 2.0 is the maintenance series; 1.4 is legacy.** Record the installed version before applying any generation-specific advice.
- **SQLAlchemy 2.1 requires Python 3.11 or newer.** Alembic 1.20.1 requires Python 3.10 or newer.
- **SQLAlchemy 2.1 no longer installs `greenlet` by default.** Async ORM use needs the `asyncio` extra.
- **SQLAlchemy 2.1 defaults a plain `postgresql://` URL to psycopg 3.** psycopg2 remains supported when named explicitly.
- **SQLAlchemy 2.1 autoflush is unconditional on execution.** 2.0 flushed only for ORM statements.
- **`relationship.lazy` defaults to `'select'`; `cascade` defaults to `'save-update, merge'`; `passive_deletes` defaults to `False`.**
- **`sessionmaker` defaults to `autoflush=True` and `expire_on_commit=True`.**
- **`QueuePool` defaults are `pool_size=5`, `max_overflow=10`, `timeout=30`, `recycle=-1` and `pre_ping` off.**
- **Alembic autogenerate compares column types by default in 1.20.1, but server-default comparison is off unless `compare_server_default` is enabled.** Autogenerate still cannot reliably infer renames, expression indexes or every constraint.

## Assumptions to label, not assert

| Claim | Required evidence |
|---|---|
| "The project uses SQLAlchemy X" | Installed distribution version or lockfile pin |
| "The app is async" | `create_async_engine`/`AsyncSession` in the request path |
| "The driver is psycopg 3" | The URL and installed driver |
| "The pool is exhausted" | Pool metrics, `pool_timeout` errors, open connections |
| "This query is N+1" | Statement count and compiled SQL |
| "The migration is safe" | Tested on a production-like copy with measured locks |
| "The index is used" | `EXPLAIN` on representative data |
| "Downgrade is safe" | A tested downgrade and a data-recovery plan; otherwise treat it as unsafe |

## How to use sources

1. Name the exact version and page, not "the SQLAlchemy docs".
2. Record the access date; PyPI metadata changes with every release.
3. Separate documented, observed and assumed in the report.
4. Prefer the installed version's documentation when the project is on an older series.
5. Never cite a benchmark, row count or timing that was not measured.
6. When a source conflicts with the installed package or live database, investigate before advising.
