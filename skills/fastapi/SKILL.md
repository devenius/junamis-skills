---
name: fastapi
description: "Use for broad or mixed FastAPI work: discovering the installed FastAPI, Pydantic, Starlette, AnyIO, Uvicorn and Python versions; structuring an app factory, routers and settings; placing Pydantic request and response boundaries; wiring dependencies and lifespan resources; producing a trustworthy OpenAPI document; and selecting among the four FastAPI capabilities. Entry point to the FastAPI family; it does not replace API contract design, concurrency tuning, security review or deployment skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: fastapi
  category: backend
  kind: framework
---

# FastAPI

## Purpose and activation

FastAPI is two libraries behind one interface: Starlette supplies the ASGI application, routing, middleware and request/response cycle; Pydantic supplies typed validation and serialization. Most production defects live on that seam — a synchronous SDK call inside `async def`, a request model that silently accepts unknown fields, a `yield` dependency whose cleanup never runs, or state created at import time and duplicated by every worker.

The outcome is a scoped FastAPI change with recorded versions, an explicit app composition and request path, one owning capability, and evidence from the paths that usually break: invalid input, denied access, dependency cleanup and multi-worker startup.

Activate when:

- the request names FastAPI but the concern is not yet clear ("our API is slow", "make this production-ready");
- app structure, routing, dependency wiring, Pydantic models, OpenAPI and settings interact;
- a change may cross the contract, concurrency, security or deployment boundary and must be routed;
- an upgrade changes Python, Pydantic, Starlette or Uvicorn assumptions;
- the same symptom could belong to application code, dependency lifetime, worker model or proxy configuration.

Deactivate once the task resolves to one capability; load that child directly. Do not carry the family for a single route contract change.

Version anchor, verified on 2026-12-08: FastAPI 0.165.2 was released 2026-12-05. Its package metadata requires Python `>=3.11`, Pydantic `>=2.9.0` and Starlette `>=1.6.0`. Python 3.10 support was dropped in FastAPI 0.162.6, and the latest Pydantic 2.x release on PyPI at that date was 2.14.4. These are orientation points, not the project's versions; always discover the installed set.

## When not to use

- **Public contract or style design** (resources, statuses, error envelope, versioning policy): use `api-design`, `api-design-rest` or `api-design-versioning`; FastAPI serializes a contract it does not define.
- **Async versus sync, threadpool saturation, streaming, background tasks or pool lifetime only**: use `fastapi-concurrency`.
- **Authentication, authorization, CORS, CSRF, trusted hosts or security headers only**: use `fastapi-security`.
- **Test harnessing, dependency overrides, ASGI server topology, containers or graceful shutdown only**: use `fastapi-testing-deployment`.
- **Python language, packaging, type-checker or virtual-environment mechanics**: use `python` (planned); apply this skill's method and record the gap.
- **ORM query shape, migrations or transaction design**: use `database`, `database-transactions` or `sqlalchemy` (planned); this family owns the session boundary, not the SQL.
- **A mixed-stack architecture review** where FastAPI is one component: use `backend` or `software-architecture`.
- **A live incident**: stabilize and roll back with `reliability-incident-response` first; resume design after recovery.

## Project discovery

Record evidence; a tutorial-shaped memory of "a typical FastAPI app" is not evidence. Every later recommendation inherits these facts.

| Area | Evidence to collect |
|---|---|
| Interpreter and packages | `python -V`; installed FastAPI, Pydantic, pydantic-settings, Starlette, AnyIO, Uvicorn and test-client versions from the environment or lockfile |
| Application object | `app = FastAPI()` at import time or a `create_app()` factory; module path used by the server; whether `--factory` or an entrypoint is configured |
| Routing | `APIRouter` modules, prefixes, tags, router-level dependencies, include order, mounts and WebSocket routes |
| Models | Pydantic major version; request versus response models; `model_config`; `response_model`; aliases; ORM serialization |
| Dependencies | `Depends` and `Security` graph, `yield` dependencies, `scope=`, caching, global and router-level dependencies |
| Lifecycle | `lifespan` context manager, deprecated `on_event` handlers, `app.state` keys, what is acquired and released per worker |
| Settings | Environment source, `BaseSettings` model, prefixes, defaults, secret injection and fail-fast behavior |
| OpenAPI | `/openapi.json`, docs URLs, OpenAPI version, tags, examples, security schemes, whether docs are exposed |
| Process and edge | Uvicorn workers, reload mode, reverse proxy, `root_path`, forwarded headers, TLS termination and timeouts |
| Quality gates | The exact formatter, type-check, test and smoke commands CI runs, and whether they use the real app object |
| Acceptance | One observable check per change: a failing test, a request/response pair, an OpenAPI diff or a startup/shutdown observation |

