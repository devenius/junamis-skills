---
name: fastapi-api
description: "Use when shaping or reviewing the HTTP surface of a FastAPI service: composing APIRouters, versioning paths, defining Pydantic request and response models, constraining validation, choosing status codes and an error contract, designing cursor or offset pagination, and keeping the generated OpenAPI document accurate. Covers FastAPI-specific mechanics; contract policy stays with api-design-rest, and authentication or execution concerns stay with their own skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: fastapi
  category: backend
  kind: capability
---

# FastAPI API surface

## Purpose and activation

Own the translation from a reviewed HTTP contract into FastAPI artifacts: router composition, request and response models, validation constraints, status codes, error bodies, collection semantics and the OpenAPI document the service actually emits. The contract decision — resources, methods, compatibility — belongs to `api-design-rest`; this skill makes FastAPI implement that decision without drift.

The outcome is an operation-level change where the request model rejects what it should, the response model filters what it must, every documented failure has a real status and body, collections are bounded and stable, and `/openapi.json` matches the code.

Activate when:

- adding or changing `APIRouter` modules, prefixes, tags or include order;
- defining Pydantic request and response models, `response_model`, aliases or examples;
- a 422 validation body, error envelope or status code is inconsistent across operations;
- a list endpoint needs pagination, filtering, stable ordering or a hard maximum;
- `/docs` or the generated OpenAPI is wrong, unstable or leaking internal fields;
- introducing path, header or media-type versioning and deprecation markers;
- reviewing whether an API defect is a contract problem or a FastAPI implementation problem.

Version anchors, verified on 2026-12-08: FastAPI 0.165.2 generates OpenAPI 3.1.0 by default, with `separate_input_output_schemas=True`. `strict_content_type` defaults to `True` since 0.132.0, and `max_body_size` exists since 0.164.0 and `form_limits` since 0.165.0. Discover the installed versions; a 0.9x service does not share these defaults.

## When not to use

- **Choosing REST, GraphQL, gRPC or webhooks, or writing the contract**: use `api-design` and the matching `api-design-*` child.
- **Compatibility policy, deprecation window or retirement**: use `api-design-versioning`; this skill implements the markers and versions.
- **Authentication, scopes, object-level authorization, CORS or CSRF**: use `fastapi-security` and `authentication-authorization`.
- **Execution or test mechanics**: use `fastapi-concurrency` for async, streaming or background work, and `fastapi-testing-deployment` for the harness, workers or containers.
- **ORM models, query shape, indexes or transactions**: use `database`, `database-transactions` or `sqlalchemy` (planned); a response model is not a schema.
- **A single handler bug with an already-correct contract, or a live incident**: use `backend-business-logic` or `reliability-incident-response`.

## Project discovery

Record the evidence that changes the contract implementation.

| Area | Evidence to collect |
|---|---|
| Consumers | Browser, mobile, partner, service or CLI; which parse errors strictly, which cannot change, which need generated clients |
| Existing surface | Paths, methods, statuses, envelopes, error bodies, pagination, version prefixes, deprecation headers |
| OpenAPI document | Installed OpenAPI version, `/openapi.json` snapshot, docs URLs, tags, examples, security schemes, operation IDs, lint or diff tooling |
| Models | Pydantic major; request versus response models; shared models; `model_config`; aliases; computed fields; ORM serialization |
| Validation | `Field`/`Query`/`Path`/`Header`/`Body` constraints, unknown-field behavior, content-type enforcement, body and form limits |
| Errors | `HTTPException` usage, validation handler, envelope shape, `WWW-Authenticate`, correlation IDs, logging of rejected input |
| Collections | Cardinality, growth, sort keys, filter fields, page-size expectations, cursor or offset choice, export path |
| Versioning and routers | Versions in the wild, consumer counts, prefixes, deprecation markers, include order, mounts |
| Acceptance | The status/body matrix, collection edge cases and OpenAPI diff that prove the change |

Read-only discovery commands (run in the project environment; report "not run" if unavailable):

```bash
python - <<'PY'
from importlib.metadata import version
for name in ("fastapi", "pydantic", "starlette"):
    try:
        print(name, version(name))
    except Exception:
        print(name, "not installed")
PY
python -c "from app.main import app; import json; d=app.openapi(); print(d.get('openapi')); print(sorted(d.get('paths', {}))[:20])"
rg -n "APIRouter\(|include_router|response_model|HTTPException|RequestValidationError|Query\(|Path\(|Field\(" app/
```

