# Versions and drivers

## When to load this reference

Load when the installed SQLAlchemy generation, Python floor, database driver or dialect changes the answer. Version evidence must come from the environment or the lockfile, not from memory.

## SQLAlchemy generations

| Generation | Status on 2026-12-08 | Practical difference |
|---|---|---|
| 2.1 (2.1.10, 2026-12-04) | Current release series | Python 3.11+; greenlet not installed by default; PostgreSQL defaults to psycopg 3; unconditional autoflush. |
| 2.0 | Maintenance release series | 2.0-style `select()` and `Mapped` API; supports older Python versions; psycopg2 remains the default PostgreSQL driver. |
| 1.4 | Legacy | `Query` and `declarative_base` remain common; 2.0-style APIs are partly available. Plan an upgrade rather than mixing styles silently. |

Confirm with:

```bash
python -c "import sqlalchemy; print(sqlalchemy.__version__)"
python -c "import alembic; print(alembic.__version__)"
python --version
```

Do not apply a 2.1 behavior note to a 2.0 project. In particular, 2.0 still installs greenlet with the asyncio extra under the old packaging expression and keeps the conditional autoflush behavior.

## Drivers

| Database | Common sync driver | Common async driver | URL form |
|---|---|---|---|
| PostgreSQL | psycopg 3 or psycopg2 | asyncpg, or psycopg async | `postgresql+psycopg://`, `postgresql+psycopg2://`, `postgresql+asyncpg://` |
| MySQL / MariaDB | PyMySQL, mysqlclient | asyncmy, aiomysql | `mysql+pymysql://`, `mysql+mysqldb://` |
| SQLite | built-in `sqlite3` | aiosqlite | `sqlite:///file.db`, `sqlite+aiosqlite:///file.db` |

- The driver is part of correctness: DBAPI parameter style, savepoint support, server-side cursors and error classes differ.
- SQLAlchemy 2.1 changed the default PostgreSQL driver for a plain `postgresql://` URL to psycopg 3. Be explicit in the URL when the deployment matters.
- Match the driver to the mode: an async engine needs an async driver; a sync driver in an async request blocks the loop.
- The installed driver version is separate from the SQLAlchemy version; record both.

## Database dialect

- SQLite differs on `ALTER TABLE`, constraint alteration, `RETURNING` availability, JSON types and concurrency. Use Alembic batch mode and test against the real dialect.
- PostgreSQL supports transactional DDL and concurrent index builds; MySQL commits DDL implicitly and has different online-DDL behavior.
- Type names and defaults are dialect-specific even when expressed through generic SQLAlchemy types. Check the generated DDL, not just the Python type.

## 2.1 behavior notes to verify

- **Python floor**: 3.11.
- **Asyncio**: `greenlet` is required but not installed by default; install the `asyncio` extra.
- **PostgreSQL default driver**: psycopg 3 for `postgresql://`.
- **Autoflush**: unconditional on execution, including Core statements.
- **Row**: represents individual column types without a `Tuple` wrapper.
- **`filter_by()`**: searches across all FROM-clause entities.

These are documented in the 2.1 migration guide. Re-check them on the installed version if the project pins an early 2.1 patch.
