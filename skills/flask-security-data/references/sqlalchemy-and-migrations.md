# SQLAlchemy session scope and migrations

## When to load this reference

Load when deciding who commits in a Flask request, how `db.session` is scoped and torn down, or how to write and rehearse an Alembic/Flask-Migrate change.

## Session scope

Flask-SQLAlchemy 3.1 scopes its session to the Flask application context. One request (or CLI command) gets one session; teardown removes it.

```python
@app.teardown_appcontext
def shutdown_session(exc):
    db.session.remove()
```

- Do not create a session at import time or share one across threads/tasks.
- Decide the owner of `commit()`: the view, a service function or a unit-of-work. One owner, documented.
- Roll back on every exception path; do not leave a failed transaction open for the next request.
- After `commit`, attributes expire and reload on access; `expire_on_commit=False` only when the detached object is needed deliberately.
- A background job gets its own app context and session; never pass ORM objects from a request into a thread.

```python
def create_order(payload):
    order = Order(**payload)
    db.session.add(order)
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        raise Conflict("order exists")
    return order
```

Long transactions hold locks and inflate the pool. Keep external calls outside the transaction.

## Migration baseline

```bash
flask --app <module> db current
flask --app <module> db heads
flask --app <module> db migrate -m "add tenant_id"   # draft only
flask --app <module> db upgrade --sql > /tmp/up.sql  # inspect SQL
flask --app <module> db downgrade --sql <head>:<prev>
```

Autogenerate is a draft. Review for:

- missed indexes, unique constraints and server defaults;
- type changes that rewrite the table or narrow a value;
- dropped columns (data loss);
- non-null adds on a populated table;
- foreign keys and their delete behavior;
- data migrations that should not be in the same revision as DDL.

## Expand/contract for a required column

1. **Expand:** add the column nullable (or with a safe default), deploy code that writes both shapes.
2. **Backfill:** in bounded batches, separate from the DDL revision, with progress and idempotence.
3. **Constrain:** set not-null / add the index (concurrently where the database supports it).
4. **Switch:** reads use the new column; verify counts and application tests.
5. **Contract:** drop the old column or default in a later release.

For a large table, an online index build and a batched backfill avoid a long lock. Check the database's DDL locking behavior (see `database-migrations`).

## Downgrade reality

A downgrade is not automatically a rollback. Dropping a column in `upgrade` usually means `downgrade` cannot restore its data. State explicitly:

- whether `downgrade` preserves data;
- what the backup/restore procedure is;
- whether a forward fix is safer than a downgrade.

## Rehearsal

On a disposable copy with representative row counts:

```bash
flask --app <module> db upgrade
# run the app's smoke tests against the copy
flask --app <module> db downgrade
flask --app <module> db upgrade
```

Record row counts and a checksum before and after, and measure the duration and lock time. Never rehearse against production.

## Tenancy and query safety

Filter by tenant at the repository boundary, bind parameters (never string-format SQL), paginate with a hard maximum, and watch N+1 loads. A missing tenant filter is an authorization bug, not only a performance one.
