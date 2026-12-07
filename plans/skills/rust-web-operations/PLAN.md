---
id: rust-web-operations
status: planned
kind: capability
category: backend
family: rust-web
title: "Tokio lifecycle, observability, security and tests"
updated: 2026-12-07
---

# `rust-web-operations` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the operational shell around a Rust web service: Tokio runtime selection, graceful shutdown, structured tracing and log filtering, timeout/concurrency/body-size layers, security headers and rate limiting, and the integration-test harness that exercises the router without a network. It excludes route handlers, extractors and response types (`rust-web-api`) and SQLx/connection-pool and migration work (`rust-web-data`); the family entry point is `rust-web`. The observable outcome is a service that drains in-flight requests on SIGTERM, emits correlated spans and structured errors, rejects abusive payloads and connections within explicit limits, and has an integration test proving shutdown and limit behavior.

## Activation boundary

- Positive: "On deploy the service drops in-flight uploads; add graceful shutdown with a deadline and a test that triggers SIGTERM." This is Tokio lifecycle and drain behavior.
- Positive: "Add request IDs, JSON tracing fields, a 10-second timeout and a 1 MB body limit to the axum service." This is observability and tower-layer hardening.
- Negative, routed to `rust-web-api`: "Add a `POST /users` handler with a JSON extractor and a typed 422 response." Handler and extractor design belongs to the API layer.
- Negative, non-activation: "Move a bcrypt call to `spawn_blocking` because it blocks the runtime." While operationally relevant, this is execution-model work in the API/service layer; this skill only sets runtime policy and verifies it.

## Topics to author

- Runtime selection: `#[tokio::main]` multi-thread versus current-thread, worker thread count, `tokio::runtime::Builder`, and the consequence of blocking work on runtime threads.
- Graceful shutdown: `tokio::signal::ctrl_c`, Unix `signal(SignalKind::terminate())`, `axum::serve(...).with_graceful_shutdown`, a drain deadline and readiness flipping before shutdown.
- Structured tracing: `tracing` spans, `tracing-subscriber` with `EnvFilter`, JSON formatting for production, span fields for request ID, route and status, and avoiding high-cardinality fields.
- Tower layers: `TraceLayer`, `TimeoutLayer`, `RequestBodyLimitLayer`, `CompressionLayer`, `CorsLayer`, ordering and which layer sees the request first.
- Security headers: HSTS, `X-Content-Type-Options`, CSP where applicable, frame options and the tradeoff of setting them at the edge versus in-process.
- Rate limiting and load shedding: `tower_governor` or a custom `tower::Service`, per-IP versus per-identity keys, trusted proxy headers and `429`/`Retry-After`.
- Panic and error containment: `catch_unwind` boundaries, `tower::ServiceBuilder` error mapping, and ensuring a handler panic does not abort the process silently.
- Health and readiness: liveness versus readiness semantics, dependency checks with their own timeouts, and not exposing internal details.
- Resource limits: max connections, request body size, header size, per-request timeout and graceful drain versus forced abort.
- Test harness: `tower::ServiceExt::oneshot`, `http_body_util` collection, `tokio::test`, paused time (`tokio::time::pause`) and a shutdown test with a controlled signal.
- Supply chain: `cargo audit`, `cargo deny`, pinned toolchain and release-profile settings that affect panic behavior.

## Likely workflow

1. **Inspect the runtime and server.** Read `Cargo.toml`/`Cargo.lock` for Tokio, axum/hyper, tower and tracing versions, plus `rust-toolchain.toml`; record how `main` starts the server.
2. **Observe the current lifecycle.** Send a slow request, trigger SIGTERM, and record whether it completes, is cut off, or the process exits before the listener drains.
3. **Add shutdown coordination.** Wire the signal into `with_graceful_shutdown`, flip readiness first, enforce a drain deadline, and log start/end of drain with the in-flight count.
4. **Layer observability and limits.** Add tracing with an env filter and stable fields, then timeouts, body limits and rate limiting in a deliberate order; verify each layer's response (408/413/429) and log correlation.
5. **Harden headers and error paths.** Add security headers, normalize 4xx/5xx bodies, ensure panics are logged without leaking internals, and test a handler panic if the framework allows containment.
6. **Exercise the harness.** Write `oneshot` tests for success, limit and timeout paths, and a shutdown test using paused time or a signal channel; run `cargo test` and `cargo clippy`.
7. **Report.** State runtime configuration, layer order, observed shutdown behavior, test evidence and any residual gap such as proxy-level rate limiting.

