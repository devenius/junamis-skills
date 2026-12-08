---
name: django-architecture
description: "Use for Django structural decisions: app boundaries, service and selector layers, fat models versus services, settings environments, signals versus explicit calls, dependency direction and testable structure. One Django family capability; it does not own model/migration mechanics, DRF endpoint design, security policy or deployment."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: django
  category: backend
  kind: capability
---

# Django architecture

## Purpose and activation

Django gives a project a small set of strong defaults: apps, models, views, templates and a settings object. Architecture is the set of decisions about where code goes when those defaults stop being enough: which app owns a concept, whether business logic lives in a model method, a service function or a view, how settings differ per environment, and whether a signal or an explicit call connects two parts.

The outcome is a structure that can be explained in one diagram, tested without a running server, and changed in one place. The failure it prevents is the "everything app": models that import views, signals that fire during migrations, settings that differ silently between environments, and tests that need a full stack to exercise one rule.

Activate when:

- a new app, package or layer is proposed, or an existing one has become a dumping ground;
- business logic is duplicated across views, serializers, admin, management commands and signals;
- settings have grown environment-specific branches or are split across a package;
- a signal is used to connect behavior that needs to be explicit, ordered or transactional;
- imports form a cycle or the dependency direction is unclear;
- tests need too much setup because the logic is entangled with the framework.

Do not activate for a single model field, a migration, one serializer, a security setting or a deployment config; route those to the owning sibling.

Version anchor, verified on 2026-12-08: Django 6.1.4 is the current release (security release, 2026-12-02); Django 6.1 supports Python 3.12–3.15, 6.0 supports 3.12–3.14 and 5.2 LTS supports 3.10–3.14. Django 6.0 added CSP support, template partials and the Tasks framework and changed `DEFAULT_AUTO_FIELD` to `BigAutoField`; Django 6.1 added fetch modes, database-level delete options and `MAILERS`. These are orientation points; discover the installed set.

## When not to use

- **Model, migration, transaction or query work**: use `django-data`.
- **DRF serializer/viewset/pagination/schema work**: use `django-api`.
- **Middleware, sessions, CSRF, permissions or admin hardening**: use `django-security`.
- **WSGI/ASGI serving, static files, workers or release config**: use `django-deployment`.
- **Broad unclassified Django work**: start with `django`.
- **A generic architecture question not tied to Django**: use `backend-architecture` or `software-architecture`.
- **Python packaging and imports as a language concern**: use `python` (planned); record the gap.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Version and settings | Django/Python versions; `DJANGO_SETTINGS_MODULE`; single module or package; environment-specific files |
| App graph | `INSTALLED_APPS`; local apps; imports between apps; `AppConfig` labels and `ready()` |
| Layers | Where models, services, selectors, forms, serializers, views, tasks and admin live; duplicated logic |
| Entrypoints | HTTP views, DRF viewsets, admin, management commands, background tasks, signal receivers |
| Data access | Direct ORM calls per layer; manager/queryset usage; transaction ownership |
| Settings | Environment variable source; secrets; defaults; debug/testing overrides; fail-fast validation |
| Signals | `post_save`/`pre_save`/`m2m_changed` receivers; registration location; side effects |
| Tests | Test runner; fixture strategy; which tests hit the database; the fastest test for one business rule |
| Acceptance | A measurable structural check: import graph clean, one rule tested in isolation, settings validated at startup |

Discovery commands:

```bash
python -V
python -m django --version
python manage.py check
rg -n "^from |^import " apps/ --glob '*.py' | head -100
rg -n "receiver\(|post_save|pre_save|m2m_changed|transaction.on_commit" --glob '*.py' .
rg -n "DJANGO_SETTINGS_MODULE|os.environ|getenv|SECRET_KEY|DEBUG" --glob '*.py' .
python -m pytest --collect-only -q 2>/dev/null || python manage.py test --list-tests 2>/dev/null || true
```

## Workflow

1. **State the structural problem.** Name the symptom ("refund logic exists in four places") and the outcome ("one callable used by API, admin and command").
2. **Inventory the current graph.** List apps, entrypoints and the import edges between them. Note cycles and framework imports in domain code.
3. **Decide the boundary.** Use the tables below to choose app, layer and dependency direction. Prefer the smallest move that removes the duplication.
4. **Place the logic.** Put a rule in exactly one owner: a model method for intrinsic state, a service for a use case spanning models or side effects, a selector for read queries, a serializer/form for input shape.
5. **Make the settings explicit.** Separate environment values from policy; validate required values at startup; never branch on `DEBUG` inside domain code.
6. **Replace implicit connectors.** Prefer an explicit call at the transaction boundary; if a signal remains, document why, register it once and make it idempotent.
7. **Prove it with tests.** Write one fast test for the rule without HTTP, one integration test through the chosen entrypoint, and a check that the old duplicate path is gone.
8. **Report.** Show the before/after graph, files moved, settings changed, tests run and anything not verified.

