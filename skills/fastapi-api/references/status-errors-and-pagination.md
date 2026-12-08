# Status, errors and pagination

## When to load this reference

Load when writing the status and error matrix for a FastAPI operation, normalizing the default 422 body, choosing between `detail` and RFC 9457 problem details, or designing a bounded collection with cursor or offset pagination. Contract wording is `api-design-rest`; this reference maps it to FastAPI responses.

## Status matrix

| Condition | Status | Body | FastAPI mechanism |
|---|---|---|---|
| Create | 201 | Created resource | `status_code=201`; set `Location` |
| Read or update | 200 | Resource | Return the response model |
| Delete or no content | 204 | Empty | `Response(status_code=204)` |
| Accepted async work | 202 | Job or status URL | Return the handle; do not claim completion |
| Malformed syntax | 400 | Error | Parser or form-limit failure |
| Validation failure | 422 | Field errors | `RequestValidationError` default |
| Missing/invalid credentials | 401 | Error, `WWW-Authenticate` | `HTTPException(status_code=401, headers=...)` |
| Authenticated but denied | 403 | Error | `HTTPException(403)` when existence is not secret |
| Absent or concealed | 404 | Error | One convention across the surface |
| State or uniqueness conflict | 409 | Error | Map the domain outcome; no constraint names |
| Precondition failed/required | 412 / 428 | Error | `ETag`/`If-Match` handling |
| Body too large | 413 | Error | `max_body_size` middleware |
| Rate limited | 429 | Error, `Retry-After` | Limiter at middleware, gateway or dependency |
| Unexpected failure | 500 | Safe error | Exception handler; log the detail server-side |

Do not use `200` with an error body, and do not use `500` for validation or authorization. Consistency matters more than which defensible convention is chosen.

## Error body options

**FastAPI default.** `HTTPException(detail=...)` produces `{"detail": ...}`; validation produces `{"detail": [{"type", "loc", "msg", "input", "ctx"}]}`. This is fine for internal APIs but exposes submitted input and varies between error sources.

**RFC 9457 problem details.** Return `application/problem+json`:

```json
{
  "type": "https://api.example.com/problems/order-conflict",
  "title": "Order conflict",
  "status": 409,
  "detail": "The order was already submitted.",
  "instance": "/orders/ord_123",
  "code": "order_already_submitted",
  "request_id": "req_01"
}
```

Rules:

- `type` is a stable absolute URI; consumers branch on it or on `code`, never on `detail` prose.
- `status` matches the HTTP status.
- `detail` is safe to show; no SQL, stack trace, token or internal host.
- Extensions are additive and documented.
- One handler produces the shape for `HTTPException`, validation errors and unexpected exceptions.

## Normalizing validation errors

```python
from fastapi import Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

@app.exception_handler(RequestValidationError)
async def validation_handler(request: Request, exc: RequestValidationError):
    problems = []
    for err in exc.errors():
        problems.append({
            "type": err.get("type", "validation_error"),
            "loc": list(err.get("loc", [])),
            "msg": err.get("msg", "Invalid value"),
        })
    return JSONResponse(
        status_code=422,
        media_type="application/problem+json",
        content={"type": "about:blank", "title": "Validation error", "status": 422, "errors": problems},
    )
```

Dropping `input` and `ctx` prevents echoing passwords, tokens and oversized payloads. Keep the server log correlation ID so support can find the rejected request without the value.

If the service uses Starlette's `HTTPException` anywhere, register the handler for `StarletteHTTPException` as well; FastAPI's `HTTPException` subclasses it, so one handler can cover both.

## Authentication errors

- `401` should include `WWW-Authenticate`. For bearer tokens, `Bearer` or `Bearer error="invalid_token"` per RFC 6750.
- Insufficient scope is an authorization failure: `403` with `Bearer error="insufficient_scope"` and the required scope is the clearest contract. Some implementations use 401; choose one and document it.
- Do not put the token, its prefix or a decoded claim in the body or logs.

## Pagination

| Model | Request | Response | Requirements |
|---|---|---|---|
| Cursor | `limit`, `cursor` | `items`, `next_cursor`, optional `prev_cursor` | Opaque cursor, stable sort plus unique tie-breaker, expiry, invalid-cursor error |
| Offset | `limit`, `offset` | `items`, `total`, `limit`, `offset` | Maximum offset, stable sort, defined count semantics |
| Keyset | `limit`, `after` | `items`, `next` | Allowed sort fields, direction, boundary behavior |
| None | No page parameters | Full bounded collection | Documented maximum and rejection beyond it |

```python
from typing import Annotated
from fastapi import Query
from pydantic import BaseModel

class OrderPage(BaseModel):
    items: list[OrderRead]
    next_cursor: str | None = None

Limit = Annotated[int, Query(ge=1, le=100, description="Page size, maximum 100")]
```

Rules:

- Sort by a unique key or add an ID tie-breaker; otherwise rows duplicate or vanish while writes occur.
- Cap `limit` at the validation layer; reject an over-limit request rather than silently truncating unless the contract says truncate.
- An invalid or expired cursor is a client error (`400`), not an empty page.
- Cursors are opaque and signed or encrypted if they encode filters or tenant data; never trust a decoded cursor.
- `total` is optional and expensive; if exposed, define whether it is exact or estimated.
- Exports and deep offsets belong in a job with a status resource, not a synchronous request.

## Headers

| Header | Use |
|---|---|
| `Location` | Created resource URL on 201 |
| `ETag` / `If-Match` | Optimistic concurrency; 412 on mismatch, 428 when required |
| `Retry-After` | 429 and 503; seconds or HTTP date |
| `Deprecation` / `Sunset` | Deprecated operation and removal date |
| `X-Request-ID` or trace ID | Correlation; return the server's value, do not trust a client value blindly |

## Checklist

- [ ] Every operation has a documented success and failure status set.
- [ ] One error envelope is used for HTTP, validation and unexpected errors.
- [ ] Validation errors do not echo secrets or personal data.
- [ ] 401 carries `WWW-Authenticate`; 403 versus 404 is consistent.
- [ ] Collections have a bound, a stable sort and an invalid-input path.
- [ ] Cursors are opaque and do not leak tenant or filter data.
- [ ] Headers that the contract promises are actually set.
- [ ] Error responses carry a correlation ID, not internal detail.

## Sources

- FastAPI, *Handling Errors* — `HTTPException`, headers, `RequestValidationError`, custom handlers. https://fastapi.tiangolo.com/tutorial/handling-errors/ — accessed 2026-12-08.
- FastAPI, *Response Status Code* and *Additional Status Codes*. https://fastapi.tiangolo.com/tutorial/response-status-code/ — accessed 2026-12-08.
- FastAPI, *Query Parameter Models* — bounded `limit`/`offset` parameters. https://fastapi.tiangolo.com/tutorial/query-param-models/ — accessed 2026-12-08.
- RFC 9110, *HTTP Semantics*, June 2022 — status semantics and conditional requests. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-08.
- RFC 9457, *Problem Details for HTTP APIs*, July 2023. https://www.rfc-editor.org/rfc/rfc9457.html — accessed 2026-12-08.
- RFC 6750, *The OAuth 2.0 Bearer Token Usage*, October 2012 — `WWW-Authenticate` error values. https://www.rfc-editor.org/rfc/rfc6750.html — accessed 2026-12-08.
- RFC 6585, *Additional HTTP Status Codes*, April 2012 — 429 and `Retry-After`. https://www.rfc-editor.org/rfc/rfc6585.html — accessed 2026-12-08.
