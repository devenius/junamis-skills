# Family selection

The Django family has six entries: the `django` family entry and five capabilities. Select one owning capability for the requested slice; never load the whole family.

## Child matrix

| Child | Primary triggers | Evidence it owns | Hand off when |
|---|---|---|---|
| `django-architecture` | App boundaries, service/selector layers, settings environments, dependency direction, signals versus explicit calls, testable structure | A layout decision, import graph or settings split | The change is a model, endpoint or deploy detail |
| `django-data` | Models, fields, indexes, constraints, migrations, transactions, QuerySets, N+1, explain plans | Migration diff, query count, SQL plan | The engine itself is the question |
| `django-security` | Middleware, sessions, CSRF, permissions, admin hardening, secrets, password validators, auth integration | Settings diff, permission test, CSRF/proxy reproduction | The task is identity protocol design |
| `django-api` | DRF serializers, viewsets, routers, validation, pagination, filtering, throttling, error shapes, versioning, OpenAPI | Serializer contract, query count, schema diff, 400/401/403/404/429 tests | The task is plain template views or model design |
| `django-deployment` | WSGI/ASGI serving, static/media, workers, health checks, containers, release configuration | Entrypoint, server config, static manifest, worker topology | The task is local application behavior |

## Cross-domain routing

| Concern | Primary skill | Django skill that stays involved |
|---|---|---|
| Python language, typing, packaging, virtualenv | `python` (planned) | `django` applies the project's conventions; record the gap |
| PostgreSQL engine, indexes, plans, vacuum, pooling | `postgresql*` | `django-data` owns the ORM side |
| Schema design, transactions, migrations as concepts | `database*`, `database-transactions`, `database-migrations` | `django-data` adapts them to Django |
| OIDC/OAuth, credentials, sessions, authorization policy | `authentication*`, `authentication-authorization` | `django-security` integrates them |
| Infrastructure, CI/CD, environments, release | `devops*` | `django-deployment` owns the Django-specific configuration |
| HTTP API contract, versioning policy | `api-design-rest`, `api-design-versioning` | `django-api` implements it |
| Test strategy and harness design | `testing`, `testing-integration` | Each Django skill owns its Django-specific test patterns |
| General server architecture | `backend`, `backend-architecture` | `django-architecture` maps it to Django |

Rule: the framework skill owns the adaptation, not a copy of the dependency. Link to the smallest useful adjacent skill and do not restate its guidance.

## Compatibility matrix

| Django | Python | Notes (verified 2026-12-08) |
|---|---|---|
| 6.1 | 3.12, 3.13, 3.14, 3.15 | 3.15 support added in 6.1.3; current release 6.1.4 |
| 6.0 | 3.12, 3.13, 3.14 | `DEFAULT_AUTO_FIELD` now defaults to `BigAutoField`; CSP, template partials, Tasks |
| 5.2 LTS | 3.10, 3.11, 3.12, 3.13, 3.14 | 3.14 added in 5.2.8; extended support to April 2028 |

Django REST framework 3.18.3 requires Python 3.10+ and Django 5.2, 6.0 or 6.1. A project on an older combination must be upgraded deliberately; do not apply 6.x idioms to a 4.2 or 5.x project.

Always establish the actual pair from the environment or lockfile:

```bash
python -V
python -m django --version
python -c "import rest_framework; print(rest_framework.VERSION)" 2>/dev/null || true
```

## Handoff contract

When routing to a child, include:

1. **Detected versions** and the settings module.
2. **The user-visible outcome** and acceptance evidence.
3. **The owning child** and the siblings deliberately not loaded.
4. **The traced path** (URL → view → serializer/form → model) with the observed failure or baseline.
5. **Constraints**: project conventions, compatibility targets and anything not to change.
6. **Open risks**: migration, security, async or deployment concerns the child must address.

A handoff that omits versions and evidence forces the child to rediscover them and is likely to produce generic advice.