### App boundary heuristics

| Signal | Likely decision |
|---|---|
| Models are only used together and migrate together | One app |
| Two apps always change in the same commit | Consider merging or making one depend on the other explicitly |
| An app imports many unrelated apps | It is a "core"/"common" dumping ground; split by domain |
| An app has views but no models or templates | It may be a presentation layer over another app; move views or make the dependency explicit |
| A reusable capability could be published separately | Keep it self-contained with a narrow public API |

### Fat models versus services

| Logic | Put it in | Why |
|---|---|---|
| Invariant about one instance ("an order cannot ship before payment") | Model method or `clean()`/constraint | Closest to the data; reusable everywhere |
| Query used by several callers | Custom manager/queryset or selector | One place to optimize and test |
| Use case spanning models, external calls, email or tasks | Service function | Explicit transaction and side-effect boundary |
| Input shape and field errors | Form/serializer | Framework-specific validation lives at the edge |
| Presentation/formatting | Template or serializer | Not a domain rule |

A "fat model" is fine for intrinsic invariants. It becomes a problem when the model imports mail, HTTP clients, tasks or the request. A service layer is not automatically better: a service that only wraps `Model.objects.create()` adds indirection. Move logic when it has a second caller, a transaction boundary or an external effect.

### Settings environments

| Pattern | Use when | Constraint |
|---|---|---|
| One `settings.py` reading environment variables | One deployment shape, twelve-factor config | Required values must fail fast; defaults documented |
| `base.py` + `dev.py`/`test.py`/`prod.py` | Real behavioral differences (debug tooling, storage, email) | Every entrypoint names its module; no silent inheritance |
| Per-service settings modules | Several services share a package | Keep shared policy in base and differences explicit |

Rules: secrets from environment/secret manager; `DEBUG` false by default outside dev; `ALLOWED_HOSTS` explicit; no domain code branching on `DEBUG`; validate settings at startup (`manage.py check`, a settings schema, or an explicit assertion).

### Signals versus explicit calls

Use a signal when the sender must remain decoupled from unknown receivers (a third-party app, plugin registration, audit hooks). Use an explicit call when ordering, failure handling, transaction boundaries or testability matter.

Risks of signal-driven behavior:

- receivers run in the same transaction as the save; an exception can roll back the write;
- `post_save` fires during fixtures and migrations unless guarded;
- ordering between receivers is not obvious;
- the call graph disappears from static reading;
- `update()` and `bulk_create()` do not send `save()` signals for each row.

If a side effect must happen only after commit, use `transaction.on_commit()` rather than a bare `post_save` receiver. See [signals and dependencies](references/signals-and-dependencies.md).

## Correctness, security and operations

**Correctness.** Keep dependency direction one-way: presentation → application/domain → data. A model importing a view or a serializer is a cycle waiting to happen. `AppConfig.ready()` runs during management commands, so registration must be idempotent and must not query the database. Import-time side effects (HTTP calls, file reads, settings mutation) make tests and deploys unpredictable.

**Security.** Architecture decides whether authorization is enforceable. Put the policy at a boundary every entrypoint passes through (a service function or a shared permission layer), not only in the HTTP view; admin, commands and tasks must enforce the same rule. Do not let `DEBUG` change authorization or data paths. Keep secrets in settings from the environment and out of domain objects and logs.

**Operations.** A settings split must be visible in every entrypoint (`manage.py`, `asgi.py`, `wsgi.py`, task workers, test config). A structure that only works in `runserver` is not an architecture. Migration and app boundaries affect deploy order: splitting an app changes migration history and requires a deliberate plan (owned by `django-data`).

**Testability.** The test pyramid for Django usually means: `SimpleTestCase` for pure logic, `TestCase` for database-backed rules wrapped in a transaction, `TransactionTestCase` when transaction behavior itself is tested, and the test client for the HTTP contract. Architecture is good when the business rule can be tested without HTTP or a browser.

