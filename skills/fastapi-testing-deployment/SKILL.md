---
name: fastapi-testing-deployment
description: "Test and deploy FastAPI applications: TestClient and httpx.AsyncClient, dependency overrides, lifespan in tests, ASGI server and worker process models, container images, health and readiness, and graceful shutdown. Use when tests cannot see real behavior, overrides leak between tests, or a container exits before in-flight work drains. Does not own auth policy, route contracts or deployment execution."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: fastapi
  category: backend
  kind: capability
---

# FastAPI testing and deployment

Two questions decide most FastAPI test and deployment failures: does the test exercise the same application lifecycle that production runs, and does the process that serves traffic get a chance to finish before it is killed? This skill builds a test harness that runs the real app through lifespan and overrides only true boundaries, then selects a process and container model whose startup, health and shutdown behavior can be verified.

## Purpose and activation

Activate when the task is to:

- add or repair FastAPI tests for routes, dependencies, lifespan, errors or async database work;
- choose between `TestClient` and `httpx.AsyncClient` with `ASGITransport`, and make lifespan run under test;
- replace an external provider or database in tests with `app.dependency_overrides`, without leaking overrides;
- decide how many Uvicorn processes to run and whether they belong in one container or one per replica;
- build a container image and command that forwards signals and triggers lifespan shutdown;
- separate liveness from readiness and make startup failures visible;
- verify graceful shutdown, in-flight drain and background-task behavior across a restart;
- review an existing deployment for a shell-form `CMD`, missing proxy headers or an unbounded shutdown.

Outcome: a test harness that matches production composition, deployment commands with a stated process model, health checks that mean something, and restart evidence. The user runs the test suite, builds images and deploys.

## When not to use

- Overall test strategy, the pyramid or coverage policy is the question: use `testing`.
- Pure unit-test mechanics or test-double design: use `testing-unit`.
- Browser journeys: use `testing-end-to-end`; load and capacity: use `testing-load` or `backend-performance`.
- Route design, Pydantic models, status codes or OpenAPI: use `fastapi-api`.
- Authentication and authorization policy: use `fastapi-security`; this skill proves the resulting deny cases.
- Async/threadpool, pools, timeouts or cancellation are the defect: use `fastapi-concurrency`.
- The user wants the deployment executed, promoted or rolled back: use `devops-deployment` or `reliability-rollback`; this skill prepares and reviews.
- CI pipeline authoring: use `devops-ci-cd`.
- Schema migrations: use `database-migrations`; the deployment must state schema compatibility.
- Tests would target production or a shared staging database: stop; isolation is a prerequisite.

## Project discovery

Record before writing tests or changing deployment:

| Area | Evidence to collect |
|---|---|
| Versions | FastAPI, Starlette, Pydantic, httpx, pytest and Uvicorn resolved from the lockfile. FastAPI 0.165.2 requires Python 3.11+; `TestClient` is httpx-based. |
| App construction | Module-level `app` or a factory; where lifespan is defined; what startup acquires. |
| Test harness | Runner and plugins, sync versus async tests, fixtures, database isolation, existing `dependency_overrides` use and cleanup. |
| Boundaries | External providers, auth introspection, storage, queues and clocks that tests must replace or sandbox. |
| Server command | `fastapi run`, `uvicorn`, Gunicorn or a platform command; `--workers`, host, port, proxy headers and timeouts. |
| Process model | Replicas, CPU limits, one process or many per container, who owns the listening port. |
| Container | Base image, user, `CMD` form, healthcheck, signal handling, termination grace period, init process. |
| Health | Liveness and readiness paths, what each checks, status codes, latency budget and startup probe. |
| Shutdown | Signal path, in-flight drain, lifespan cleanup, background work, forced-kill deadline. |
| Acceptance | The exact test command, container command, health checks and restart scenario that define done. |

