# Observability, limits and deployment

Load this when adding tracing, ordering layers, exposing health, loading configuration, building
the image, or planning a rollout.

## Tracing

```rust
tracing_subscriber::fmt()
    .with_env_filter(tracing_subscriber::EnvFilter::from_default_env())
    .json() // production; omit for local text
    .init();
```

- Spans: `http.request` with `method`, route template, `status`, `request_id`, latency.
- Do not put user IDs, raw paths, tokens or error strings into span names or metric labels.
- Redact `authorization`, `cookie`, and personal data fields.
- Propagate a request ID in and out (header), and log it on every error.

## Layer order

Layers wrap like an onion. A workable outer-to-inner order for a typical axum service:

```rust
tower::ServiceBuilder::new()
    .layer(tower_http::trace::TraceLayer::new_for_http())   // sees everything
    .layer(tower_http::cors::CorsLayer::permissive())        // preflight before auth
    .layer(tower_http::limit::RequestBodyLimitLayer::new(1 << 20))
    .layer(tower_http::timeout::TimeoutLayer::new(std::time::Duration::from_secs(10)))
    // auth, then rate limit, then the router
```

`ServiceBuilder` applies the first layer as the outermost. Successive `Router::layer` calls wrap
the previous router, so the last call is outermost; verify rather than assume. actix-web `wrap`
order is also counter-intuitive; assert it with a request.

Test the order: an oversized body must get 413, a slow handler 408/504, a burst 429, and a
preflight must not get 401.

## Timeouts and limits

- Request timeout (per handler) and a shorter upstream/client timeout so the handler can react.
- Body size and header size limits at the edge, before buffering.
- Connection limits and keep-alive from the deployment topology.
- Rate limiting per IP or identity; if per IP, only trust forwarded headers from a known proxy.
- Return `Retry-After` on 429/503 where meaningful.

## Health

- `/live`: the process is running; no dependency calls.
- `/ready`: it can serve; check critical dependencies with a short timeout, and return not-ready
  during drain.
- Separate routes, minimal bodies, no internal details or credentials.

## Configuration

- One schema, validated at startup (figment, `config`, `envy`, or plain `serde` + `dotenvy`).
- Fail fast with a clear message naming the key, never the value.
- Keep secrets out of logs, images and error messages.
- Defaults only where safe; production requires explicit values for endpoints and credentials.

## Containers

- Multi-stage build: pinned Rust builder, `cargo build --release --locked`, minimal runtime
  (distroless or scratch plus CA certificates), non-root user.
- Cache dependencies separately from source (for example with `cargo-chef`) to keep rebuilds fast.
- Set `ENTRYPOINT` to the binary; do not run as PID 1 without signal handling unless the binary
  handles signals (Rust does).
- Keep the image small and the toolchain out of the runtime stage.

## Release and rollback

- Probes gate traffic; readiness must flip before drain.
- `maxUnavailable` low enough that remaining replicas can serve; `maxSurge` for fast rollout.
- `terminationGracePeriodSeconds` > drain deadline.
- Keep the previous image and a one-command rollback; migrations are expand/contract so old and
  new code can run together.
- Roll forward only after observing error rate, latency and saturation.
- Never roll back across a destructive migration without a restore plan.