If the consumer set, the OpenAPI version or the existing error convention cannot be established, stop and report the gap. A contract cannot be implemented against an unknown consumer.

## Workflow

1. **State the consumer outcome.** Which caller must complete which task, and what it sees on success, validation failure, denial, conflict and rate limit.
2. **Snapshot the surface.** Save the current `/openapi.json`, list affected operations and statuses, and capture one real success and one failure response.
3. **Fix the operation model.** Resources, methods and identifiers come from `api-design-rest`; do not let an existing handler shape dictate the public contract.
4. **Compose routers.** Put prefix, tags, shared responses and router-level dependencies on `APIRouter`; include once in the app. Keep literal routes before parameterized ones.
5. **Design the request model.** Separate input from output, constrain types and lengths, set `extra="forbid"` where mass assignment matters, and choose content types deliberately.
6. **Design the response model.** Declare `response_model` or a return annotation; exclude internal fields; add examples and stable field names; decide nullability and enum behavior.
7. **Write the status and error matrix.** For every operation, name success, validation, unauthenticated, forbidden, not found, conflict, precondition and dependency failure. Use one error shape.
8. **Design collections.** Choose cursor or offset, define sort with a unique tie-breaker, page-size bounds, filter grammar, invalid-cursor behavior and count semantics.
9. **Version, deprecate and document.** Apply one version mechanism, mark deprecated operations, then polish tags, summaries, operation IDs, examples, error responses and security schemes in OpenAPI.
10. **Verify and report.** Run the status matrix, collection edge cases and an OpenAPI diff; state what changed and what was not exercised.

### Router composition

| Choice | Use when | Constraint |
|---|---|---|
| `APIRouter(prefix="/orders", tags=["orders"])` | One bounded resource area | Prefix must not end with `/`; paths start with `/` |
| `include_router(router, prefix="/v1")` | Versioned mount of an existing router | The final path is prefix plus router prefix; test the real URL |
| Router-level `dependencies` | Auth or tenant policy for the whole area | Runs before decorator and parameter dependencies; matrix-test every route |
| `include_in_schema=False` | Internal or transitional route | It is still callable; hiding it is not access control |

### Versioning mechanisms

| Mechanism | Shape | Use when | Cost |
|---|---|---|---|
| Path prefix | `/v1/orders` | Broad client compatibility and simple routing | Duplicated routers and docs per major |
| Header or media type | `Accept-Version: 2`, `application/vnd.example.v2+json` | Gateway can route and clients can negotiate | Invisible in a URL; cache and test behavior must be verified |
| Additive evolution | New optional field or operation | Change is backward compatible | Needs a compatibility check, not a new version |

FastAPI has no built-in version negotiation. The version must be visible in the path or a documented header, and the OpenAPI document must describe it.

### Validation placement

| Input | Declare with | Notes |
|---|---|---|
| Path segment | `Annotated[int, Path(ge=1)]` | A bad ID should not reach the database |
| Query value | `Annotated[int, Query(ge=1, le=100)]` | Bounds and defaults are part of the contract |
| Header | `Annotated[str, Header(alias="X-Request-ID")]` | Prefer explicit aliases over underscore conversion |
| JSON body | Pydantic model with `Field` constraints | Pydantic defaults to ignoring unknown keys; use `extra="forbid"` where risky |
| Form or file | `Form`, `File`, `UploadFile` | Set `max_body_size` (0.164.0) and `form_limits` (0.165.0); parser limits return 400 |

### Status and error contract

| Status | Use for | FastAPI mechanism |
|---|---|---|
| `201` | Resource created, with `Location` | `status_code=status.HTTP_201_CREATED`; set the header explicitly |
| `204` | Success with no body | `Response(status_code=204)`; never return a body |
| `400` | Malformed syntax, parser or body limit | Form/parser failures; `max_body_size` excess is `413` |
| `401` | Missing or invalid credentials | `HTTPException(401, headers={"WWW-Authenticate": ...})` |
| `403` / `404` | Denied, or absent/intentionally hidden | One concealment convention across the surface |
| `409` / `412` / `428` | Conflict, failed precondition, required precondition | Map the domain outcome; do not leak constraint names |
| `422` | Syntactically valid, semantically invalid | FastAPI's `RequestValidationError` default |

Choose one error body. FastAPI's default is `{"detail": ...}`; for a public contract, RFC 9457 problem details is a sound default, implemented with an exception handler that returns `application/problem+json`. Consumers must branch on a stable `type` or code, not on prose.

