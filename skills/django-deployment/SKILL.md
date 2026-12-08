---
name: django-deployment
description: "Use for taking Django from a development checkout to a repeatable production release: splitting settings by environment, choosing WSGI or ASGI and configuring workers, serving static and media files, sequencing migrations, running background workers and schedulers, passing manage.py check --deploy, adding health checks and graceful shutdown, and planning rollback. Activate for release pipelines, container images, Procfile or systemd units, static 404s, vanishing uploads, worker duplication and deploy-time migration risk."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: django
  category: backend
  kind: capability
---

# Django deployment

## Purpose and activation

A Django project is deployable when every step of the release is defined, idempotent where it must be and single-runner where it must be: build the artifact, apply migrations, collect static files, start web workers, start background workers and the scheduler, prove the release with checks and smoke tests, and roll back without corrupting data. Most deployment incidents are not server bugs; they are a missing step, a wrong path, a duplicated scheduler or a migration that ran before the code that understands it.

The outcome is a deployable, observable Django release with static and media paths verified, migrations sequenced safely, workers exercising one queue each, and a rollback that has been thought through.

Activate when:

- preparing a first production deploy or a new environment;
- static assets 404, uploaded files disappear after a restart, or the CDN serves stale hashes;
- moving from WSGI to ASGI (or the reverse), changing worker counts, timeouts or server;
- migrations run as part of a release and can lock or break a rolling deploy;
- background workers or a scheduler must run exactly once and on the right queue;
- `manage.py check --deploy` reports warnings, or health checks and graceful shutdown need defining;
- a container image, Procfile, systemd unit or CI release job is being written or reviewed.

Version anchor, verified 2026-12-08: Django 6.1.4 is the latest release and 5.2 LTS (5.2.20) is supported. Django 6.1 supports Python 3.12–3.15; 5.2 supports 3.10–3.14. The server, worker and storage libraries have their own versions; discover them from the lockfile rather than assuming.

## When not to use

