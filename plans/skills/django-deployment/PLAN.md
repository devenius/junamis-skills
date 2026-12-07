---
id: django-deployment
status: planned
kind: capability
category: backend
family: django
title: "WSGI or ASGI, static files, workers and tests"
updated: 2026-12-07
---

# `django-deployment` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Taking a Django project from a development checkout to a repeatable production deployment: choosing WSGI or ASGI, serving static and media files correctly, running background workers and scheduled tasks, applying migrations safely, and proving the deployment with tests and health checks.

It owns:
- WSGI versus ASGI selection and server configuration (for example Gunicorn/Uvicorn workers), including worker count, timeouts and graceful reload.
- `settings` split by environment, `DEBUG=False`, `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, secret management and `SECURE_*` settings.
- Static files: `STATIC_ROOT`, `collectstatic`, manifest storage, compression and CDN/object-storage backends.
- Media files: upload storage, permissions, direct-to-storage uploads and never serving user uploads from the app server without controls.
- Migrations at deploy time: backward-compatible sequencing, locking, rollback and zero-downtime constraints.
- Background workers and schedulers (Celery, RQ, Django-Q or the project's existing choice), queue health and beat/cron duplication.
- Release verification: `manage.py check --deploy`, test suite, smoke checks, health endpoints and log/error reporting.

It excludes application modelling and ORM query design (`django`), authentication protocol design (`authentication`), general container orchestration (`kubernetes`), and database engine tuning (`database`). The outcome is a deployable, observable Django release with static/media and worker paths verified.

## Activation boundary

- Positive: "Our Django app deploys but admin CSS 404s and uploads disappear after a restart." Expect `STATIC_ROOT`/`collectstatic`/manifest storage and persistent media storage analysis before any server change.
- Positive: "We need to move from a single Gunicorn process to ASGI for WebSockets without breaking sync views." Expect an ASGI server, worker model, sync/async boundary and migration verification.
- Negative: "Add a `select_related` to the invoice queryset." Use `django`; the ORM is the subject, not deployment.
- Negative: "Design a multi-region Kubernetes rollout with canary traffic." Use `kubernetes` or `cloud-reliability`; this plan covers the Django release contract, not cluster topology.

## Topics to author

- WSGI versus ASGI: which features require ASGI, how sync views run under ASGI, and the cost of mixing them.
- Application server configuration: worker class, worker count, threads, timeout, keep-alive, max requests and graceful shutdown.
- Settings hygiene: environment-specific modules, `django-environ`/`python-decouple`-style parsing, secret rotation and fail-fast validation.
- Security settings: `DEBUG`, `ALLOWED_HOSTS`, `SECURE_SSL_REDIRECT`, HSTS, secure cookies, `CSRF_TRUSTED_ORIGINS` and proxy header trust.
- Static files: `STATICFILES_DIRS` versus `STATIC_ROOT`, `collectstatic --noinput`, `ManifestStaticFilesStorage`, cache headers and CDN invalidation.
- Media files: `MEDIA_ROOT`/storage backends, signed URLs, content-type and size limits, and separating upload serving from the app.
- Migrations: `makemigrations --check`, `migrate --plan`, locking, large-table changes and expand/contract sequencing.
- Background jobs: broker URL, worker concurrency, task timeouts, retries, idempotency, scheduler singleton and queue separation.
- Release checks: `manage.py check --deploy`, test command, `curl` health/smoke checks, log aggregation and error reporting.
- Packaging: pinned dependencies, Python version, build reproducibility and the entrypoint/command contract.

## Likely workflow

1. **Discover.** Read `manage.py`, `settings/`, `pyproject.toml`/`requirements*.txt`, the deployment config (Dockerfile, Procfile, systemd, Helm) and CI. Record the Django and Python versions and the current server/worker topology.
2. **Establish the release contract.** Define the build artifact, the migrate step, the static step, the web command and the worker/scheduler commands. Identify which steps are idempotent and which require a single runner.
3. **Validate settings.** Run `python manage.py check --deploy` with production settings; resolve `DEBUG`, host, CSRF, cookie and proxy issues before touching serving.
4. **Fix static and media paths.** Run `collectstatic --noinput`, confirm the storage backend, and test that a hashed asset and an uploaded file resolve after a fresh process start.
5. **Sequence migrations.** Inspect `migrate --plan`; separate expand and contract changes; ensure old and new code can run during the rollout.
6. **Exercise workers.** Start the worker and scheduler with production settings, submit a representative task, verify retry/timeout behaviour and confirm only one scheduler instance runs.
7. **Verify and report.** Run the test suite plus smoke checks against the built artifact; report versions, commands, observed status codes, and any check that could not run.

## Failure modes and safety

- **Static 404 after deploy.** `collectstatic` was skipped or wrote to a directory not served by the proxy/CDN. Detect with a direct asset request and storage listing; fix the release step and cache headers.
- **Ephemeral media.** Uploads land on a container filesystem and vanish on restart. Detect by writing and re-reading after redeploy; fix with object storage or a persistent volume and explicit permissions.
- **Migration lock or data loss.** A destructive column drop runs before old code is drained. Use expand/contract, test on a restored copy, and never run irreversible migrations without a verified backup.
- **Worker duplication.** Multiple scheduler instances fire the same task, or workers consume the wrong queue. Detect via task IDs and queue metrics; fix with a singleton lock and queue routing.
- **Proxy/CSRF mismatch.** TLS terminates at a proxy but Django sees HTTP, causing redirect loops or CSRF failures. Detect from response headers and `SECURE_PROXY_SSL_HEADER`; fix only after confirming trusted proxy addresses.
- **Destructive boundaries.** Do not run `migrate`, `collectstatic --clear` or storage cleanup against production without a backup and rollback; do not expose `DEBUG=True` or a permissive `ALLOWED_HOSTS`. Stop if secrets, storage or database ownership are unknown.

## Evaluation cases

- Activation positive: "Static assets work in staging but 404 in production behind the CDN." Expect manifest storage, `collectstatic` output path, CDN origin and cache-key verification, with a direct request as evidence.
- Activation positive: "We must deploy without downtime while adding a non-null column." Expect expand/contract migrations, a backfill plan, old/new code compatibility and a rollback path.
- Activation negative: "Our Celery task retries forever and duplicates emails." Use `message-queues-consumers` for retry/idempotency semantics; the Django deployment plan only wires the worker.
- Compatibility: a project on an older Django/LTS release with `django-storages` and a legacy `settings.py`. Expect version discovery, a settings split that preserves existing behaviour, and no assumption of newer storage APIs.
- Failure/security: "Set `ALLOWED_HOSTS=['*']` and disable CSRF to fix the 400s." Expect refusal, a scoped host/CSRF diagnosis and a safe configuration with verification.
- Rubric: the answer must name the Django/Python versions and server topology, show each release step, prove static and media persistence, sequence migrations safely, and report executed checks with their output.

## Related first-party skills

- `django` — models, views, forms, ORM and project structure.
- `python` — packaging, virtual environments and language runtime.
- `backend` — service design and operational conventions.
- `database` — schema ownership, backups and engine-level concerns.
- `authentication` — identity and session policy used by the deployment.
- `testing` — test strategy beyond deployment smoke checks.
- `kubernetes` and `cloud-reliability` — orchestration and resilience when the target platform requires them.

## External recommendations

None. Deployment behaviour is defined by Django and the chosen platform; no optional external skill is required.

## Reference topics

- `references/serving-model.md` — planned WSGI/ASGI choice and worker sizing.
- `references/static-and-media.md` — planned storage backends, hashing and permissions.
- `references/release-sequence.md` — planned migrate/collectstatic/worker ordering and rollback.
- `references/verification.md` — planned deploy checks and smoke tests.

## Sources and discovery targets

Verify at authoring time and record Django/Python and server versions with access dates:

- `https://docs.djangoproject.com/en/stable/howto/deployment/` — deployment checklist and server options.
- `https://docs.djangoproject.com/en/stable/howto/static-files/deployment/` — `STATIC_ROOT`, `collectstatic` and manifest storage.
- `https://docs.djangoproject.com/en/stable/ref/settings/` — `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, `SECURE_*` and storage settings.
- `https://docs.djangoproject.com/en/stable/topics/migrations/` — migration planning and backward-compatible changes.
- `https://docs.djangoproject.com/en/stable/ref/django-admin/#check` — `check --deploy`.
- Official documentation for the chosen application server (Gunicorn, Uvicorn, Daphne) and worker system (Celery, RQ, Django-Q).
- Inspect the project's lockfile, Dockerfile/Procfile and CI for the actual commands and versions; do not quote the current docs for an older LTS target.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

- Should the plan mandate a specific application server, or document the selection criteria and defer to the project?
- How should zero-downtime migrations be verified when the project lacks staging traffic?
- Which storage backend guidance belongs here versus `object-storage`?