**Version-dependent advice.** App registry and settings behavior change across Django majors; `DEFAULT_AUTO_FIELD` changed in 6.0; the Tasks framework (6.0) is a new place for background work; template partials (6.0) change template organization. Verify against the installed release rather than applying the newest idiom to an older project.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Everything app | One app holds unrelated models; many cross-app imports from it | Split by domain; keep a narrow shared package |
| Fat model with side effects | `models.py` imports mail, requests, tasks or the request object | Extract a service; keep invariants on the model |
| Anemic service wrapper | Service only forwards to one ORM call | Delete it or move the real rule into it |
| Signal spaghetti | Receivers for business rules; order-dependent tests; duplicate side effects | Replace with explicit calls at the use-case boundary; keep signals for decoupled hooks |
| Settings drift | Dev and prod differ in behavior, not only credentials | Explicit modules, startup validation, one documented mapping |
| Circular imports | Import error or local imports scattered everywhere | Enforce direction; move shared types to a low-level module |
| Tests need the world | A unit rule requires HTTP, mail and a task broker | Isolate the rule in a pure function or service and fake the boundary |
| `ready()` side effects | Commands or migrations fail; duplicate registration | Idempotent registration, no DB access in `ready()` |

## Verification and completion criteria

```bash
python manage.py check
python manage.py diffsettings
pytest -q tests/test_<area>.py
python -c "import ast, pathlib; [print(p) for p in pathlib.Path('apps').rglob('*.py')]"  # inventory point
```

Add task-specific evidence:

- an import-graph check (for example `pydeps`, `import-linter` or a small script) showing no forbidden edge;
- a unit test for the business rule with no HTTP client;
- an integration test through the API/admin/command entrypoint;
- a settings check proving required values fail fast when missing;
- a before/after diff showing the duplicate path removed.

Complete when:

- the app/layer boundary and dependency direction are stated and drawn;
- the rule has exactly one owner and the other paths call it;
- settings are explicit per environment and validated at startup;
- signals are either justified or replaced by explicit calls;
- tests demonstrate the rule in isolation and through one entrypoint;
- checks that ran are reported; unrun checks and migration/deploy implications are labeled.

## Related first-party skills

- `django` (family entry), `django-data`, `django-api`, `django-security`, `django-deployment` — the other Django capabilities.
- `backend-architecture`, `backend-business-logic`, `backend-configuration` — framework-independent structure and settings guidance.
- `software-architecture` — architecture decision records and tradeoffs not specific to Django.
- `database-modeling`, `database-transactions` — where app boundaries follow data boundaries.
- `authentication-authorization` — policy design when the boundary is an authorization decision.
- `testing`, `testing-integration` — test strategy beyond Django's runner.
- `python` (planned) — packaging and import conventions; record the gap.

## External recommendations

None. This skill relies on official Django documentation plus the first-party skills above. First-party fallback: this skill's references and `django`.

## Sources

- Django, *Download Django* (6.1.4 latest; support table). https://www.djangoproject.com/download/ — accessed 2026-12-08.
- Django, *FAQ: Installation* (Python support matrix). https://docs.djangoproject.com/en/6.1/faq/install/ — accessed 2026-12-08.
- Django, *Applications* (`INSTALLED_APPS`, `AppConfig`, `ready()`). https://docs.djangoproject.com/en/6.1/ref/applications/ — accessed 2026-12-08.
- Django, *Settings* and *Settings reference*. https://docs.djangoproject.com/en/6.1/topics/settings/ and https://docs.djangoproject.com/en/6.1/ref/settings/ — accessed 2026-12-08.
- Django, *Signals* (synchronous and asynchronous sending, transaction interaction). https://docs.djangoproject.com/en/6.1/topics/signals/ — accessed 2026-12-08.
- Django, *Testing tools* (`SimpleTestCase`, `TestCase`, `TransactionTestCase`). https://docs.djangoproject.com/en/6.1/topics/testing/ — accessed 2026-12-08.
- Django, *6.0 release notes* (CSP, template partials, Tasks, `DEFAULT_AUTO_FIELD`). https://docs.djangoproject.com/en/6.1/releases/6.0/ — accessed 2026-12-08.
- Django, *6.1 release notes* (fetch modes, DB-level delete options, `MAILERS`, calendar versioning). https://docs.djangoproject.com/en/6.1/releases/6.1/ — accessed 2026-12-08.
- Django, *Migrations* (app boundaries affect migration history). https://docs.djangoproject.com/en/6.1/topics/migrations/ — accessed 2026-12-08.

The dated register is in [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [App boundaries](references/app-boundaries.md) | Splitting or merging apps, deciding ownership, or fixing a "core" dumping ground |
| [Service and selector layers](references/service-selector-layers.md) | Deciding where business logic lives, extracting a service, or separating reads from writes |
| [Settings environments](references/settings-environments.md) | Splitting settings, validating configuration, or removing environment branches from domain code |
| [Signals and dependencies](references/signals-and-dependencies.md) | Choosing signals versus explicit calls, enforcing import direction, or breaking a cycle |
| [Sources](references/sources.md) | Confirming the exact version, page or date behind a claim |