- **Model, queryset, transaction or migration design itself**: use `django-data`. This skill sequences the migration into a release; it does not choose the schema operation.
- **Authentication, sessions, CSRF, permissions or admin exposure**: use `django-security`. This skill owns the environment split and release settings, and hands the threat review over.
- **Project layout, app boundaries or settings composition as architecture**: use `django-architecture`.
- **API contracts, serializers or DRF views**: use `django-api`.
- **Cluster topology, ingress, service mesh, autoscaling policy or multi-region traffic**: use `kubernetes`, `devops` or `cloud-reliability`.
- **Database engine tuning, backups and replication**: use `database` or `postgresql`; deployment owns when migrations run, not how the engine is administered.
- **A live incident**: stabilize and roll back with `reliability-incident-response` first.
- **Python packaging and interpreter management**: use `python` (planned) and record the gap.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Runtime | `python -V`, `python -m django --version`, pinned dependencies from `pyproject.toml`/lockfile |
| Entrypoints | `manage.py`, `wsgi.py`, `asgi.py`, the module path the server imports, `DJANGO_SETTINGS_MODULE` |
| Settings | `settings/` package or single module, environment variables, secret source, `DEBUG`, `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, `SECURE_*`, `STORAGES` |
| Serving | Gunicorn/Uvicorn/Daphne/Hypercorn/other, worker class and count, timeout, keep-alive, max requests, proxy in front |
| Static | `STATIC_URL`, `STATIC_ROOT`, `STATICFILES_DIRS`, storage backend, manifest hashing, CDN or proxy origin |
| Media | `MEDIA_URL`, `MEDIA_ROOT`, storage backend, upload limits, who serves it |
| Workers | Celery/RQ/Django-Q/other, broker URL, queues, concurrency, scheduler (beat/cron), singleton mechanism |
| Migrations | `showmigrations`, `migrate --plan`, who runs them, locking, whether they run per replica |
| Release config | Dockerfile, Procfile, systemd, Helm, CI job, entrypoint script, ordering of steps |
| Verification | Test command, `check --deploy`, health endpoints, smoke URLs, error reporting |
| Acceptance | One observable result: a hashed asset and an uploaded file survive a restart, a migration rolls forward and back, a worker processes one task once |

```bash
python -V
python -m django --version
python manage.py check --deploy
python manage.py showmigrations
python manage.py migrate --plan
python manage.py collectstatic --dry-run --noinput
```

If the settings module used by production, the storage backend or the worker topology cannot be established, stop and report the missing evidence.

## Workflow

1. **Discover.** Read the entrypoints, settings, lockfile and deployment config; record Django, Python, server and worker versions and the current topology.
2. **Define the release contract.** List the build artifact, migrate step, static step, web command, worker command and scheduler command. Mark each as idempotent, single-runner or per-replica.
3. **Validate settings.** Run `check --deploy` with production settings. Fix `DEBUG`, hosts, CSRF, cookie, proxy and secret issues before changing the server.
4. **Fix static and media paths.** Run `collectstatic`, confirm the storage backend, and request a hashed asset and an uploaded file from a fresh process.
5. **Sequence migrations.** Inspect `migrate --plan`; separate expand and contract steps; confirm old and new code can coexist during the rollout.
6. **Exercise workers.** Start worker and scheduler with production settings, submit a representative task, verify retries and timeouts, and prove only one scheduler runs.
7. **Verify the release.** Run the test suite and smoke checks against the built artifact; check health endpoints and graceful shutdown.
8. **Report and roll back.** Record versions, commands, status codes and every check that could not run; state the rollback path and its data implications.

## Correctness, security and operations

**Settings hygiene.** One settings package with a base and environment modules is a common shape; the important part is that production cannot silently inherit development values. Fail fast at startup when `SECRET_KEY`, the database URL or `ALLOWED_HOSTS` is missing. `DEBUG` must be false in production; a truthy string such as `DEBUG=False` parsed naively is still true, so parse booleans explicitly. Keep secrets out of the image and out of `collectstatic` output.

**WSGI versus ASGI.** WSGI is sufficient for synchronous request/response Django. ASGI is required for WebSockets, long-lived streams and some async middleware; Django still runs synchronous views in a thread pool under ASGI. Choose based on a feature that needs ASGI, not on fashion. Set worker count from measured concurrency and database connection limits, not a formula; `2 × CPUs + 1` is a starting heuristic for blocking WSGI workers, not a law. Each worker is a process with its own connections and in-memory state.

**Static files.** `STATICFILES_DIRS` is where sources live; `STATIC_ROOT` is the output `collectstatic` writes. They must differ. `ManifestStaticFilesStorage` (or its compressed variant) gives hashed names and cache busting; templates must use `{% static %}` so the manifest is consulted. The proxy or CDN must serve the same directory that was collected, and cache headers for hashed assets can be long while HTML stays short. Run `collectstatic` in the build or release step, not on every web worker.

**Media files.** Never write user uploads to a container's ephemeral filesystem or serve them from the same origin as application code without controls. Use object storage or a persistent volume, validate content type and size, randomize names, and serve through signed URLs or a controlled proxy. Separate `MEDIA_ROOT` from `STATIC_ROOT`.

**Migrations at deploy time.** Run migrations as a single release step, not from every worker's entrypoint. Use backward-compatible expand/contract changes so old and new processes coexist. `migrate --plan` first. Know which migrations lock: adding a non-null column, building an index, altering a type. Take a backup before destructive steps and never run an irreversible migration without one. `makemigrations --check` in CI prevents drift between models and committed migrations.

**Workers and scheduler.** Every replica starting `celery beat` duplicates scheduled tasks; run one scheduler with a singleton lock or use a platform cron. Separate queues for slow and critical work. Set task timeouts and retry policy, and make retried tasks idempotent. Health-check the broker and worker, not just the web process.

**Health checks and graceful shutdown.** Liveness should prove the process is alive, not that the database is reachable; a database dependency in liveness turns an outage into a restart loop. Readiness should prove the worker can serve traffic (migrations applied, cache and database reachable). On `SIGTERM`, stop accepting new requests, finish in-flight work within the server's graceful timeout, and let workers warm-shutdown. Set the platform's termination grace period longer than the server timeout.

**Proxy and CSRF.** TLS often terminates at a proxy. Set `SECURE_PROXY_SSL_HEADER` only when the proxy strips and sets the forwarded header itself, and list trusted proxy addresses. `CSRF_TRUSTED_ORIGINS` needs the scheme and host. Do not disable CSRF to fix a 400; diagnose the origin, cookie and header.

**Version-dependent advice.** `STORAGES` replaced `STATICFILES_STORAGE` and `DEFAULT_FILE_STORAGE` (deprecated in 4.2, removed later); older projects still use the old settings. `collectstatic` options and manifest storage behavior vary by release. `check --deploy` warning IDs change. Uvicorn's worker helpers have moved between packages across releases. Read the installed versions.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Static 404 after deploy | Direct request to a hashed asset; storage listing; CDN origin path | Run `collectstatic` in the release, point the proxy/CDN at `STATIC_ROOT`, fix cache keys |
| Ephemeral media | Upload a file, restart, read it back | Move to object storage or a persistent volume with explicit permissions |
| Migration lock or data loss | `migrate --plan`, `sqlmigrate`, lock waits, failed deploy | Expand/contract, backup, controlled window, tested reverse or forward fix |
| Worker duplication | Duplicate task IDs or emails; two schedulers in logs | Singleton beat lock or platform cron; one queue per worker group |
| Proxy/CSRF mismatch | Redirect loop, 400 on POST, `X-Forwarded-Proto` ignored | Correct `SECURE_PROXY_SSL_HEADER`, trusted proxies and `CSRF_TRUSTED_ORIGINS` |
| Secrets in the image or logs | Image inspection, log search | Remove, rotate, rebuild, fail-fast at startup instead of a default |
| Debug page in production | `check --deploy`, response body | Set `DEBUG=False`, `ALLOWED_HOSTS` to real hosts, redeploy |
| Workers starved by long requests | Queue latency, timeouts | Separate queues, timeouts, more workers or async I/O after measurement |

**Destructive boundaries.** Do not run `migrate`, `collectstatic --clear`, storage cleanup or a worker purge against production without a verified backup and a rollback statement. Stop if secrets, storage ownership or database ownership are unknown.

## Verification and completion criteria

Run the project's own commands and report **passed**, **failed** or **not run**:

```bash
python manage.py check --deploy
python manage.py makemigrations --check --dry-run
python manage.py migrate --plan
python manage.py collectstatic --noinput --dry-run
python manage.py test
```

Task-specific evidence:

- a direct request for a hashed static asset and for an uploaded media file after a fresh process start;
- the exact `check --deploy` output before and after, with warning IDs;
- a migration applied to a copy and reversed or forward-fixed;
- a submitted worker task with its ID, retry and timeout behaviour, and proof of a single scheduler;
- a `SIGTERM` observation showing in-flight requests finishing within the graceful timeout;
- a health-check response for liveness and readiness, with the dependency each one touches.

Complete when:

- Django, Python, server, worker and storage versions are recorded;
- every release step is listed with its ordering and single-runner status;
- static and media persistence is proved, not assumed;
- migrations are backward compatible and the rollback path is stated;
- executed checks are reported with output, and unexecuted ones are labeled as residual risk.

## Related first-party skills

Load only what the task needs; family and parent links are advisory.

- `django` — family entry for broad Django work.
- `django-data` — migration design, query and transaction correctness behind the release step.
- `django-security` — hardening, sessions, CSRF, admin exposure; pair it with this skill's settings split.
- `django-architecture` — project and settings structure as an architecture decision.
- `django-api` — the HTTP contract that smoke tests exercise.
- `backend`, `devops`, `observability`, `testing`, `backend-testing` — service operations, pipelines, telemetry and test strategy.
- `kubernetes`, `cloud-reliability`, `reliability-rollback`, `reliability-incident-response` — platform orchestration, resilience and rollback when the target requires them.
- `database`, `postgresql`, `database-migrations` — engine-level migration and backup concerns.
- `security-secrets` — secret lifecycle and rotation.
- `python` (planned) — packaging and interpreter conventions; record the gap.

## External recommendations

None. `catalog/external-skills.yaml` has no verified entry that applies to Django deployment, so this skill relies on official Django, server, worker and platform documentation plus the first-party skills above. Nothing is installed, copied or bundled.

## Sources

- Django 6.1.4 download page and support table. https://www.djangoproject.com/download/ — accessed 2026-12-08.
- Django FAQ, *What Python version can I use with Django?* https://docs.djangoproject.com/en/6.1/faq/install/ — accessed 2026-12-08.
- Django, *How to deploy Django* and the deployment checklist. https://docs.djangoproject.com/en/6.1/howto/deployment/ and https://docs.djangoproject.com/en/6.1/howto/deployment/checklist/ — accessed 2026-12-08.
- Django, *Deploying static files* (`STATIC_ROOT`, `collectstatic`, manifest storage). https://docs.djangoproject.com/en/6.1/howto/static-files/deployment/ — accessed 2026-12-08.
- Django, *Settings reference* (`ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, `SECURE_*`, `STORAGES`). https://docs.djangoproject.com/en/6.1/ref/settings/ — accessed 2026-12-08.
- Django, *Migrations* and `check` management command. https://docs.djangoproject.com/en/6.1/topics/migrations/ and https://docs.djangoproject.com/en/6.1/ref/django-admin/#check — accessed 2026-12-08.

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Serving model](references/serving-model.md) | Choosing WSGI or ASGI, sizing workers, configuring timeouts, health checks and graceful shutdown |
| [Static and media](references/static-and-media.md) | Debugging 404s, choosing storage backends, hashing, cache headers, upload serving and persistence |
| [Release sequence](references/release-sequence.md) | Ordering build, migrate, collectstatic, web, worker and scheduler steps, and planning rollback |
| [Verification](references/verification.md) | Building the check --deploy, smoke, worker and shutdown evidence for a release |
| [Sources](references/sources.md) | Confirming the exact version, page or date behind a claim |