Read-only discovery commands (run in the project environment; if no interpreter is available, report "not run"):

```bash
python -V
python - <<'PY'
from importlib.metadata import version
for name in ("fastapi", "pydantic", "pydantic-settings", "starlette", "anyio", "uvicorn", "httpx"):
    try:
        print(name, version(name))
    except Exception:
        print(name, "not installed")
PY
rg -n "FastAPI\(|APIRouter\(|lifespan|on_event|Depends\(|Security\(|BaseModel|BaseSettings|response_model" app/
```

If the interpreter, the app entrypoint or the deployment shape cannot be established where the advice depends on it, stop and report the missing evidence.

## Workflow

1. **State the outcome.** One or two sentences: which caller must complete which task, and how success is observed.
2. **Inventory the runtime.** Complete the discovery table and record versions. Confirm Pydantic major and Python version before using any model or typing idiom.
3. **Trace one request.** Follow a representative write from router through dependencies, validation, authorization, persistence and response serialization. Mark every blocking call and every `yield` cleanup.
4. **Classify the change.** Decide whether it is contract (`fastapi-api`), execution (`fastapi-concurrency`), trust (`fastapi-security`) or verification/topology (`fastapi-testing-deployment`). Name the siblings deliberately not loaded.
5. **Choose the composition.** Use the tables below for factory versus singleton, router placement and dependency level. Prefer the smallest change that preserves the existing entrypoint.
6. **Implement one vertical slice.** One route or one dependency graph, explicit request and response models, one error mapping, and cleanup owned in `finally`.
7. **Check the boundaries.** No blocking I/O on an `async` path; no secret or internal field in a response model; authorization enforced by a dependency; lifespan state per worker, not per import.
8. **Verify and report.** Run the project's formatter, type checker and narrow tests; exercise success, validation failure, denial and shutdown. Report the OpenAPI delta and anything not exercised.

### Child selection

All four children are ready and independently selectable. Never require all of them.

| Child | Load when | Do not load when | Use instead |
|---|---|---|---|
| `fastapi-api` | Routers, versioning, request/response models, status and error contracts, pagination or OpenAPI quality dominate | The defect is execution, trust or deployment | `fastapi-concurrency`, `fastapi-security` |
| `fastapi-concurrency` | Async versus sync, threadpool, blocking I/O, lifespan resource lifetime, background tasks, streaming, timeouts or cancellation dominate | The task is only a model or status-code change | `fastapi-api` |
| `fastapi-security` | OAuth/OIDC, token verification, scopes, object authorization, CORS/CSRF, trusted hosts, rate limits, headers or secret loading dominate | The task is contract metadata about a security scheme | `fastapi-api`, `authentication-*` |
| `fastapi-testing-deployment` | TestClient/httpx harness, dependency overrides, Uvicorn workers, containers, health checks or graceful shutdown dominate | A single unit test or a contract change is the whole task | `testing`, `fastapi-api` |

### Application composition

| Choice | Use when | Costs and constraints |
|---|---|---|
| Module-level `app = FastAPI(...)` | One deployment shape, simple imports, tests import the same object | Import-time side effects run in every worker and in the test process |
| `create_app(settings) -> FastAPI` factory | Tests need different settings, multiple deployments share code, or startup must validate configuration | The server must be told to call the factory; entrypoint and docs must match |
| Single `main.py` | Prototype or genuinely small service | Becomes a merge conflict and a circular-import source as routes grow |
| Routers per domain, included in `main.py` | More than one bounded area or team | Prefix, tag and dependency placement must be explicit to avoid drift |
| Mounted sub-application | Independent OpenAPI, static files or a legacy WSGI/ASGI app | The mounted app's lifespan does not run; confirm state ownership |

