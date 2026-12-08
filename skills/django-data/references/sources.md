# Sources: Django data layer

Checked 2026-12-08. Versions are orientation points; always discover the project's installed Django, Python, database and driver before quoting behaviour.

| Claim | Source | Version / date |
|---|---|---|
| Django 6.1.4 is the latest release; 5.2 LTS (5.2.20) is supported; 6.0 and 6.1 are current feature releases | https://www.djangoproject.com/download/ | Accessed 2026-12-08 |
| Django 6.1 supports Python 3.12–3.15; Django 5.2 supports Python 3.10–3.14 | https://docs.djangoproject.com/en/6.1/faq/install/ | Django 6.1 docs, accessed 2026-12-08 |
| Django 6.1 supports PostgreSQL 15+, MySQL 8.4+, MariaDB 10.11+, SQLite 3.37+; drops PostgreSQL 14 and older MySQL/MariaDB | https://docs.djangoproject.com/en/6.1/releases/6.1/ | 6.1 release notes (2026-08-05), accessed 2026-12-08 |
| 6.1 adds model field fetch modes and database-level `ForeignKey.on_delete` options that skip delete signals | https://docs.djangoproject.com/en/6.1/releases/6.1/ | Accessed 2026-12-08 |
| QuerySet laziness, evaluation points, `F` expressions, related-object loading | https://docs.djangoproject.com/en/6.1/topics/db/queries/ | Accessed 2026-12-08 |
| `select_related`, `prefetch_related`, `bulk_create`, `explain`, optimization guidance | https://docs.djangoproject.com/en/6.1/topics/db/optimization/ | Accessed 2026-12-08 |
| `atomic`, savepoints, `on_commit`, `select_for_update`, backend support caveats | https://docs.djangoproject.com/en/6.1/topics/db/transactions/ | Accessed 2026-12-08 |
| Migration operations, `RunPython`, `RunSQL`, squashing, `--fake`, `--plan` | https://docs.djangoproject.com/en/6.1/topics/migrations/ | Accessed 2026-12-08 |
| `UniqueConstraint`, `CheckConstraint` (`condition=`), index definitions | https://docs.djangoproject.com/en/6.1/ref/models/constraints/ | Accessed 2026-12-08 |
| Multi-database routers and `using()` | https://docs.djangoproject.com/en/6.1/topics/db/multi-db/ | Accessed 2026-12-08 |

## Version caveats

- `CheckConstraint(check=...)` predates `condition=...`; the exact accepted keyword depends on the installed Django. Read the installed reference, not a blog snippet.
- Fetch modes, database-level `on_delete`, and the 6.1 `savepoint_create()` naming are 6.1-era; 5.2 LTS code will differ.
- `select_for_update`, partial indexes, concurrent index creation, `EXPLAIN ANALYZE` options and `update_conflicts` depend on the database backend as well as Django. Confirm both.
- Python support changes with each Django series; the FAQ table is authoritative for the pair in use.
