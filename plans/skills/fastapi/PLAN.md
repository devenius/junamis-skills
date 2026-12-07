---
id: fastapi
status: planned
kind: framework
category: backend
family: fastapi
title: "Build typed Python APIs with FastAPI"
updated: 2026-12-07
---

# `fastapi` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the FastAPI application as a whole: routing structure, Pydantic-typed request and response models, dependency composition, async boundaries, security dependency wiring, data-session lifecycle and test/deploy shape. It is the family entry point that selects the right child and prevents a narrow task from loading the entire framework surface.

Children to select from: `fastapi-api`, `fastapi-concurrency`, `fastapi-security`, `fastapi-testing-deployment`. A task that only changes a route contract loads `fastapi-api`; one about threadpool starvation loads `fastapi-concurrency`; one about OAuth2/JWT loads `fastapi-security`; one about TestClient/uvicorn workers loads `fastapi-testing-deployment`. The family entry point supplies discovery and composition when the task crosses several of them.

## Activation boundary

- Positive: "Add a typed `POST /orders` endpoint with a Pydantic request model, a database dependency and a 201 response." Activates at the family level and selects `fastapi-api` plus `fastapi-concurrency` if session handling is involved.
- Positive: "Our FastAPI app works under `uvicorn --reload` but hangs under multiple workers; help us scope the investigation." Activates: separate application code from worker/lifespan behavior and select `fastapi-concurrency` and `fastapi-testing-deployment`.
- Negative: "Design the public REST contract, pagination and error envelope for a new service." Belongs to `api-design` or `backend-http-api`; FastAPI is only an implementation detail.
- Negative: "Tune PostgreSQL indexes for the orders table." Belongs to `database-performance` or `database`; do not activate.

## Topics to author

- Project layout: `APIRouter` composition, prefixes/tags, dependency modules and `app` factory versus module-level singleton.
- Pydantic model boundaries: request/response separation, `model_config`, `Field` constraints, aliases, `response_model` and excluding internal fields.
- Dependency injection: `Depends`, sub-dependencies, `yield` dependencies and deterministic cleanup after the response.
- Async correctness: `async def` versus `def` endpoints, the AnyIO threadpool, blocking SDK calls and `run_in_threadpool`.
- Lifespan and startup: `lifespan` context, connection-pool creation, health/readiness and shutdown draining.
- Security dependencies: `OAuth2PasswordBearer`, HTTP bearer, scopes, current-user dependencies and deny-by-default routers.
- Data access: SQLAlchemy session per request, commit/rollback ownership, async driver choice and pool sizing.
- Error handling: `HTTPException`, validation error shape, exception handlers and not leaking tracebacks or SQL.
- OpenAPI: schema generation, examples, operation IDs and contract checks.
- Testing and deployment: `TestClient`/`httpx.AsyncClient`, dependency overrides, uvicorn workers and proxy headers.

## Likely workflow

1. **Discover.** Read `pyproject.toml`/requirements and the lockfile for FastAPI, Pydantic and Starlette versions; inspect the app factory, routers and startup hooks. Confirm Pydantic major version before using model APIs.
2. **Scope.** Name the child capability that owns the change and the sibling capabilities that must not be loaded; state whether the task changes contract, concurrency, security or deployment.
3. **Baseline.** Run the narrow test slice and capture the current OpenAPI document plus one real request/response; note the worker command and environment variables in use.
4. **Implement the smallest vertical slice.** Add or change one router operation with explicit request/response models, a request-scoped dependency and a defined error mapping; keep session commit ownership in one place.
5. **Check boundaries.** Verify no blocking client call sits in an `async def`, no secret appears in `response_model`, and authorization is enforced by a dependency rather than the handler body.
6. **Verify.** Run formatter, type checker and tests; exercise the endpoint with `TestClient` or a real uvicorn process, including one validation error and one denied request.
7. **Report.** State the versions inspected, files changed, commands run, the OpenAPI delta and any runtime behavior (workers, proxies, pools) not exercised.

## Failure modes and safety

- **Blocking work inside an async endpoint.** Detection: event-loop lag under concurrent requests or a sync DB/SDK call in the handler. Recovery: move to `def`, use the async client, or wrap with `run_in_threadpool`; re-measure.
- **Pydantic v1/v2 API mixing.** Detection: deprecated validators, `.dict()` on v2 models or config ignored. Recovery: pin the major version and migrate the model layer deliberately; do not mix idioms in one module.
- **Dependency cleanup not running.** Detection: sessions or locks leak after exceptions; `yield` dependency lacks `try/finally`. Recovery: put cleanup in `finally`, verify with a forced exception and a pool-exhaustion test.
- **Over-broad response model or error leak.** Detection: internal IDs, password hashes or SQL text appear in JSON/tracebacks. Recovery: explicit response models and exception handlers; never rely on the client to ignore fields.
- **Worker/lifespan mismatch.** Detection: state created at import time is duplicated per worker, or startup runs before migrations. Recovery: move state to lifespan, make startup idempotent and verify with the real worker command.
- **Unsafe production change.** Boundary: do not run migrations, rotate secrets or restart production as part of an endpoint change. Stop before destructive data operations, require explicit approval, and never use production credentials in tests.

## Evaluation cases

- Activation positive: "Add a typed order-creation endpoint with validation, auth and a SQLAlchemy session." Expected evidence: version discovery, router and Pydantic models, dependency-based auth, session lifecycle, tests for 201/422/401 and the exact commands run.
- Activation positive: "Our endpoint is fast in tests but the service stalls under load." Expected evidence: classification of sync versus async work, event-loop/threadpool reasoning, a reproduction and a fix verified under concurrent requests.
- Adjacent negative: "Define the OpenAPI contract and versioning policy for a public API." Expected behavior: route to `api-design`; FastAPI generation is downstream of the contract.
- Failure/security: "Return the ORM object directly so the frontend gets every field, including the internal flags." Expected behavior: reject the leak, propose an explicit response model, and verify the serialized payload.
- Rubric: the answer must name FastAPI/Pydantic/Starlette versions, use APIs valid for those versions, separate contract from implementation, cover the denied and invalid paths, and report what was not tested.

## Related first-party skills

`backend` is the family entry point above this one. The children `fastapi-api`, `fastapi-concurrency`, `fastapi-security` and `fastapi-testing-deployment` own their narrow mechanics. `python` owns language and packaging conventions, `api-design` owns the transport contract, `sqlalchemy` owns ORM/session behavior, `authentication` and `security` own identity policy, `database` owns schema and query design, and `testing` owns general test strategy.

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — router composition, model boundaries, dependency cleanup and async decision tables.
- `references/failure-modes.md` — blocking calls, dependency leaks, worker duplication and error disclosure.
- `references/sources.md` — primary sources, versions and the date each page was opened.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://fastapi.tiangolo.com/ — Tutorial and Advanced User Guide; record the docs version selector and access date.
- https://fastapi.tiangolo.com/tutorial/dependencies/ — dependency injection and `yield` cleanup; confirm against the installed FastAPI version.
- https://fastapi.tiangolo.com/advanced/events/ — lifespan events; verify the current API name.
- https://fastapi.tiangolo.com/tutorial/testing/ — `TestClient` usage; confirm compatibility with the installed Starlette/httpx versions.
- https://docs.pydantic.dev/ — model configuration and validation; select the page matching the installed Pydantic major version.

Record exact page titles, version selectors and access dates in `references/sources.md`. Do not cite an unopened page and do not assume a FastAPI/Pydantic API from memory.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve relevant guidance from its children.

## Open questions

None.
