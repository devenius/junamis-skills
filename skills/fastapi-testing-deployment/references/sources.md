# Sources and version notes

## When to load this reference

Load when a claim depends on the FastAPI test client, httpx transport, Uvicorn flag or platform probe behavior, or when recording what a test or deployment check actually proved.

## Version anchors

| Component | Anchor at authoring | Relevance |
|---|---|---|
| FastAPI | 0.165.2 (2026-12-05) | App, lifespan, overrides; requires Python 3.11+ |
| Starlette | 1.10.0 | `TestClient`, ASGI transport, lifespan plumbing |
| httpx | Resolve from lockfile | `TestClient` and `AsyncClient` share httpx semantics |
| Uvicorn | 0.56.0 | Worker, proxy and shutdown flags |
| Pydantic | 2.14.4 | Response validation in tests |
| Python | 3.11+ for FastAPI 0.165.2 | Async test plugins and `asyncio.timeout` |

Resolve the project's versions from `pyproject.toml`, `uv.lock` or `requirements.txt`; do not reuse this table as an installed inventory.

## Sources consulted (opened 2026-12-08)

| Source | Relevant content |
|---|---|
| FastAPI, *Testing Dependencies with Overrides* | `app.dependency_overrides` dict keyed by the original callable; applies to sub-dependencies and router-level dependencies; reset by reassigning `{}`. |
| FastAPI, *Async Tests* | `pytest.mark.anyio`; `AsyncClient` with `ASGITransport`; async transport does not trigger lifespan. |
| FastAPI, *Test Client* | `TestClient` signature including `raise_server_exceptions`, `backend`, `follow_redirects`; lifespan helpers. |
| FastAPI, *Server Workers* | `--workers`; parent process plus worker processes; one process per container guidance for orchestrators. |
| FastAPI, *FastAPI in Containers — Docker* | Exec-form `CMD` for signal handling; `--proxy-headers` behind TLS termination; build cache ordering; one process per container. |
| Uvicorn, *Settings* | `--workers`, `--proxy-headers`, `--forwarded-allow-ips`, `--timeout-graceful-shutdown`, `--limit-concurrency`, `--timeout-keep-alive`. |
| Starlette, *Test Client* | httpx-based client behavior. |

## Claims verified at the checked date

- `app.dependency_overrides` is a dict from the original dependency to the replacement, and overriding a dependency also replaces its sub-dependencies.
- The async `ASGITransport` client does not run lifespan events; a lifespan manager is required when startup matters.
- `TestClient` is httpx-based and accepts `raise_server_exceptions` (default `True`).
- Uvicorn provides `--timeout-graceful-shutdown` and `--limit-concurrency`; read defaults from the installed version rather than this file.
- Docker/FastAPI guidance requires exec-form `CMD` so lifespan shutdown runs.
- FastAPI 0.165.2 package metadata requires Python 3.11 or newer.

## Version-sensitive advice

| Advice | Check before use |
|---|---|
| `pytest.mark.anyio` | Confirm the AnyIO pytest plugin is installed and configured |
| `httpx.ASGITransport` | Transport API differs across httpx majors |
| `TestClient` lifespan helpers | Starlette-version specific |
| `--timeout-graceful-shutdown` | Confirm the installed Uvicorn exposes it and its default |
| `--proxy-headers` trust model | Depends on `--forwarded-allow-ips` and the real proxy chain |
| Probe fields | Kubernetes, ECS and other platforms differ |
| `terminationGracePeriodSeconds` | Platform-specific; must exceed server shutdown timeout |

## What does not count as evidence

- A test run on a different Python, Starlette or httpx version.
- A green suite that never entered the client context manager.
- An override that replaced the route or the dependency graph under test.
- A local container run presented as a production deployment.
- A health check against a preview URL presented as production.
- This file or the skill body as proof that a given project behaves a certain way.
- Example commands in this skill: they were not executed against a project.

## Recording a run

```text
Skill: fastapi-testing-deployment
Versions: <fastapi/starlette/httpx/pytest/uvicorn/python>
Test command: <exact command>
Result: <focused/full, pass/fail, duration, worker count>
Isolation: <schema | container | rollback | shared>
Mutation check: <behavior broken, test observed failing>
Deployment artifact: <image digest, command, user>
Health: <liveness/readiness result with timestamp>
Shutdown: <signal, drain time, exit code>
Not verified: <environment, probe, dependency path>
```

Update only with sources actually opened; keep the checked date.