### Model boundary rules

- Separate input from output models whenever a field is server-owned, secret, internal or computed. A shared model leaks by default.
- Set `extra="forbid"` on security-sensitive input models; Pydantic's default is to ignore unknown fields, which hides typos and enables mass-assignment attempts.
- Use `response_model` or a return annotation so FastAPI filters output to declared fields. Returning an ORM object without an explicit output model is a disclosure defect; constraints belong in `Field`, `Query`, `Path`, `Header` and `Body` metadata, not in hand-written checks after parsing.

### Dependency placement

| Level | Use for | Watch |
|---|---|---|
| App: `FastAPI(dependencies=[...])` | Cross-cutting request policy such as correlation ID or a global auth gate | Applies to every route, including ones added later; test the public paths intentionally |
| Router: `APIRouter(dependencies=[...])` | A whole protected area, tenant guard or feature gate | Router dependencies run before decorator and parameter dependencies |
| Decorator: `@router.get(..., dependencies=[...])` | Policy for one operation without a parameter value | Easy to forget on a sibling route; matrix-test the router |
| Parameter: `Annotated[T, Depends(fn)]` | A value the handler needs | Default caching means one instance per request; use `use_cache=False` only deliberately |
| `Security(fn, scopes=[...])` | Authentication plus declared OAuth scopes | Scopes are documented; enforcement still lives in the dependency |

## Correctness, security, performance and operations

**Correctness.** Route order is significant: declare `/users/me` before `/users/{user_id}` or the literal path is captured as an ID. `redirect_slashes` defaults to `True`, so a missing trailing slash becomes a 307 rather than a 404; decide the canonical form and test it. `response_model` both validates and filters output. A `yield` dependency must put cleanup in `finally`; `Depends(..., scope="function")` closes it before the response is sent, while the default `"request"` scope closes after the response. Lifespan runs once per worker, and a mounted sub-application's lifespan does not run.

**Security.** Authorization belongs in dependencies, not in handler bodies or hidden UI. Never place secrets, password hashes, internal IDs or cost fields in a response model. FastAPI 0.132.0 added `strict_content_type` (default `True`), which rejects JSON bodies without a valid JSON `Content-Type`; 0.164.0 added `max_body_size`; 0.165.0 added form limits. These reduce specific abuse paths but do not replace authentication, authorization, CSRF protection or a gateway limit. Docs exposure (`/docs`, `/openapi.json`) is an information-disclosure decision; disabling it is not an access control.

**Performance.** `async def` runs on the event loop; plain `def` runs in the bounded AnyIO threadpool. One blocking call in an `async` handler stalls every request on that worker. Create HTTP clients, database engines and caches once in `lifespan`, inject them, and close them after the yield; per-request construction is the usual leak. OpenAPI generation is cached by FastAPI after first access, but a custom schema build can still be expensive at startup.

**Operations.** Each Uvicorn worker imports the app and runs its own lifespan, so module-level state and connection pools multiply by worker count; size them against the dependency's limit. Behind a proxy, set `root_path` only for a real path prefix and trust forwarded headers only from known proxy addresses. Keep liveness and readiness separate: a non-critical dependency in liveness turns an outage into a restart loop. `fastapi dev` sets `FASTAPI_ENV=development` and enables reload; confirm the production command rather than assuming it.

