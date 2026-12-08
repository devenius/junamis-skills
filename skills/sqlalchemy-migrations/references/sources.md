# SQLAlchemy migrations sources

## When to load this reference

Load when recording version evidence for a migration review, checking an Alembic default, or deciding whether a claim is documented, observed or assumed. The installed Alembic version and the live database outrank this page.

## Source register

| Source | Supports | Version or date | Checked |
|---|---|---|---|
| [Alembic documentation](https://alembic.sqlalchemy.org/en/latest/) | Current Alembic behavior | 1.20.1, released 2026-10-21 | 2026-12-08 |
| [Alembic tutorial](https://alembic.sqlalchemy.org/en/latest/tutorial.html) | Init, revision, upgrade/downgrade, stamp | 1.20.1 | 2026-12-08 |
| [Auto generating migrations](https://alembic.sqlalchemy.org/en/latest/autogenerate.html) | Detection matrix, `compare_type`, `compare_server_default`, `alembic check`, hooks | 1.20.1 | 2026-12-08 |
| [Batch mode](https://alembic.sqlalchemy.org/en/latest/batch.html) | SQLite/ALTER-limited table rebuilds, `render_as_batch` | 1.20.1 | 2026-12-08 |
| [Working with branches](https://alembic.sqlalchemy.org/en/latest/branches.html) | Multiple heads and merge revisions | 1.20.1 | 2026-12-08 |
| [Offline mode](https://alembic.sqlalchemy.org/en/latest/offline.html) | `--sql` script generation and literal binds | 1.20.1 | 2026-12-08 |
| [Naming constraints](https://alembic.sqlalchemy.org/en/latest/naming.html) | Why naming conventions are required | 1.20.1 | 2026-12-08 |
| [Operations reference](https://alembic.sqlalchemy.org/en/latest/ops.html) | `op.*` operations and their dialect behavior | 1.20.1 | 2026-12-08 |
| [Cookbook](https://alembic.sqlalchemy.org/en/latest/cookbook.html) | Common recipes and patterns | 1.20.1 | 2026-12-08 |
| [Runtime API](https://alembic.sqlalchemy.org/en/latest/api/runtime.html) | `EnvironmentContext`, `MigrationContext` | 1.20.1 | 2026-12-08 |
| [SQLAlchemy 2.1 documentation](https://docs.sqlalchemy.org/en/21/) | Metadata, types, dialects, engine configuration | 2.1.10, 2026-12-04 | 2026-12-08 |
| [PyPI Alembic JSON](https://pypi.org/pypi/alembic/json) | Release metadata and `requires_python` | 1.20.1, 2026-10-21 | 2026-12-08 |

## Version statements used in this skill

- **Alembic 1.20.1 is current (2026-10-21) and requires Python 3.10 or newer.**
- **`compare_type` is on by default in 1.20.1; `compare_server_default` is off by default.** Older Alembic versions differ; detect the installed version.
- **`alembic check` compares metadata to the database without writing a revision.**
- **Autogenerate cannot infer renames reliably; it commonly renders drop + add.**
- **`render_as_batch=True` is the supported path for SQLite table rebuilds.**
- **`CREATE INDEX CONCURRENTLY` on PostgreSQL cannot run inside a transaction block**, so the Alembic transaction wrapper must be handled explicitly.
- **MySQL DDL causes implicit commits**, so a revision is not atomic.
- **A downgrade reverses schema code, not data.**

## Assumptions to label, not assert

| Claim | Required evidence |
|---|---|
| "This revision is safe" | Review plus a test on a production-like copy with measured locks |
| "The backfill is complete" | Validated counts and a sample |
| "The downgrade works" | A tested downgrade on a copy; otherwise mark it unsafe |
| "There is one head" | `alembic heads` output |
| "The schema matches the metadata" | `alembic check` clean on the target database |
| "The index builds online" | Dialect-specific DDL and a transaction-free execution path |
| "The backup is restorable" | A completed restore test |

## How to use sources

1. Cite the exact Alembic version and page.
2. Record the access date; defaults and operations change.
3. Separate documented, observed and assumed.
4. Read the installed version's docs when the project pins an older release.
5. Never cite a migration duration, lock time or row count that was not measured.
6. When the docs conflict with the live database, investigate before advising.
