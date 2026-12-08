# Routing and extractors

Load this when designing the route table, a handler signature, or a custom extractor.

## Router composition (axum)

- `Router::new().route("/users/{id}", get(get_user).post(update_user))` registers methods on one
  path. `get`, `post`, ... are `MethodRouter`s.
- `nest("/api", api_router)` mounts a router under a prefix; the inner router sees the remaining
  path. `merge(other)` combines routers at the same level. Use `nest` for versioned or feature
  prefixes, `merge` for independent route groups.
- `with_state(state)` supplies `State<T>`; a `Router<S>` missing `S` cannot be served until it is
  provided. `route_layer` applies a layer only to matched routes; `layer` applies to all,
  including fallback.
- `fallback(handler)` owns unmatched paths. Give it a deliberate 404 body.
- Path syntax: axum 0.8 uses `{id}` and `{*rest}`. axum 0.7 used `:id` and `*rest`. Confirm the
  installed major's changelog before copying an example.

## App composition (actix-web)

- `App::new().service(web::resource("/users/{id}").route(web::get().to(get_user)))` or
  `App::new().route("/users/{id}", web::get().to(get_user))`.
- `scope("/api", |s| s.service(...))` is the prefix mount. `app_data` supplies shared state;
  `wrap` adds middleware.
- `guard` narrows a route (host, header, method). Guards are evaluated before the handler.
- Path syntax uses `{id}` and typed tails like `{tail:.*}`.

## Extractor model (axum)

Two traits:

- `FromRequestParts<S>`: reads non-body parts (headers, path, query, state, extensions). Any
  number, any order.
- `FromRequest<S>`: consumes the request, including the body. At most one, and it must be the
  last argument.

Common extractors: `Path<T>`, `Query<T>`, `Json<T>`, `Form<T>`, `State<T>`, `Extension<T>`,
`HeaderMap`, `Method`, `Uri`, `Request`. Each has an associated `Rejection` that implements
`IntoResponse`; the default rejection is often terse.

A custom extractor implements the trait and chooses its rejection:

```rust
// Illustrative shape; verify against the installed axum version.
use axum::{http::StatusCode, response::{IntoResponse, Response}, Json};

#[derive(Debug)]
pub enum ApiError { BadRequest(String), Unauthorized }

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        let status = match self {
            ApiError::BadRequest(_) => StatusCode::BAD_REQUEST,
            ApiError::Unauthorized => StatusCode::UNAUTHORIZED,
        };
        // Stable public body; log the cause separately with a correlation id.
        (status, Json(serde_json::json!({ "error": status.as_str() }))).into_response()
    }
}
```

Prefer `FromRequestParts` for anything that does not need the body, so it composes with `Json`.

## Extractor model (actix-web)

Every argument implements `FromRequest`; the handler returns a type implementing `Responder`.
`web::Json<T>`, `web::Path<T>`, `web::Query<T>`, `web::Data<T>` are the common wrappers. A custom
extractor implements `FromRequest` and an error implementing `ResponseError`.

## Handler shape

- axum: `async fn handler(State(state): State<AppState>, Path(id): Path<Uuid>, Json(body): Json<Input>) -> Result<Json<Out>, ApiError>`.
- actix-web: `async fn handler(state: web::Data<AppState>, id: web::Path<Uuid>, body: web::Json<Input>) -> Result<web::Json<Out>, ApiError>`.

Keep handlers thin: parse, validate, call a service, map the result. Business logic and SQL belong
in `services/` and `repositories/`.

## Testing routes without a socket

- axum: build the router, then `tower::ServiceExt::oneshot(router, request)`.
- actix-web: `actix_web::test::init_service(App::new().configure(cfg))`, then `call_service`.

This is the fastest feedback loop and belongs in every change to routing or extraction.
