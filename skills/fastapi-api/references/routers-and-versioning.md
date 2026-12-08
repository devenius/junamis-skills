# Routers and versioning

## When to load this reference

Load when composing `APIRouter` modules, resolving prefixes and include order, or choosing how a FastAPI service exposes more than one API version. Contract compatibility policy is `api-design-versioning`; this reference covers the FastAPI mechanics that implement it.

## Router anatomy

| Parameter | Effect | Check |
|---|---|---|
| `prefix` | Prepended to every path; must not end with `/` | Effective URL is include prefix + router prefix + path |
| `tags` | Groups operations in OpenAPI | Tags are documentation; they do not enforce access |
| `dependencies` | Applied to every operation in the router | Runs before decorator and parameter dependencies |
| `responses` | Default documented responses merged into operations | Documentation only; runtime must raise them |
| `deprecated` | Marks all operations deprecated | Clients and generated SDKs read this |
| `include_in_schema` | Hides operations from OpenAPI | Route remains callable |
| `max_body_size` | Per-router body limit (0.164.0+) | A path operation can override it |

```python
from fastapi import APIRouter, Depends

router = APIRouter(
    prefix="/orders",
    tags=["orders"],
    dependencies=[Depends(require_tenant)],
    responses={404: {"description": "Order not found"}},
)
```

## Include resolution

- Include each router once in the application. The final path is the `include_router(prefix=...)` value plus the router's own prefix plus the operation path.
- A router included twice with different prefixes exposes two surfaces. That may be intentional for versioning; document it.
- Include order affects route matching when paths overlap. More specific routers and literal paths must be registered before catch-all or parameterized ones.
- `include_in_schema=False` is appropriate for health, internal callbacks or transitional routes that consumers must not see. It is not authorization.
- Mounted sub-applications own their routing and OpenAPI; their lifespan does not run.

## Route matching rules

| Rule | Consequence | Test |
|---|---|---|
| First matching route wins | A parameterized route declared first captures literal paths | `/users/me` returns 200, not 422 |
| `redirect_slashes=True` by default | Missing or extra trailing slash returns a redirect | Canonical path and the alternate both behave as intended |
| Path converters are typed by annotation | `int` rejects non-numeric segments with 422 | A string ID on an int path is rejected |
| Methods are matched after the path | A wrong method returns 405 with `Allow` | `PATCH` on a read-only route returns 405 |
| WebSocket routes are separate | HTTP middleware does not apply the same way | Auth is enforced in the WebSocket handler or dependency |

## Versioning mechanisms

| Mechanism | Example | Strength | Weakness |
|---|---|---|---|
| Path prefix | `/v1/orders`, `/v2/orders` | Obvious, cacheable, easy to route and document | Duplicated routers and docs per major |
| Custom header | `Accept-Version: 2` | Keeps one URL; gateway can route | Invisible in logs and browser history; clients forget it |
| Media type | `application/vnd.example.v2+json` | Uses content negotiation | Proxies, caches and clients must preserve `Accept`/`Content-Type` |
| Query parameter | `?version=2` | Quick for internal APIs | Pollutes cache keys, links and analytics; easy to omit |
| Additive evolution | New optional field or operation | No new surface | Requires discipline and a compatibility check |

FastAPI has no built-in version negotiation. Pick one mechanism, make it visible in the path or a documented header, and ensure the OpenAPI document describes each served version. Do not mix path prefixes and headers for the same consumer set without a reason.

## Deprecation

- Set `deprecated=True` on the operation or router so OpenAPI marks it.
- Send `Deprecation` and `Sunset` response headers where the contract promises them; they are signals, not enforcement.
- Keep the old operation working for the announced window; monitor usage by version and consumer before removal.
- Document the replacement operation and the migration step in the description, not only in a changelog.
- Removing a field, narrowing an enum, changing a status or changing error semantics is a breaking change even when the server compiles.

## Migration sequence

1. Add the new version or operation alongside the old one.
2. Route a small consumer cohort to it and compare responses.
3. Fix contract mismatches before widening traffic.
4. Mark the old operation deprecated and publish the sunset date.
5. Monitor remaining callers, then remove after the window.
6. Keep an OpenAPI snapshot per version for the support period.

## Checklist

- [ ] Prefix and include prefix produce the intended final URL.
- [ ] Literal routes precede parameterized siblings.
- [ ] Router-level dependencies are tested on every route.
- [ ] The same path is not served by two routers with different behavior.
- [ ] One versioning mechanism is chosen and documented.
- [ ] Deprecated operations carry markers and a replacement.
- [ ] Hidden routes are still protected.
- [ ] OpenAPI shows each version accurately.

## Sources

- FastAPI, *Bigger Applications* — `APIRouter`, prefixes, tags, dependencies and include behavior. https://fastapi.tiangolo.com/tutorial/bigger-applications/ — accessed 2026-12-08.
- FastAPI, *Path Operation Configuration* — `deprecated`, `operation_id`, tags and summaries. https://fastapi.tiangolo.com/tutorial/path-operation-configuration/ — accessed 2026-12-08.
- FastAPI, *Metadata and Docs URLs* — tags metadata and documentation surface. https://fastapi.tiangolo.com/tutorial/metadata/ — accessed 2026-12-08.
- FastAPI, *Request Body Limits* — router and operation `max_body_size` inheritance. https://fastapi.tiangolo.com/advanced/request-body-limits/ — accessed 2026-12-08.
- RFC 8594, *The Sunset HTTP Header Field*, May 2019; RFC 9745, *The Deprecation HTTP Response Header Field*, March 2025. https://www.rfc-editor.org/rfc/rfc9745.html — accessed 2026-12-08.
