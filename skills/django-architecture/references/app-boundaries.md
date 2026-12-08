# App boundaries

A Django app is a Python package with an `AppConfig`, optional models, migrations, views, templates and tests. It is a unit of reuse and migration, not a mandatory unit of architecture. The goal is boundaries that match how the domain changes.

## What an app owns

| App type | Owns | Does not own |
|---|---|---|
| Domain app (`orders`) | Order models, invariants, selectors, services, API views for that resource | Customer identity, billing provider details |
| Supporting app (`billing`) | Invoices, payment attempts, provider adapter | Order lifecycle rules |
| Integration app (`integrations.stripe`) | External client, webhook translation | Core domain decisions |
| Project package (`config`) | Settings, root URLs, ASGI/WSGI | Business logic |
| Shared package (`common`) | Base model, abstract mixins, small utilities | Everything that did not fit elsewhere |

If an app cannot be described without listing five unrelated nouns, it is not a bounded context.

## Splitting an app

Split when:

- two groups of models are never queried together and migrate on different schedules;
- a team or owner works on one part almost exclusively;
- the app could be reused or extracted with a narrow public API;
- tests for one part need fixtures from an unrelated part.

Do not split when:

- the parts share a transaction and always change together;
- the split would create a circular dependency;
- it is only a rename of a views/models/forms layer (that is layering, not a domain boundary).

Splitting an app has migration consequences: `migrations` are tracked per app label, and moving a model between apps requires a migration plan, not a file move. Hand that plan to `django-data`.

## Merging an app

Merge when two apps always deploy together, import each other's models, and never make sense alone. Fewer, honest apps beat many ceremonial ones. Keep the app label stable if it affects `AUTH_USER_MODEL`, content types or permissions; renaming an app is a data migration.

## The `core` trap

A `core` app becomes a dumping ground when "it doesn't fit anywhere" is the selection rule. Common symptoms:

- `core/models.py` imports from every app;
- `core/views.py` has endpoints for unrelated resources;
- every app imports `core`, and `core` imports several apps back.

Recovery: inventory each symbol, assign it to a domain or to a truly shared primitive, move it with tests, and keep `common` dependency-free (no imports from domain apps).

## AppConfig

```python
class OrdersConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"  # only if supporting pre-6.0
    name = "apps.orders"
    label = "orders"
    verbose_name = "Orders"

    def ready(self):
        from . import signals  # noqa: F401  (register once, idempotent)
```

- Keep `ready()` idempotent and free of database access; it runs for `migrate`, `shell`, tests and every worker.
- An explicit import is clearer than a string-based autodiscovery if you must register handlers.
- `label` avoids collisions when the package path differs from the intended app name.

## Public interface

Treat an app like a library: other apps should import from a small, documented surface (`apps.orders.services`, `apps.orders.selectors`), not from its models, views and internals at will. A simple enforcement mechanism is an import-linter contract or a test that greps forbidden imports.

## Checklist

- Can you name the app's responsibility in one sentence?
- Do its models change together?
- Is the dependency direction one-way?
- Does another app import its internals directly?
- Is `ready()` side-effect safe under `migrate` and tests?
- Would splitting or merging change migration history, and is that plan written down?
