# Responses, errors, middleware and OpenAPI

Load this when the return type, the error contract, validation, layer order or the API document
is the question.

## Response types

Prefer an explicit type where the contract matters:

| Need | axum | actix-web |
|---|---|---|
| JSON success | `Json<T>` | `web::Json<T>` |
| Status + body | `(StatusCode, Json<T>)` | `HttpResponse::build(status).json(body)` |
| Empty | `StatusCode` | `HttpResponse::NoContent()` |
| Fallible | `Result<T, E>` where `E: IntoResponse` | `Result<T, E>` where `E: ResponseError` |
| Raw | `axum::response::Response` | `HttpResponse` |

`impl IntoResponse`/`impl Responder` is convenient but hides the status and content type from the
signature. Use it when the contract is genuinely uniform, not to avoid deciding.

## One error type

```rust
#[derive(Debug, thiserror::Error)]
pub enum ApiError {
    #[error("not found")] NotFound,
    #[error("invalid input")] Validation(Vec<FieldError>),
    #[error("conflict")] Conflict,
    #[error(transparent)] Internal(#[from] anyhow::Error), // cause is logged, never returned
}
```

Rules:

- Client errors (400/401/403/404/409/422) have a stable machine code and a safe message.
- Internal errors return a generic body plus a correlation ID; the cause is logged.
- Database errors are classified here (unique -> 409, foreign key -> 422, timeout -> 503/504),
  not by matching strings in a handler.
- Implement `IntoResponse` (axum) or `ResponseError` (actix) once for the enum.

Never format a `sqlx::Error`, `std::io::Error` or panic payload into the response body.

## Validation

1. Deserialize with serde; use `#[serde(deny_unknown_fields)]` where extra fields are risky.
2. Validate with a shared function, `validator`/`garde`, or a custom extractor.
3. Return a structured error: a list of `{ field, code, message }`, not one concatenated string.
4. Test both a missing field and an invalid value; assert the status and body.

Validation is not authorization. Check ownership and permission after parsing.

## Middleware and layer order

Layers wrap the service like an onion. Establish the intended outer-to-inner order and prove it
with a test:

1. request ID / tracing (must see every request, including rejections),
2. CORS and security headers (preflight must not hit auth),
3. body limit, header limit, timeout,
4. authentication, then authorization,
5. rate limit,
6. routing and handlers.

In tower, `ServiceBuilder::new().layer(a).layer(b)` applies `a` outermost (it is documented as
"first added is first to run"). Successive `Router::layer` calls wrap the previous router, so the
last call is outermost; verify rather than assume. actix-web `wrap` order is also counter-intuitive;
assert it with a request rather than relying on memory.

Common assertions: an oversized body gets 413, a slow handler gets 408/504, an unauthenticated
request gets 401 but a preflight gets 204/200, and every response has a request ID header.

## OpenAPI boundary

- Generate from the handler types when possible (`utoipa` with axum/actix, `aide` for axum), so a
  schema change and a handler change are one edit.
- If the document is hand-written, keep it beside the routes and add a test that enumerates the
  router's paths and compares them with the document.
- Document the error responses, not only the happy path.
- Do not publish internal error variants or fields that the response type does not actually send.
- Treat the spec as a contract for clients: removing a field or changing a status is a breaking change.

Tool and crate versions were not verified beyond the crate ecosystem existing; resolve them from
`Cargo.lock` before naming an API.