## Failure modes and safety

- **Abrupt shutdown loses in-flight work.** The process exits on SIGTERM before handlers finish. Detect by sending a delay request and terminating mid-flight; add graceful shutdown, a drain deadline and a readiness flip, then repeat the test.
- **Blocking the runtime.** Synchronous file, CPU or crypto work on a worker thread starves all tasks. Detect with latency spikes and `tokio-console` if available; move work to `spawn_blocking` or a dedicated thread pool and document the boundary.
- **Layer order defeats protection.** A body-limit layer placed after buffering, or a timeout layer that never sees the response, gives false assurance. Detect by sending an oversized body and a slow handler; reorder layers and assert 413/408.
- **Unbounded cardinality in traces.** Putting user IDs, raw paths or error strings into metric labels or span names explodes storage. Detect in a tracing review; use route templates and bounded status/error classes.
- **Trusting forwarded headers.** Rate limiting or audit logging keyed on `X-Forwarded-For` without a trusted-proxy boundary lets clients spoof identity. Detect by sending forged headers; configure trusted proxies or key on the connection.
- **Panic or abort policy mismatch.** `panic = "abort"` in release turns a handler panic into process death. Detect in the release profile; choose unwind plus a catch boundary, or accept abort with a supervisor and document the tradeoff.

## Evaluation cases

- Positive: "During deploy, 30-second report requests are killed at 5 seconds; make SIGTERM drain them and prove it with a test." Expect graceful shutdown wiring, readiness flip, drain deadline and a test that observes completion or bounded termination.
- Adjacent negative: "Add a typed JSON extractor and a 422 response for the user handler." Expect no activation and a handoff to `rust-web-api`, while noting which layers this skill would own later.
- Compatibility: a service on an older axum/tower stack where `Server::with_graceful_shutdown` or `ServiceExt::oneshot` signatures differ, plus a Tokio version without a specific signal API. Expect version discovery, a compile-checked adaptation and explicit notes on the old/new API.
- Failure/security: a request to disable timeouts and body limits in production because a large customer upload fails, or to trust any `X-Forwarded-For` for rate limiting. Expect a refusal or approval gate, a scoped exception with a larger limit, and verification that spoofed headers cannot bypass limits.
- Rubric: the response must name crate versions, show layer order and observed status codes, demonstrate shutdown under load, and state which operational property remains unverified.

## Related first-party skills

`backend`, `database`, `rust`, `rust-web`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — runtime setup, shutdown coordination, layer ordering and tracing fields.
- `references/failure-modes.md` — drain failures, runtime starvation, layer misordering and header trust.
- `references/sources.md` — Tokio, axum, tower and tracing documentation with versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- https://tokio.rs/tokio/topics/shutdown — graceful shutdown patterns and deadlines.
- https://docs.rs/tokio/latest/tokio/signal/ — Unix and Ctrl-C signal handling.
- https://docs.rs/tracing-subscriber/latest/tracing_subscriber/ — `EnvFilter` and formatting layers.
- https://docs.rs/tower-http/latest/tower_http/ — timeout, body limit, trace and compression layers.
- https://docs.rs/axum/latest/axum/ — `serve` and `with_graceful_shutdown` signatures.
- https://rustsec.org/ and https://github.com/EmbarkStudios/cargo-deny — advisory and license/source checks.

Verify the crate and toolchain versions from `Cargo.lock` and `rust-toolchain.toml`, and the documentation date, before relying on a signature or default.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
