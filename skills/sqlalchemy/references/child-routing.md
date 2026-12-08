# Child routing

## When to load this reference

Load when a SQLAlchemy task could belong to more than one child, when the user names a symptom rather than a capability, or when the family should hand off to a non-SQLAlchemy skill.

## Routing by symptom

| Symptom or request | Route | Why |
|---|---|---|
| `DetachedInstanceError` after returning a response | `sqlalchemy-models` first, then `sqlalchemy-queries` | The session contract and serialization boundary are the cause; loading options may also be needed. |
| `MissingGreenlet` under `AsyncSession` | `sqlalchemy-models` for session/async setup, `sqlalchemy-queries` for loader options | Lazy IO outside an awaited context is a boundary problem with a query-side fix. |
| N+1 statements in a request | `sqlalchemy-queries` | Statement shape and loader strategy, not mapping. |
| Wrong cascade deletes an aggregate | `sqlalchemy-models` | Relationship ownership and `passive_deletes`. |
| Alembic wants to drop and recreate a renamed column | `sqlalchemy-migrations` | Autogenerate limits and a reviewed, data-preserving revision. |
| Adding a non-null column to a large table | `sqlalchemy-migrations` plus `database-migrations` and `devops-deployment` | Expand-contract, backfill and rollout ordering. |
| Pool timeouts under load | `sqlalchemy-queries` plus `observability` | Pool sizing, worker count, pooler mode and leak detection. |
| Injection in a `text()` statement | `sqlalchemy-queries` plus `security` | Bound parameters and hostile-input testing. |
| Tenant data visible across accounts | `sqlalchemy-models` for mapping/session, `authentication-authorization` for policy | The ORM does not enforce authorization. |
| Generic SQL or index theory with no SQLAlchemy API | `sql` or `database` | This family adds nothing once the ORM is out of scope. |

## Routing by evidence

Ask for the smallest evidence that distinguishes the children:

1. **The failing statement or traceback.** A query or loader problem shows compiled SQL; a mapping problem shows mapper configuration or object state.
2. **The session lifetime.** Where the session is created, committed and closed decides whether the bug is lifecycle or statement shape.
3. **The schema state.** If the fix needs DDL, it is a migration even when the trigger was a query.
4. **The mode.** Sync and async versions of the same symptom have different fixes; never apply a sync lazy-load answer to `AsyncSession`.

## Multi-child sequences

- **Model plus migration**: design the mapping in `sqlalchemy-models`, then generate and review the revision in `sqlalchemy-migrations` before deploying.
- **Query plus model plus migration**: fix the mapping and index in `sqlalchemy-models`, reshape the statement in `sqlalchemy-queries`, and ship the DDL through `sqlalchemy-migrations`.
- **Incident**: stabilize the application, preserve SQL and version evidence, then route to the owning child. If a database outage is involved, `reliability-incident-response` comes first.

## Do not route here

- Django ORM, Prisma, Drizzle or TypeORM projects: each owns its abstractions.
- Web-framework dependency injection with no persistence behavior: `backend`.
- Pure SQL tuning with the ORM already removed from the path: `database` and the engine-specific skills.
