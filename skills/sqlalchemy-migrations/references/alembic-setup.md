# Alembic setup

## When to load this reference

Load when initializing Alembic, reviewing `env.py`, connecting an async engine, configuring multiple databases or schemas, or fixing naming and version-table problems.

## Initial layout

```bash
alembic init alembic
```

Typical files:

- `alembic.ini`: connection URL (often overridden from the environment), script location, logging.
- `alembic/env.py`: engine creation, metadata target, offline/online runners.
- `alembic/versions/`: revision files.
- `alembic/script.py.mako`: template for new revisions.

Keep the URL out of committed configuration when it contains credentials; read it from the application settings or environment and document the variable.

## `target_metadata`

```python
from myapp.db import Base
from myapp import models  # import modules so every table is registered

target_metadata = Base.metadata
```

- Every mapped module must be imported before autogenerate; an unimported model looks like a table to drop.
- Multiple metadata objects need a list or a custom `include_object`/comparison function.
- Schema-qualified metadata needs `include_schemas=True` and a matching `version_table_schema` if the version table should live outside `public`.

## Online and offline runners

```python
def run_migrations_online() -> None:
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,
            compare_server_default=True,
            render_as_batch=True,  # SQLite and other ALTER-limited dialects
        )
        with context.begin_transaction():
            context.run_migrations()
```

- `NullPool` is typical for a migration process: one connection, no long-lived pool.
- Offline mode configures `literal_binds=True` and writes SQL without a database connection.
- `render_as_batch=True` makes SQLite migrations rebuild tables; verify the resulting copy and constraints.
- The transaction wrapper matters: some DDL (for example PostgreSQL concurrent index builds) cannot run inside it.

## Async engines

For an async application, `env.py` can create an async engine and run migrations through `connection.run_sync`:

```python
async def run_async_migrations() -> None:
    engine = create_async_engine(url)
    async with engine.connect() as connection:
        await connection.run_sync(do_run_migrations)
    await engine.dispose()
```

The migration operations remain synchronous. Do not let the async engine choice change the DDL transaction assumptions.

## Multiple databases and schemas

- One `env.py` per database is simplest; a multiplexed `env.py` needs explicit metadata and connection mapping per revision.
- Use `version_table_schema`, `include_schemas` and an explicit `search_path` when several schemas exist.
- Keep a separate version table for each independently migrated database.
- Test the branch/upgrade path for each database, not only the primary one.

## Naming conventions

```python
NAMING = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}
metadata = MetaData(naming_convention=NAMING)
```

Without stable names, Alembic cannot reliably drop or alter constraints. Add the convention before the schema grows; retrofitting names is itself a migration.

## Configuration checks

```bash
alembic current
alembic heads
alembic history
alembic check
alembic upgrade head --sql | head
```

- `alembic check` reports whether autogenerate would produce new operations.
- `--sql` proves the offline path works and exposes the exact DDL.
- If `current` is empty on a populated database, the project is unmanaged: baseline and stamp deliberately.

## Common setup mistakes

- URL with credentials committed to `alembic.ini`.
- `target_metadata` missing imports, so autogenerate proposes dropping live tables.
- Version table in a different schema than the application objects.
- `render_as_batch` copied into PostgreSQL where it changes DDL unnecessarily.
- Async engine configured but `run_sync` omitted.
- Migration run at application startup from every replica.