Read-only discovery commands (do not run the suite on the user's behalf):

```bash
python -V
python -c "import fastapi, starlette, httpx, uvicorn; print(fastapi.__version__, starlette.__version__, httpx.__version__, uvicorn.__version__)"
rg -n "TestClient|AsyncClient|dependency_overrides|lifespan|on_event" tests/ app/
rg -n "CMD|ENTRYPOINT|HEALTHCHECK|USER" Dockerfile* 2>/dev/null
```

## Workflow

1. **Map risks to test layers.** List the changed routes with happy, denied and failure paths. Use unit tests for pure policy, `TestClient`/httpx for route and dependency behavior, and a real or containerized dependency when SQL, transactions or serialization are the risk.
2. **Build the app the way production does.** Prefer an app factory with explicit settings. Tests must construct the same router graph, middleware and lifespan that production runs.
3. **Choose the client.** Use `TestClient` for synchronous tests and its context-manager form when lifespan must run. Use `httpx.AsyncClient` with `ASGITransport` for async tests, adding an explicit lifespan manager because the async transport does not trigger lifespan events.
4. **Override only real boundaries.** Replace provider clients, auth introspection and clocks. Keep the route, validation, dependency graph and serialization real. Scope overrides with a fixture and always restore `app.dependency_overrides = {}`.
5. **Isolate state.** One database schema or container per worker, unique data per test, explicit tenant and ownership, and no order dependence. Transaction rollback only works when the code does not commit on its own connection.
6. **Prove the test can fail.** Break the behavior once, observe the intended test fail, restore it. A green test against broken code proves nothing.
7. **Select the process model.** Use one Uvicorn process per container when the orchestrator replicates; use `--workers` only when one host or Compose must supply the parallelism. State the connection budget per worker.
8. **Make startup and health honest.** Readiness checks dependencies; liveness checks the process. A startup failure must fail readiness rather than serve partial traffic.
9. **Design shutdown.** Exec-form `CMD`, signal forwarding, a bounded graceful-shutdown timeout, lifespan cleanup, and a platform grace period longer than the server timeout. Define what happens to in-flight requests and background work.
10. **Verify with a restart.** Send a request, terminate the process or container, and assert the request completes or fails within the deadline, clients close and the exit code is defined.

### Client and override matrix

| Need | Use | Watch out for |
|---|---|---|
| Sync test, full route | `TestClient(app)` | Use `with TestClient(app) as client` to run lifespan |
| Sync test, websockets | `TestClient` websocket helpers | Same lifespan rule |
| Async test, async DB | `AsyncClient(transport=ASGITransport(app=app))` | Does not run lifespan; add a lifespan manager |
| Replace provider | `app.dependency_overrides[original] = fake` | Override is keyed by the original callable and also replaces sub-dependencies |
| Per-test override | Fixture with `yield` and reset | Leaks across tests if not reset |
| Real server behavior | A `uvicorn` subprocess on an ephemeral port | Slower; reserve for middleware, socket and signal checks |

### Deployment model selection

| Situation | Default | Trade-off |
|---|---|---|
| Kubernetes or Nomad replicas | One Uvicorn process per container | Simplest memory model; replication handled by the platform |
| Single host with Compose | `--workers N` in one container | One process manager; must size pools per worker |
| Serverless or managed runtime | Follow the platform contract | Lifespan and shutdown semantics may differ; verify |
| CPU-heavy endpoints | More processes or a separate worker | More DB connections; measure before scaling |

## Correctness, security, performance and operations

**Correctness.** Tests must assert status, response shape, persisted state and emitted messages. Overrides replace the resolved dependency everywhere it is used, including decorators and `include_router`; that is convenient but can hide the real dependency graph. Reset overrides in a fixture even when a test fails. Run the suite in randomized order and at the CI worker count.

**Security.** Never point tests at production, shared staging or real customer data. Use ephemeral identities and synthetic records; do not commit provider keys or production URLs. Container images should run as non-root, use a pinned base image and exclude build secrets from layers. Do not disable authentication to make a test pass.

**Performance.** Keep unit tests fast and reserve containers and subprocesses for integration risk. Reuse a container per suite where isolation allows. Build images with dependency layers before application code so the cache works. Do not turn a correctness suite into a load test; a test that asserts latency needs a stated environment and sample size.

**Operations.** Name the environment and artifact in every deployment claim. Pin the server command and worker count in the image, not in an operator's shell history. Expose build identity where the runtime can read it. Set CPU and memory requests from measured usage. Record the graceful-shutdown timeout, the platform grace period and the exit code. Log startup, readiness transitions, signal receipt and drain completion.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Lifespan not run in tests | Startup-created client is missing; tests pass but production fails | Use the `TestClient` context manager or an explicit lifespan manager |
| Override leakage | A later test sees the fake provider or a missing real dependency | Fixture-scoped overrides with unconditional reset |
| Mock hides the risk | Test passes while the real provider rejects the payload | Add a contract or sandbox test at the real boundary |
| Shared test database | Passes alone, fails together or in parallel | Schema or container per worker; unique data; remove order dependence |
| `AsyncClient` without lifespan | Async DB engine is never created or disposed | Add a lifespan manager and assert startup/cleanup |
| Shell-form `CMD` | Container ignores SIGTERM; shutdown takes the full grace period then kills | Exec form; verify signal forwarding |
| Multiple workers in one container under an orchestrator | Duplicate process management, multiplied pools, unclear shutdown | One process per container unless there is a stated reason |
| Readiness equals liveness | Traffic routed to a pod whose database is unavailable | Readiness checks dependencies; liveness checks the process only |
| Shutdown too short | In-flight requests fail during rollout | Raise the server timeout and platform grace period; verify with a restart test |
| Background work assumed durable | Notifications vanish on deploy | Move to a queue or document the loss |
| Migration incompatible with old code | Rollback fails after schema change | Expand/contract; state old-version compatibility |
| Unverified deployment claim | "Healthy" without artifact identity or a check | Mark unverified; do not claim a run that did not happen |

When blocked, state which test, image build, environment or signal path could not be exercised and what access would unblock it.

## Verification and completion criteria

The user runs the commands; record their output rather than asserting success.

- Focused test for each changed file, then the full suite, then type check and lint.
- Integration run with the real or containerized dependency, including migrations.
- Repetition: new tests several times, randomized order where supported, at the CI worker count.
- Mutation check: one deliberate break observed to fail the intended test.
- Container check: build the image, run it as a non-root user, confirm the command is exec form and the app answers on the expected port.
- Restart check: send an in-flight request, send `SIGTERM`, assert drain or a bounded failure, lifespan cleanup, closed clients and the defined exit code.
- Health check: readiness fails when a dependency is unavailable and recovers when it returns; liveness does not flap on dependency latency.

Complete when:

- the test application is composed like production, including lifespan and middleware;
- overrides are limited to true boundaries and reset deterministically;
- state, clock, IDs and database are isolated and deterministic;
- one denied path and one fault path are covered where the risk exists;
- the process model, worker count, pool budget and shutdown deadline are stated;
- health and readiness have different, documented semantics;
- every unrun check and unverified environment is listed explicitly.

## Related first-party skills

Load only what the task needs.

- `fastapi` — family entry point and application structure.
- `fastapi-api` — route contracts and response models the tests assert.
- `fastapi-concurrency` — blocking calls, pools, timeouts and cancellation.
- `fastapi-security` — auth dependencies whose deny paths are tested.
- `backend`, `backend-testing` — test-layer selection, isolation and fault injection.
- `testing`, `testing-integration` — runner-agnostic strategy and integration technique.
- `pytest` (planned) — runner mechanics; record the gap if unavailable.
- `database`, `database-migrations`, `database-transactions` — test data, schema isolation and migration safety.
- `devops-deployment` — rollout verification, canary and rollback readiness; this skill does not deploy.
- `devops-ci-cd`, `devops-environments` — pipeline and environment parity.
- `docker`, `kubernetes` — image, probe and termination semantics.
- `observability` — startup, readiness and shutdown signals.
- `security-secrets` — secret injection and image hygiene.
- `reliability-rollback`, `reliability-incident-response` — rollback and incident execution.
- `python` (planned) — packaging and environment semantics; record the gap if unavailable.

## External recommendations

None. The `fastapi` family records no external recommendation for this skill; nothing is required, bundled or assumed. Use the official FastAPI, Starlette, httpx, pytest and Uvicorn documentation for the installed versions, plus the platform's container and probe documentation. Any framework-specific testing guide is conditional; the isolation, lifecycle and evidence rules here remain authoritative.

## Sources

- FastAPI 0.165.2, *Testing Dependencies with Overrides* (`app.dependency_overrides`, reset, sub-dependency replacement; accessed 2026-12-08): https://fastapi.tiangolo.com/advanced/testing-dependencies/
- FastAPI 0.165.2, *Async Tests* (`pytest.mark.anyio`, `ASGITransport`, lifespan not triggered by AsyncClient; accessed 2026-12-08): https://fastapi.tiangolo.com/advanced/async-tests/
- FastAPI 0.165.2, *Test Client* (`TestClient` signature and lifespan helpers; accessed 2026-12-08): https://fastapi.tiangolo.com/reference/testclient/
- FastAPI 0.165.2, *Server Workers — Uvicorn with Workers* (`--workers`, one process per container recommendation; accessed 2026-12-08): https://fastapi.tiangolo.com/deployment/server-workers/
- FastAPI 0.165.2, *FastAPI in Containers — Docker* (exec-form `CMD`, proxy headers, replication and memory; accessed 2026-12-08): https://fastapi.tiangolo.com/deployment/docker/
- Uvicorn settings documentation (current at access; verify the installed 0.56.0) (`--workers`, `--proxy-headers`, `--timeout-graceful-shutdown`, `--limit-concurrency`; accessed 2026-12-08): https://github.com/encode/uvicorn/blob/master/docs/settings.md
- Starlette 1.10.0, *Test Client* (httpx-based client behavior; accessed 2026-12-08): https://starlette.dev/testclient/
- Python 3.11+ documentation, *asyncio* (event loop and task cancellation; accessed 2026-12-08): https://docs.python.org/3/library/asyncio.html

Version-dependent note: `TestClient` options, httpx transport APIs, Uvicorn flags and container platform probe semantics change. Confirm the installed versions and the deployed platform before relying on a specific default.

## Reference map

| File | Load when |
|---|---|
| [Test harness](references/test-harness.md) | Designing TestClient/httpx tests, lifespan under test, override scope, isolation and fault cases. |
| [Process and containers](references/process-and-containers.md) | Choosing workers, building the image, defining health/readiness and verifying graceful shutdown. |
| [Sources and version notes](references/sources.md) | Checking a version-gated client or server API, or recording what a run proved. |
