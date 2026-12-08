# Application model

## When to load this reference

Load when deciding how a FastAPI service is assembled: module-level app versus factory, router layout, where settings and shared resources live, how the OpenAPI surface is produced, or which child capability owns a change. Do not load it for a single model field or one status code; use `fastapi-api` for that.

## Layers

| Layer | Owns | Typical mistakes |
|---|---|---|
| Process | Interpreter, package set, worker count, environment | Treating one worker's memory as global |
| Application | `FastAPI(...)` instance, lifespan, middleware, routers, settings | Import-time I/O and mutable module state |
| Router | Prefix, tags, shared responses, area-level dependencies | Prefix ending in `/`; auth applied to only some routes |
| Operation | Method, path, status, request/response models, operation ID | Business logic in the handler; unstable IDs |
| Dependency | Authentication, session, tenant, shared client | Cleanup missing; over-broad scope |
| Model | Validation, serialization, aliases, examples | Input and output sharing one model |
| Settings | Environment schema, prefixes, secret source | Defaults for secrets; no startup validation |

## Factory versus singleton

| Choice | Prefer when | Consequences |
|---|---|---|
| `app = FastAPI(...)` at module import | One deployment shape; tests import the same object; small service | Every worker and every test process runs import-time code; changing settings per test needs overrides |
| `def create_app(settings) -> FastAPI` | Tests need isolated settings; several deployments share code; startup must validate configuration | The server must be pointed at the factory; docs, entrypoint and CLI must agree |
| App factory plus module-level `app = create_app()` | Framework tooling expects `module:app`, but tests need a factory | The module-level instance still runs at import; keep it side-effect free |

If a factory is used, confirm how the installed server invokes it (Uvicorn `--factory`, FastAPI CLI entrypoint or a wrapper). Do not assume `module:app` calls a factory automatically.

## A default layout

```text
app/
  main.py            # app factory or module-level app; router includes; lifespan
  core/
    settings.py      # BaseSettings model and cached accessor
    security.py      # verifier and guard dependencies
  api/
    deps.py          # shared dependencies (session, principal, tenant)
    routers/
      orders.py      # APIRouter(prefix="/orders", tags=["orders"])
      users.py
  models/            # request/response Pydantic models by domain
  services/          # business logic; no FastAPI imports where practical
  db/                # engine/session ownership
```

This is a default, not a rule. The test is dependency direction: routers depend on services and dependencies; services do not import routers; models do not import the app.

## Router composition

- Give each router one prefix and one tag set. Tags group operations in OpenAPI; prefixes must not end with `/`.
- Put area-wide policy (authentication, tenant resolution, feature gate) in `APIRouter(dependencies=[...])`. Router dependencies run before decorator and parameter dependencies.
- Declare literal paths before parameterized siblings (`/users/me` before `/users/{user_id}`).
- Include each router once, with the final prefix visible in one place. The effective path is the include prefix plus the router prefix.
- Use `include_in_schema=False` only for genuinely internal routes; it hides documentation, not access.
- Mounted sub-applications do not run their lifespan; initialize shared state in the parent or make the sub-app self-contained.

## Settings

Use `pydantic-settings` (`BaseSettings`) validated at startup:

```python
from functools import lru_cache
from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_prefix="APP_", extra="ignore")
    database_url: str
    jwt_signing_key: SecretStr
    allowed_hosts: list[str] = ["localhost"]

@lru_cache
def get_settings() -> Settings:
    return Settings()
```

Rules:

- No defaults for passwords, signing keys or client secrets. A missing required value must stop startup.
- `SecretStr` redacts representation; it does not encrypt the value or remove it from the environment.
- `.env` is a local convenience, never the production source. Production injects from a secret store.
- Cache the settings object and override `get_settings` in tests rather than mutating global state.
- Validate cross-field constraints with a model validator; fail with a message that names the missing key, not its value.

## OpenAPI surface

`app.openapi()` is generated from routes, models, dependencies and security schemes. It is a build artifact of the application model:

- Snapshot `/openapi.json` in CI and diff it on contract changes.
- Keep `operation_id` stable; generated clients key on it.
- OpenAPI defaults to 3.1.0 in FastAPI 0.165.2 and `separate_input_output_schemas` defaults to `True`.
- Docs URLs (`/docs`, `/redoc`, `/openapi.json`) are part of the exposure decision. Disabling them is information hiding, not authorization.
- A mounted sub-app can have its own OpenAPI; confirm which document consumers actually read.

## Child selection

| Symptom or task | Owner | Why not the family |
|---|---|---|
| Add one endpoint with models and status codes | `fastapi-api` | Contract mechanics are self-contained |
| Requests stall under load; blocking SDK suspected | `fastapi-concurrency` | Execution model, measurement and limits |
| Tokens accepted without audience check | `fastapi-security` | Verification and policy boundary |
| App hangs on deploy; workers behave differently | `fastapi-concurrency` plus `fastapi-testing-deployment` | Lifespan versus server topology |
| Contract shape undecided | `api-design-rest` | FastAPI implements; it does not decide |
| ORM session and transaction ownership | `database-transactions` or `sqlalchemy` (planned) | Data layer, not application assembly |
| Upgrade breaks model behavior | `fastapi-api` plus `python` (planned) | Pydantic mechanics with a language gap |

Record the siblings deliberately not loaded. "No `fastapi-security` because the route is public and read-only" is a decision; silence is not.

## Checklist

- [ ] App object and entrypoint match the server command.
- [ ] Import-time code has no I/O, no network client and no mutable shared state.
- [ ] Routers have one prefix, tag set and dependency placement.
- [ ] Literal routes precede parameterized routes.
- [ ] Settings validate at startup and have no secret defaults.
- [ ] Lifespan owns shared clients and pools; cleanup runs in `finally`.
- [ ] OpenAPI is snapshotted and operation IDs are stable.
- [ ] Docs exposure is deliberate.
- [ ] The selected child and rejected siblings are recorded.

## Sources

- FastAPI, *Bigger Applications* — router prefix, tags, dependencies and include behavior. https://fastapi.tiangolo.com/tutorial/bigger-applications/ — accessed 2026-12-08.
- FastAPI, *Lifespan Events* — lifespan versus deprecated startup/shutdown and sub-application behavior. https://fastapi.tiangolo.com/advanced/events/ — accessed 2026-12-08.
- FastAPI, *Settings and Environment Variables* — `pydantic-settings`, caching and dependency overrides. https://fastapi.tiangolo.com/advanced/settings/ — accessed 2026-12-08.
- FastAPI 0.165.2 `applications.py` — constructor defaults, including `openapi_version` and `separate_input_output_schemas`. https://github.com/fastapi/fastapi/blob/0.165.2/fastapi/applications.py — accessed 2026-12-08.
- FastAPI, *FastAPI CLI* — entrypoint configuration and development versus production commands. https://fastapi.tiangolo.com/fastapi-cli/ — accessed 2026-12-08.
- Pydantic, *Settings management* — `BaseSettings`, `SettingsConfigDict` and sources. https://docs.pydantic.dev/latest/concepts/pydantic_settings/ — accessed 2026-12-08.