**Version-dependent advice.** Pydantic 2 uses `model_config = ConfigDict(...)`, `model_dump()`, `field_validator` and `model_validator`; Pydantic 1 idioms such as `class Config`, `.dict()` and `validator` are not interchangeable. FastAPI 0.165.2 requires Pydantic 2.9 or newer, so a Pydantic 1 codebase must migrate to native Pydantic 2 models; the `pydantic.v1` compatibility namespace is not a supported escape hatch on this FastAPI release. OpenAPI output defaults to 3.1.0 and `separate_input_output_schemas` defaults to `True`; both change the generated document. Confirm each behavior against the installed versions before quoting it.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Blocking call in `async def` | Latency spikes under concurrency while CPU is idle; a synchronous SDK or `requests` call is on the path | Move to plain `def`, use an async client, or offload with `run_in_threadpool`; re-measure |
| Pydantic 1/2 idiom mixing | `.dict()` on a v2 model, `class Config` ignored, validators not firing, duplicated schemas | Pin the major, migrate models in one layer at a time, and run model-level tests before route tests |
| Dependency cleanup skipped | Sessions, locks or clients leak after exceptions; pool exhaustion over time | Put cleanup in `finally`; force an exception in a test and assert the resource is released |
| Over-broad response | Internal flags, hashes or another tenant's fields appear in JSON | Add an explicit output model, set `response_model`, and assert the serialized payload per role |
| Worker duplication | In-memory cache, scheduler or counter behaves per process; state resets on deploy; tests need infrastructure after an import | Move shared state to a backing service and creation into `lifespan`; keep per-worker pools bounded and document the multiplication |
| Route shadowing or slash drift | `/users/me` returns 422 as an ID; clients see 307s | Reorder literal routes before parameterized ones; fix the canonical slash and test both |
| OpenAPI fiction | `/docs` shows fields or statuses the service never returns | Generate from the app, snapshot it in CI, and review the diff with the contract change |
| Secret default in settings | A fallback signing key or password exists in code | Remove the default, require the value at startup, rotate anything already shipped, and load from a secret store |

