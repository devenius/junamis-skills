# Models, constraints and migrations

Load this when the change is schema-shaped: a field, relation, constraint, index, data migration or deploy-time migration sequence.

## Model design checklist

| Decision | Ask | Default |
|---|---|---|
| Field type | Does it match the domain and the database type? Money as `DecimalField`, not `FloatField`; timestamps as `DateTimeField` with `USE_TZ=True` | Narrowest correct type; avoid storing structured data in a `CharField` |
| `null` vs `blank` | Is absence valid in the database, the form, or both? | `null=True` only when the database must represent "unknown"; `blank=True` is a form concern |
| Default location | Should the default exist in Python, in the database, or neither? | Python default for simple values; database default when other writers insert rows |
| Uniqueness | Can two rows legally share the value? Is the key natural or surrogate? | Surrogate PK plus a `UniqueConstraint` for the natural key |
| `on_delete` | What must happen to children when the parent dies? | `PROTECT` for financial or auditable data; `CASCADE` only when children are meaningless alone |
| Indexes | Which exact query predicates and orderings exist? | Add indexes for measured queries, not every foreign key by habit |
| Related names | Will the reverse accessor be understandable and collision-free? | Set `related_name` explicitly on non-trivial relations |

`on_delete` is a Python-level policy by default: Django loads the related objects and runs signals. Django 6.1 added `DB_CASCADE`, `DB_SET_NULL` and `DB_SET_DEFAULT`, which let the database do it and therefore do **not** fire `pre_delete`/`post_delete`. Use them only when signal-free deletion is acceptable.

## Constraint and index strategy

```python
class Meta:
    constraints = [
        models.UniqueConstraint(fields=["tenant", "slug"], name="uniq_tenant_slug"),
        models.CheckConstraint(
            condition=models.Q(amount__gte=0), name="order_amount_non_negative"
        ),
    ]
    indexes = [
        models.Index(fields=["tenant", "-created_at"], name="order_tenant_recent_idx"),
        models.Index(
            fields=["status"],
            name="order_open_idx",
            condition=models.Q(status="open"),
        ),
    ]
```

- `condition=` is the Django 5.1+ keyword for `CheckConstraint`; older code uses `check=`. Do not copy an old snippet into a new project without checking the installed version.
- `UniqueConstraint` supports `condition` (partial unique), `expressions` and `include`/`nulls_distinct` where the backend supports them.
- `Model.full_clean()` validates constraints only when `validate_constraints=True`; `Model.validate_constraints()` does it directly. Database enforcement is separate and is what protects concurrent writers.
- Name constraints and indexes explicitly. Auto-generated names are hard to reference in later migrations and in error reports.
- A constraint that is added to an existing table must validate all rows. Backfill first, then add it in a controlled window.
- Check `EXPLAIN` for the actual query. A composite index serves a prefix of its columns; an index on `(tenant, created_at)` does not help a query filtering only on `created_at`.

## Migration inventory

```bash
python manage.py showmigrations
python manage.py makemigrations --check --dry-run
python manage.py makemigrations <app>
python manage.py sqlmigrate <app> 0007
python manage.py migrate --plan
```

Read every generated file before applying it. The dangerous operations are the ones that rewrite or lock a table: `AddField` with a non-null default on older engines, `AlterField` that changes type or nullability, `RemoveField`, `RenameField`, `AlterUniqueTogether`, adding an index non-concurrently, and any `RunSQL` or `RunPython` touching many rows.

## Zero-downtime expand / backfill / contract

Use this shape whenever old and new code must run at the same time.

1. **Expand.** Add a nullable column, a new table or a new index concurrently. Deploy code that writes both old and new shapes (dual write) and reads with a fallback.
2. **Backfill.** Run a batched data migration or command with a stable ordering, small batches, a sleep or throttle, and a resume point. Never hold one transaction over the whole table.
3. **Verify.** Compare counts and checksums between old and new representations; add a constraint only after the data satisfies it.
4. **Switch reads.** Deploy code that reads the new shape; keep dual write for one release.
5. **Contract.** Add the `NOT NULL` or unique constraint, then stop dual write, then drop the old column or table in a later release.

```python
def backfill_region(apps, schema_editor):
    Order = apps.get_model("orders", "Order")
    batch = 1000
    while True:
        ids = list(
            Order.objects.filter(region__isnull=True)
            .values_list("pk", flat=True)[:batch]
        )
        if not ids:
            break
        Order.objects.filter(pk__in=ids).update(region="unknown")


class Migration(migrations.Migration):
    dependencies = [("orders", "0006_order_region")]
    operations = [
        migrations.RunPython(backfill_region, migrations.RunPython.noop),
    ]
```

- Use the historical models from `apps`, not imported current models.
- A reverse function is mandatory unless irreversibility is stated and accepted. `migrations.RunPython.noop` is a valid reverse only when the data loss is acceptable and documented.
- Keep migrations deterministic and free of external network calls, current time defaults that cannot be replayed, and business logic that will change under the migration.

## Squashing and migration state

```bash
python manage.py squashmigrations <app> 0004 0012
python manage.py migrate <app> 0009   # backwards, only when reversible
```

- Squash on a clean history, review the generated replacement, and test fresh-install plus upgrade paths.
- `--fake` tells Django to record a migration as applied without running it. It can silently diverge state from schema. Use it only with a verified inspection and a written repair plan; `--fake-initial` is narrower (first migration for an existing table) but still needs review.
- `--prune` removes migrations that are no longer needed after squashing; it deletes files and must be reviewed.

## Multi-database routing

```python
class ReplicaRouter:
    def db_for_read(self, model, **hints):
        return "replica"

    def db_for_write(self, model, **hints):
        return "default"

    def allow_relation(self, obj1, obj2, **hints):
        return obj1._state.db == obj2._state.db

    def allow_migrate(self, db, app_label, model_name=None, **hints):
        return db == "default"
```

- A transaction is bound to one connection. `atomic(using="replica")` cannot see writes made on the primary.
- Reads from a replica may lag. Route read-after-write and anything inside the same business operation to the primary with `.using("default")`.
- `allow_migrate` decides where tables exist; keep replicas out of schema changes unless they are writable.
- Test routing with `django.test.TestCase.databases` and `TransactionTestCase`, not only with the default database.