### Pagination

| Choice | Use when | Required details |
|---|---|---|
| Cursor | Large, changing or chronological collections | Opaque cursor, sort key plus unique tie-breaker, expiry, invalid-cursor error |
| Offset/limit | Small stable sets and page-number UI | Maximum offset, stable sort, defined count semantics |
| None | Hard-bounded collection | Documented maximum and rejection beyond it |

## Correctness, security, performance and operations

**Correctness.** `response_model` validates and filters output; a return annotation does the same when no explicit model is given. A model shared between input and output leaks server-owned fields. Route declaration order determines matching, and `redirect_slashes=True` turns a missing trailing slash into a redirect rather than a 404. `separate_input_output_schemas=True` can produce two schemas for one model; generated clients depend on that distinction.

**Security.** Validation errors can echo submitted values in `input`; never let passwords, tokens or personal data reach the 422 body. Use `extra="forbid"` where unknown keys could become mass assignment, and never expose ORM objects directly. `strict_content_type=True` rejects JSON without a valid `Content-Type`; do not disable it to accommodate a broken client without reviewing the CSRF implication. Bound request bodies and form fields. Docs expose the full surface; protect or disable them deliberately, not as the only control.

**Performance and operations.** Validation and serialization are per-request costs; deeply nested models, huge unions and revalidation of large payloads show up in profiles. Pagination protects the database only with an indexed, stable sort; this skill defines the parameters, `database-performance` owns the plan. Keep operation IDs stable, generate examples from fixtures, and give every served version an owner, telemetry and a sunset date.

**Version-dependent advice.** OpenAPI 3.0 and 3.1/3.2 differ in JSON Schema dialect and nullability. FastAPI 0.165.2 emits 3.1.0 by default; a project pinned to `openapi_version="3.0.2"` accepts different schema idioms. Pydantic 1 `.dict()`/`class Config` and Pydantic 2 `model_dump()`/`ConfigDict` are not interchangeable.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Status soup | `200` with an error body, `500` for validation, each route different | Adopt one status matrix and one error type per condition; test every row |
| Response leakage | Internal flags, hashes or another tenant's data in JSON | Explicit output model, `response_model`, and a per-role serialized-payload test |
| Validation echo | 422 body contains a password or token | Custom `RequestValidationError` handler that redacts `input`; log server-side only |
| Mass assignment | Client sets `role`, `tenant_id` or `internal_cost` | `extra="forbid"`, server-owned fields derived after parsing, negative test |
| OpenAPI drift | `/docs` shows fields or statuses the service never returns | Generate from the app, snapshot in CI, diff on every contract change |
| Unstable operation IDs | Generated client churn after a refactor | Set explicit `operation_id` values or a reviewed `generate_unique_id_function` |
| Pagination gaps | Duplicate or missing rows while paging during writes | Keyset cursor with a unique tie-breaker; test while inserting |
| Unbounded page | Deep offset or huge `limit` slows the database | Cap `limit` and offset; move exports to a job |
| Version break | Removed field or narrowed enum breaks an old client | Classify against `api-design-versioning`; add a version or a compatible field |

The diagnostic catalogue with request-level evidence is in [failure modes](references/failure-modes.md).

## Verification and completion criteria

Run the project's own checks and distinguish **passed**, **failed** and **not run**:

```bash
ruff check .
mypy app
pytest -q tests/test_<resource>.py
python -c "from app.main import app; import json; print(json.dumps(app.openapi(), indent=2))" > /tmp/openapi.json
```

Add task-specific evidence:

- a request matrix for success, `400`/`422`, `401`, `403`/`404`, `409`, `412`/`428`, `429` and `5xx` where applicable;
- a serialized-payload assertion per role proving restricted fields are absent;
- collection tests for first page, last page, empty page, invalid cursor, over-limit and filter rejection;
- an OpenAPI diff showing only the intended operations, schemas, statuses and examples changed, plus one generated-client or schema-lint check where the repository has one.

Complete when the resource and operation shapes match the reviewed contract, routers and versions resolve to the intended URLs, input and output models are separate where fields are server-owned, every documented status and error body is produced, pagination has a stable order and a bound, OpenAPI is diffed and free of internal fields, and checks that ran are reported with unrun checks labeled.

## Related first-party skills

Load only what the task needs.