The diagnostic catalogue with detection commands and recovery evidence is in [failure modes](references/failure-modes.md).

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
ruff check .
ruff format --check .
mypy app          # or the project's type checker
pytest -q tests/test_<area>.py
python -c "from app.main import app; import json; print(json.dumps(app.openapi())[:200])"
```

Add task-specific evidence, adjusted to the project:

- a `TestClient` or httpx request for success, validation failure and denied access;
- a lifespan test using `with TestClient(app)` so startup and shutdown actually run;
- a forced dependency exception proving cleanup still executes;
- an OpenAPI snapshot or diff showing the intended contract change and nothing else;
- a startup/shutdown observation under the real worker command, including proxy and `root_path` behavior.

Complete when:

- interpreter, FastAPI, Pydantic, Starlette, AnyIO and Uvicorn versions are recorded with evidence;
- the app object, router composition, dependency graph and lifespan resources are mapped;
- one request path was traced end to end, including failure and denial;
- the owning child and deliberately unloaded siblings are named;
- request and response models, error mapping and cleanup ownership are explicit;
- checks that ran are reported with their result, and unrun checks are labeled;
- multi-worker, proxy and production-command behavior that was not exercised is listed as residual risk.

## Related first-party skills

Load only what the task needs; family and parent links are advisory, not transitive dependencies.

- Children, all ready: `fastapi-api`, `fastapi-concurrency`, `fastapi-security`, `fastapi-testing-deployment` — select with the table above.
- `backend`, `backend-architecture`, `backend-http-api`, `backend-validation`, `backend-data-access`, `backend-configuration`, `backend-resilience` — server-side context FastAPI implements.
- `api-design`, `api-design-rest`, `api-design-versioning` — resource model, status/error contract, compatibility; this family implements the chosen contract.
- `authentication`, `authentication-oauth-oidc`, `authentication-credentials`, `authentication-sessions`, `authentication-authorization` — identity, token and policy design consumed by `fastapi-security`.
- `security`, `security-secrets`, `security-auditing`, `security-secure-design` — threat model, secret lifecycle, review and abuse cases.
- `database`, `database-transactions`, `database-migrations` — schema, transactions and migration mechanics; `sqlalchemy` is planned, so record the gap rather than inventing ORM guidance.
- `testing`, `testing-integration`, `backend-testing` — test strategy and harness design; `fastapi-testing-deployment` owns the FastAPI specifics.
- `observability`, `observability-logging`, `observability-metrics` — correlation IDs, logs and RED metrics around the request path.
- `python` (planned), `python-language` (planned), `python-packaging` (planned) — language and packaging conventions; `reliability-incident-response` and `reliability-rollback` own live failure and rollback.

## External recommendations

None. This skill relies on official FastAPI, Pydantic, Starlette, Uvicorn and ASGI documentation plus the first-party skills above; no external skill is installed, bundled, required or implied. First-party fallback: this family, its references and the selected child.

## Sources

- FastAPI, *Release Notes*, 0.165.2 (2026-12-05) and 0.162.6 (2026-11-13, Python 3.10 support dropped). https://fastapi.tiangolo.com/release-notes/ — accessed 2026-12-08.
- FastAPI 0.165.2, `pyproject.toml` (requires Python `>=3.11`, Pydantic `>=2.9.0`, Starlette `>=1.6.0`). https://github.com/fastapi/fastapi/blob/0.165.2/pyproject.toml — accessed 2026-12-08.
- FastAPI, *Lifespan Events* (lifespan recommended, startup/shutdown deprecated, sub-app behavior). https://fastapi.tiangolo.com/advanced/events/ — accessed 2026-12-08.
- FastAPI, *Dependencies with yield* (cleanup order, `scope="function"` versus `"request"`). https://fastapi.tiangolo.com/tutorial/dependencies/dependencies-with-yield/ — accessed 2026-12-08.
- FastAPI, *Bigger Applications* (`APIRouter` prefix, tags, dependencies, include order). https://fastapi.tiangolo.com/tutorial/bigger-applications/ — accessed 2026-12-08.
- FastAPI, *Response Model* (`response_model` validation and output filtering). https://fastapi.tiangolo.com/tutorial/response-model/ — accessed 2026-12-08.
- FastAPI, *Settings and Environment Variables* (`pydantic-settings`, `@lru_cache`). https://fastapi.tiangolo.com/advanced/settings/ — accessed 2026-12-08.
- FastAPI, *Concurrency and async / await* (`async def` versus threadpool for plain `def`). https://fastapi.tiangolo.com/async/ — accessed 2026-12-08.
- FastAPI, *FastAPI CLI* (`fastapi dev`/`run`, `FASTAPI_ENV`, entrypoints). https://fastapi.tiangolo.com/fastapi-cli/ — accessed 2026-12-08.
- FastAPI, *Strict Content-Type Checking* and *Request Body Limits* (`strict_content_type`, `max_body_size`, `form_limits`). https://fastapi.tiangolo.com/advanced/strict-content-type/ and https://fastapi.tiangolo.com/advanced/request-body-limits/ — accessed 2026-12-08.
- Pydantic, *Models* (2.x `model_config`, `ConfigDict`, extra handling, `from_attributes`). https://docs.pydantic.dev/latest/concepts/models/ — accessed 2026-12-08.
- Starlette, *Middleware* (`TrustedHostMiddleware`, middleware order, request body limits). https://starlette.dev/middleware/ — accessed 2026-12-08.
- Uvicorn, *Settings* (proxy headers, `forwarded-allow-ips`, graceful shutdown). https://raw.githubusercontent.com/encode/uvicorn/master/docs/settings.md — accessed 2026-12-08.
- ASGI, *Lifespan Protocol*. https://asgi.readthedocs.io/en/latest/specs/lifespan.html — accessed 2026-12-08.
- PyPI JSON API, versions checked 2026-12-08: pydantic 2.14.4, starlette 1.10.0, uvicorn 0.56.0.

The dated register with per-claim anchors is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Application model](references/application-model.md) | Choosing factory versus singleton, laying out routers, placing settings and deciding which child owns a change |
| [Dependency injection](references/dependency-injection.md) | Designing the `Depends`/`Security` graph, `yield` cleanup, scopes, overrides or auth-guard placement |
| [Async and lifecycle](references/async-and-lifecycle.md) | Mapping ASGI lifespan, per-worker state, async versus sync execution, blocking calls and shutdown |
| [Failure modes](references/failure-modes.md) | A FastAPI symptom needs a cause, a detection command and a safe recovery path |
| [Sources](references/sources.md) | Confirming the exact version, page or date behind a claim, or recording review evidence |
