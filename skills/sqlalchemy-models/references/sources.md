# SQLAlchemy models sources

## When to load this reference

Load when recording version evidence for a mapping or session review, checking a default value, or deciding whether a claim is documented, observed or assumed. Installed-package metadata and the live database outrank this page.

## Source register

| Source | Supports | Version or date | Checked |
|---|---|---|---|
| [SQLAlchemy 2.1 documentation](https://docs.sqlalchemy.org/en/21/) | Current ORM API | 2.1.10, released 2026-12-04 | 2026-12-08 |
| [SQLAlchemy 2.0 documentation](https://docs.sqlalchemy.org/en/20/) | Projects on the maintenance series | 2.0 series | 2026-12-08 |
| [Declarative table configuration](https://docs.sqlalchemy.org/en/21/orm/declarative_tables.html) | `DeclarativeBase`, `Mapped`, `mapped_column`, `__table_args__` | 2.1 | 2026-12-08 |
| [Mapper configuration](https://docs.sqlalchemy.org/en/21/orm/declarative_config.html) | `mapped_column`, `relationship` configuration | 2.1 | 2026-12-08 |
| [Mixins](https://docs.sqlalchemy.org/en/21/orm/declarative_mixins.html) | Shared mapped columns and `MappedAsDataclass` | 2.1 | 2026-12-08 |
| [Basic relationship patterns](https://docs.sqlalchemy.org/en/21/orm/basic_relationships.html) | One-to-many, many-to-one, one-to-one, many-to-many | 2.1 | 2026-12-08 |
| [Relationship configuration](https://docs.sqlalchemy.org/en/21/orm/relationships.html) | `back_populates`, direction, secondary tables | 2.1 | 2026-12-08 |
| [Relationships API](https://docs.sqlalchemy.org/en/21/orm/relationship_api.html) | `lazy='select'`, `cascade='save-update, merge'`, `passive_deletes=False` defaults | 2.1 | 2026-12-08 |
| [Cascades](https://docs.sqlalchemy.org/en/21/orm/cascades.html) | `save-update`, `delete`, `delete-orphan`, `all` | 2.1 | 2026-12-08 |
| [Relationship loading techniques](https://docs.sqlalchemy.org/en/21/orm/queryguide/relationships.html) | `selectinload`, `joinedload`, `raiseload`, `unique()` | 2.1 | 2026-12-08 |
| [Using the Session](https://docs.sqlalchemy.org/en/21/orm/session.html) | Session scope, commit/rollback, expiry | 2.1 | 2026-12-08 |
| [Session API](https://docs.sqlalchemy.org/en/21/orm/session_api.html) | `sessionmaker(autoflush=True, expire_on_commit=True)` defaults | 2.1 | 2026-12-08 |
| [State management](https://docs.sqlalchemy.org/en/21/orm/session_state_management.html) | Object states, identity map, detach/merge | 2.1 | 2026-12-08 |
| [Transactions and connection management](https://docs.sqlalchemy.org/en/21/orm/session_transaction.html) | `begin`, autobegin, savepoints | 2.1 | 2026-12-08 |
| [Asynchronous I/O](https://docs.sqlalchemy.org/en/21/orm/extensions/asyncio.html) | `AsyncSession`, `async_sessionmaker`, `MissingGreenlet`, greenlet extra | 2.1 | 2026-12-08 |
| [Alembic naming constraints](https://alembic.sqlalchemy.org/en/latest/naming.html) | Why naming conventions matter | 1.20.1 | 2026-12-08 |
| [PyPI SQLAlchemy JSON](https://pypi.org/pypi/SQLAlchemy/json) | Release metadata and `requires_python` | 2.1.10, 2026-12-04 | 2026-12-08 |

## Version statements used in this skill

- **SQLAlchemy 2.1.10 is current (2026-12-04); 2.0 is the maintenance series; 1.4 is legacy.** Detect before advising.
- **2.1 requires Python 3.11 or newer.**
- **`relationship.lazy` defaults to `'select'`; `cascade` to `'save-update, merge'`; `passive_deletes` to `False`.**
- **`sessionmaker` defaults to `autoflush=True` and `expire_on_commit=True`.**
- **2.1 autoflush runs unconditionally on execution; 2.0 flushed only ORM statements.**
- **2.1 no longer installs `greenlet` by default; async ORM needs the `asyncio` extra.**
- **`Mapped[T]` derives nullability from the annotation unless overridden.**
- **`begin_nested()` maps to a SAVEPOINT only when the driver supports savepoints.**

## Assumptions to label, not assert

| Claim | Required evidence |
|---|---|
| "This project is 2.x style" | `Mapped`/`select` usage or installed version plus code inspection |
| "The app is async" | `AsyncSession`/`create_async_engine` in the request path |
| "The cascade is intentional" | A deletion test that counts rows |
| "The session is request-scoped" | The factory and teardown code |
| "This column is indexed" | Generated DDL or database catalog |
| "Serialization performs no lazy loads" | Statement counter around the response path |

## How to use sources

1. Cite the exact version and page.
2. Record the access date; defaults and APIs change between releases.
3. Separate documented, observed and assumed in the report.
4. Read the installed version's docs when the project pins an older series.
5. Do not cite a benchmark or query count that was not measured.