| Skill | Load when | Boundary |
|---|---|---|
| `fastapi` | The change crosses routing, dependencies, lifespan or settings | Family entry point and child selection |
| `fastapi-concurrency` | Async boundaries, streaming or background work affect the operation | Execution model |
| `fastapi-security` | Auth, scopes, CORS, CSRF or rate limits are involved | Trust boundary |
| `fastapi-testing-deployment` | The request matrix needs a harness or the service topology changes | Test and deploy mechanics |
| `api-design`, `api-design-rest` | Resource model, method choice, status/error contract or pagination policy is undecided | Contract design |
| `api-design-versioning` | A change needs a compatibility classification or deprecation plan | Version policy |
| `backend-http-api`, `backend-validation` | Headers, conditional requests, strictness, coercion or output allow-listing need deeper treatment | HTTP and validation technique |
| `authentication-authorization` | Object- or field-level access must shape the payload | Authorization policy |
| `database`, `database-performance` | Pagination or filtering must map to indexes and query plans | Storage design |
| `testing`, `testing-integration`, `observability` | The test strategy, fixtures or error telemetry need design | Harness and telemetry; `python` (planned) covers typing and packaging gaps |

## External recommendations

None. FastAPI API work follows the generated schema, RFC 9110, RFC 9457 and the OpenAPI Specification, with first-party guidance above; no external skill is installed, bundled or required. First-party fallback: this skill, its references and `api-design-rest`.

## Sources

- FastAPI, *Bigger Applications* (`APIRouter` prefix, tags, dependencies, include behavior). https://fastapi.tiangolo.com/tutorial/bigger-applications/ — accessed 2026-12-08.
- FastAPI, *Response Model* (return annotations, `response_model`, filtering, `response_model_exclude_*`). https://fastapi.tiangolo.com/tutorial/response-model/ — accessed 2026-12-08.
- FastAPI, *Handling Errors* (`HTTPException`, headers, `RequestValidationError`, custom handlers). https://fastapi.tiangolo.com/tutorial/handling-errors/ — accessed 2026-12-08.
- FastAPI, *Query Parameter Models*, *Path Parameters and Numeric Validations* and *Body — Fields*. https://fastapi.tiangolo.com/tutorial/query-param-models/ — accessed 2026-12-08.
- FastAPI, *Path Operation Configuration*, *Metadata and Docs URLs*, *Additional Responses in OpenAPI* and *Separate OpenAPI Schemas for Input and Output*. https://fastapi.tiangolo.com/tutorial/path-operation-configuration/ — accessed 2026-12-08.
- FastAPI, *Strict Content-Type Checking* and *Request Body Limits* (`strict_content_type`, `max_body_size`, `form_limits`, 413/400 behavior). https://fastapi.tiangolo.com/advanced/request-body-limits/ — accessed 2026-12-08.
- FastAPI 0.165.2, `applications.py` (`openapi_version="3.1.0"`, `separate_input_output_schemas=True`). https://github.com/fastapi/fastapi/blob/0.165.2/fastapi/applications.py — accessed 2026-12-08.
- Pydantic, *Models* and *Fields* (2.x configuration, extra handling, constraints, aliases). https://docs.pydantic.dev/latest/concepts/models/ — accessed 2026-12-08.
- RFC 9110, *HTTP Semantics*, June 2022, and RFC 9457, *Problem Details for HTTP APIs*, July 2023. https://www.rfc-editor.org/rfc/rfc9457.html — accessed 2026-12-08.
- OpenAPI Initiative, *OpenAPI Specification v3.2.1*, 10 September 2026 (3.1.0 dialect comparison). https://spec.openapis.org/oas/latest.html — accessed 2026-12-08.
- OWASP, *OWASP API Security Top 10 — 2023* (BOLA, property-level authorization, resource consumption). https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-08.

The dated register with per-claim anchors is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Routers and versioning](references/routers-and-versioning.md) | Composing routers, resolving prefixes and include order, or choosing a version and deprecation mechanism |
| [Models and validation](references/models-and-validation.md) | Splitting request and response models, constraining input, filtering output or handling Pydantic 1/2 differences |
| [Status, errors and pagination](references/status-errors-and-pagination.md) | Writing the status/error matrix, normalizing 422, or designing a bounded stable collection |
| [Failure modes](references/failure-modes.md) | A surface symptom such as status soup, leakage, drift or pagination gaps needs a cause and recovery |
| [Sources](references/sources.md) | Confirming the exact FastAPI, Pydantic, OpenAPI or RFC version behind a claim |
