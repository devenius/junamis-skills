# Serving model: WSGI, ASGI, workers, health and shutdown

Load this when choosing an application server, sizing workers, or debugging timeouts, restarts and dropped requests.

## WSGI or ASGI

| Need | WSGI | ASGI |
|---|---|---|
| Ordinary request/response views | Sufficient and simplest | Works, with sync views run in a thread pool |
| WebSockets, long-lived connections, server-sent events | Not supported | Required |
| Async views and async middleware end to end | Limited | Native |
| Streaming responses | Supported by the server | Supported |
| Existing Gunicorn/uWSGI setup | Keep it | Migrate deliberately |

Django exposes both entrypoints: `application` in `wsgi.py` and `asgi.py`. The server imports the dotted path; confirm which one the deployment actually uses rather than assuming the file exists.

Do not move to ASGI to "make it faster" without a measurement. Under ASGI, synchronous work still consumes a thread from the pool, and a blocking database call in an async view blocks the event loop. A mixed codebase needs an explicit sync/async boundary.

## Worker sizing

- WSGI workers are processes. Each has its own connections and memory. Start from measured concurrency and the database's connection limit, not a formula; `2 × CPUs + 1` is a common starting heuristic for blocking work.
- ASGI servers may use multiple worker processes with an event loop each, or a single process with many tasks. Know which model the command uses.
- Count every process that opens a database connection: web workers, workers, scheduler, management commands. Pooling at the database or a connection pooler changes the arithmetic.
- Keep worker memory bounded with `max_requests` plus jitter where the server supports it; watch for leaks rather than masking them forever.
- Set `timeout` longer than the slowest legitimate request and shorter than the proxy's timeout so the app, not the proxy, decides. Log requests that approach it.

## Health checks

| Probe | Question | Should touch |
|---|---|---|
| Liveness | Is the process running and not deadlocked? | Nothing external, or a trivial local check |
| Readiness | Can this instance serve traffic now? | Database, cache, migrations applied, broker if the request needs it |
| Startup | Has initialization finished? | Migrations and warm caches, where the platform supports it |

A liveness probe that queries the database restarts every pod during a database outage. A readiness probe that never fails sends traffic to an instance that cannot serve it. Keep the checks cheap and give each one an explicit owner.

## Graceful shutdown

On `SIGTERM` the process should:

1. stop accepting new connections;
2. finish in-flight requests within the server's graceful timeout;
3. stop workers with a warm shutdown so a running task completes or is re-queued;
4. exit before the platform kills it.

The platform's termination grace period must exceed the server's graceful timeout plus the worker's soft timeout. If requests are still being cut off, inspect the order of those values and whether the proxy is still sending traffic after the signal.

## Proxies and headers

- Trust forwarded headers only from proxy addresses you control. Gunicorn's forwarded-allow-ips and Uvicorn's forwarded-allow-ips are allow-lists, not booleans.
- `SECURE_PROXY_SSL_HEADER` tells Django that the original request was HTTPS; set it only when the proxy sets and overwrites the header.
- `USE_X_FORWARDED_HOST` has similar trust requirements.
- `root_path`/`SCRIPT_NAME` is for a real mounted prefix, not for guessing.

## Containers

- Multi-stage build: build dependencies and static files in one stage, copy the artifact into a slim runtime.
- Run as a non-root user, pin the base image, and never bake secrets into layers.
- One process per container is the usual contract; the entrypoint should not silently run migrations in every replica.
- Handle `SIGTERM` directly (exec the server as PID 1 or use a small init).
- Set `PYTHONUNBUFFERED` for logs and a deterministic `DJANGO_SETTINGS_MODULE`.

## Version-dependent notes

- Server and worker helpers move between packages and releases (for example Uvicorn worker classes). Pin them and read the installed docs.
- Django's async support and middleware classes grow across releases; check the installed release notes.
- `check --deploy` warning IDs and messages change; treat the output, not a memorized list, as the source.
