# Project layout and runtime

Load this when establishing where code belongs, how state is shared, or which runtime the
service uses before making a change.

## Layout that supports testing

```
src/
  main.rs        # build config, runtime, listener, shutdown; thin
  lib.rs         # pub fn app(state) -> Router / configure(cfg) -> App
  state.rs       # AppState: pool, clients, config handles (Arc)
  config.rs      # validated configuration
  error.rs       # AppError + IntoResponse / ResponseError
  routes/        # one module per resource; thin handlers
  handlers/      # (or merged with routes) request parsing only
  services/      # business logic, no HTTP types
  repositories/  # data access, no HTTP types
  middleware/    # auth, request id, rate limit
tests/           # integration tests against lib.rs
migrations/      # owned by rust-web-data
```

The `lib.rs`/`main.rs` split is the important part: integration tests build the router without
binding a socket or starting a second runtime. If the router is constructed only in `main`, move
it before adding a test.

## Layering rules

- Handlers parse and validate input, call one service, and map the result to a response.
- Services own invariants and transactions; they do not know about `StatusCode` or extractors.
- Repositories own SQL/DSL and return domain or database errors, not HTTP responses.
- `error.rs` is the only place that decides the public status and body for a domain error.

A handler that contains SQL, or a repository that returns `StatusCode`, is a layering leak that
will make error mapping and testing harder.

## State

- axum: `State<T>` with `Router::with_state`. Clone is per request, so wrap expensive state in
  `Arc`; if all fields are cheap clones, derive `Clone` directly. Use `FromRef` for substates.
- actix-web: `web::Data<T>` which is an `Arc` internally; register with `App::app_data`.
- Avoid mutable globals. If state must mutate, use a concurrency primitive whose cost and
  contention are understood (`RwLock`, `Mutex`, channels), not a `static mut`.

State should hold handles (pool, HTTP client, config), not per-request data.

## Runtime

- axum/warp/rocket: `#[tokio::main]` defaults to a multi-thread runtime. Use it for HTTP servers
  unless a measured reason says otherwise. `tokio::runtime::Builder` when you need worker count,
  thread names, or `enable_all` selectively.
- actix-web: `#[actix_web::main]` starts `actix-rt`; worker count is configured on `HttpServer`.
  It is Tokio-based but is not the same as starting your own Tokio runtime.
- Never call `Runtime::block_on` inside an async context.
- Blocking work (file IO, CPU, password hashing, synchronous database drivers) goes to
  `spawn_blocking` or a dedicated thread pool. Tokio's worker threads must not block.

Tokio 1.54.1 (2026-10-21) is current; its MSRV for the 1.54 line is 1.85. The project may be on an
older 1.x line with different features; read `Cargo.lock`.

## Splitting into children

After layout and runtime are known, route the actual task:

- request parsing, routing, responses, errors, middleware, OpenAPI -> `rust-web-api`;
- pool, transactions, migrations, database errors -> `rust-web-data`;
- shutdown, timeouts, tracing, health, config, containers, panic policy -> `rust-web-operations`.

If the task spans two, do the shared discovery once and then load each child for its part.
