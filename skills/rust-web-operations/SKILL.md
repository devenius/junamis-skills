---
name: rust-web-operations
description: "Use when operating a Rust web service: Tokio runtime selection, graceful shutdown and drain deadlines, timeouts, body limits, structured tracing, health and readiness, configuration, containers, panic policy, and deployment or rollback. Independently selectable from the rust-web family; does not own handlers, extractors, SQLx/pool work or the Rust language."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: rust-web
  category: backend
  kind: capability
---

# Rust web operations

A Rust web service that passes its handler tests can still drop every in-flight upload on deploy,
starve its runtime with one blocking call, or report healthy while its database is unreachable.
This skill owns the operational shell around the router: how the runtime is built, how the process
drains, which Tower layers actually protect it, what is logged and measured, how it is configured
and packaged, and how a release is rolled out and rolled back. Handler and persistence design stay
with `rust-web-api` and `rust-web-data`.

## Purpose and activation

The outcome is a service that drains in-flight requests on `SIGTERM` within a stated deadline,
emits correlated structured spans, rejects abusive payloads and connections within explicit
limits, exposes honest health signals, and has an integration test proving shutdown and limit
behaviour.

Activate when:

- deploys cut off in-flight requests or the process exits before the listener drains;
- adding request IDs, JSON tracing, timeouts, body limits, compression, CORS or rate limiting;
- deciding the Tokio runtime flavour, worker count, or where blocking work runs;
- designing liveness/readiness, configuration loading, container image or release/rollback;
- choosing a panic policy for release builds;
- writing the integration harness (`oneshot`, paused time, controlled signal).

## When not to use

- **Routing, extractors, response types, error mapping, OpenAPI:** use `rust-web-api`.
- **Pools, transactions, migrations, database errors:** use `rust-web-data`.
- **Framework choice or project layout:** use `rust-web`.
- **Futures, cancellation, `Send`/`'static`, channels, backpressure:** use `rust-async`.
- **Cargo profiles, features, MSRV, cross-compilation:** use `rust-tooling`.
- **Kubernetes, CI/CD, infrastructure, environments:** use `kubernetes-*`, `devops-*`, `docker-*`.
- **Tracing backend, metrics or alerting strategy:** use `observability-*`.
- **A live incident:** use `reliability-incident-response` and `reliability-rollback` first.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Runtime | Tokio version and features (1.54.1 current on 2026-12-08); `#[tokio::main]` flavour; `runtime::Builder`; worker count; actix-rt if actix-web. |
| Server | `axum::serve`, `HttpServer`, or a custom hyper loop; listener address; keep-alive and header limits; HTTP/1 vs HTTP/2. |
| Shutdown | Signal handling (`ctrl_c`, Unix `terminate`), `with_graceful_shutdown`, drain deadline, readiness flip. |
| Layers | tower-http / actix middleware in order: trace, timeout, body limit, compression, CORS, rate limit, auth. |
| Tracing | `tracing`, `tracing-subscriber`, `EnvFilter`, format (JSON or text), span fields, redaction. |
| Health | Liveness and readiness routes, dependency checks, timeouts, what they expose. |
| Config | Source (env, file, figment/config/envy/dotenvy), validation at startup, secret handling, defaults. |
| Packaging | Dockerfile stages, base image, non-root, CA certs, `--locked`, binary size, entrypoint. |
| Release | Probes, replicas, `maxUnavailable`/`maxSurge`, drain, rollback procedure, migration ordering. |
| Panic policy | `panic = "abort"` or unwind in `[profile.release]`; catch boundary; supervisor assumptions. |
| Tests | `tower::ServiceExt::oneshot`, `tokio::test`, paused time, shutdown test, limit assertions. |

```bash
rg -n "tokio::main|runtime::Builder|worker_threads|actix_web::main" src/
rg -n "with_graceful_shutdown|ctrl_c|SignalKind|shutdown" src/
rg -n "TraceLayer|TimeoutLayer|RequestBodyLimitLayer|CompressionLayer|CorsLayer|ServiceBuilder|wrap\(" src/
rg -n "EnvFilter|tracing_subscriber|json\(\)|health|ready|live" src/
rg -n "panic|\[profile" Cargo.toml
ls Dockerfile* .github/workflows 2>/dev/null
```

## Workflow

1. **Inspect runtime and server.** Read `Cargo.toml`/`Cargo.lock` for Tokio, axum/hyper, tower and tracing versions, plus `rust-toolchain.toml`; record how `main` starts the server.
2. **Observe the lifecycle.** Send a slow request, trigger `SIGTERM`, and record whether it completes, is cut off, or the process exits before the listener drains.
3. **Add shutdown coordination.** Wire the signal into `with_graceful_shutdown`, flip readiness first, enforce a drain deadline, and log the start/end of the drain with the in-flight count.
4. **Layer observability and limits.** Add tracing with an env filter and stable fields, then timeouts, body limits and rate limiting in a deliberate order; verify each layer's response (408/413/429) and log correlation.
5. **Harden headers and error paths.** Add security headers, normalise 4xx/5xx bodies, ensure panics are logged without leaking internals, and test a handler panic if the framework allows containment.
6. **Exercise the harness.** Write `oneshot` tests for success, limit and timeout paths, and a shutdown test using paused time or a signal channel; run `cargo test` and `cargo clippy`.
7. **Report.** State runtime configuration, layer order, observed shutdown behaviour, test evidence and any residual gap such as proxy-level rate limiting.

## Correctness, security and operations

**Runtime.** Use the multi-thread Tokio runtime for a normal HTTP service unless a measured reason says otherwise. Blocking work (file IO, CPU, password hashing, sync drivers) goes to `spawn_blocking` or a dedicated pool. Never start a second runtime inside an async context.

**Shutdown.** `axum::serve(listener, app).with_graceful_shutdown(shutdown_signal())` stops accepting and waits for in-flight requests. `tokio::signal::ctrl_c()` covers Ctrl-C; on Unix add `signal(SignalKind::terminate())` for `SIGTERM`. Add a drain deadline so a stuck request cannot hang the pod forever, and flip readiness before draining so the load balancer stops sending traffic.

**Limits and layer order.** Layers are an onion. Typical outer-to-inner: request ID/trace, CORS and security headers, body/header limit, timeout, auth, rate limit, routing. A body limit placed after buffering is useless; a timeout that never sees the response is false assurance. Assert 413, 408/504 and 429 in tests.

**Tracing.** Use spans with route templates, method, status and a request ID. Avoid high-cardinality fields (user IDs, raw paths, error strings) in metric labels or span names. Redact authorization, cookies and personal data. JSON in production, pretty text locally.

**Health.** Liveness answers "is the process alive"; readiness answers "can it serve". Check dependencies with short timeouts in readiness only, and do not expose internal details. A readiness check that queries a slow dependency can cause a cascade; bound it.

**Configuration.** Load and validate once at startup; fail fast with a clear message. Keep secrets out of logs and images. Provide defaults only where safe.

**Panics.** In release, `panic = "abort"` turns a handler panic into process death. If you choose unwind, know that a panic in a handler unwinds the connection task; a catch boundary (`catch_unwind` with `AssertUnwindSafe`) can convert it to a 500 and a log, but must not swallow poisoned state. Decide and document.

**Packaging and release.** Multi-stage build with a pinned toolchain and `--locked`; a minimal runtime image with CA certificates and a non-root user. Gate rollout on readiness, drain before termination (`terminationGracePeriodSeconds` > drain deadline), and keep the previous image for rollback. Run migrations expand/contract ahead of the code that needs them.

**Supply chain.** `cargo audit` and `cargo deny` where configured; keep the lockfile diff visible; pin the toolchain.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Abrupt shutdown | Delay request cut on `SIGTERM` | Graceful shutdown, drain deadline, readiness flip |
| Blocking the runtime | Latency spikes across tasks | `spawn_blocking` or dedicated pool |
| Layer order defeats protection | Oversized body accepted; timeout never fires | Reorder; assert 413/408 |
| Unbounded trace cardinality | Storage growth; raw paths/user IDs in spans | Route templates and bounded classes |
| Trusting forwarded headers | Forged `X-Forwarded-For` changes identity | Trusted-proxy boundary or key on the connection |
| Panic policy mismatch | One handler panic kills the process | Unwind + catch boundary, or abort + supervisor, documented |
| Readiness lies | Ready while the database is down, or not ready during drain | Correct dependency checks and flip before drain |
| Config drift | Different defaults per environment | Validated config, one schema |
| Release kills the old pod early | `maxUnavailable` too high or drain longer than grace | Tune rollout and grace period |

## Verification and completion criteria

```bash
cargo check --workspace --all-targets
cargo test --workspace ops::
cargo clippy --workspace --all-targets -- -D warnings
# optional supply chain, when configured
cargo audit
cargo deny check
```

Complete when:

- runtime configuration and layer order are stated;
- shutdown was demonstrated (drain or bounded termination) with a test or a recorded manual run;
- timeout, body-limit and rate-limit paths are asserted (408/413/429);
- tracing fields are stable and redacted;
- readiness/liveness semantics are documented;
- config is validated at startup;
- container and rollout assumptions (grace period, probes, rollback) are written down;
- no unrun check is claimed as passed.

## Related first-party skills

- `rust-web`, `rust-web-api`, `rust-web-data` — family entry, HTTP surface, persistence.
- `rust-async`, `rust-tooling` — runtime semantics and build/toolchain.
- `observability`, `observability-tracing`, `observability-logging`, `observability-metrics`.
- `devops`, `devops-deployment`, `devops-release`, `docker`, `docker-images`, `docker-security`,
  `kubernetes`, `kubernetes-workloads`.
- `backend-resilience`, `backend-configuration`; `security`, `security-web-security`;
  `testing-integration`, `testing-load`.
- `reliability-incident-response`, `reliability-rollback` for live incidents.

## External recommendations

None. No verified Rust web entry exists in `catalog/external-skills.yaml` as of 2026-12-08. Use the
official Tokio, axum, Tower and tracing documentation for the installed versions.

## Sources

- Tokio 1.54.1 docs and tutorial (runtime, signals, time). Accessed 2026-12-08. https://docs.rs/tokio/latest/tokio/ and https://tokio.rs/
- Tokio topic: graceful shutdown. Accessed 2026-12-08. https://tokio.rs/tokio/topics/shutdown
- axum 0.8.9 docs (`serve`, `with_graceful_shutdown`, `ServiceExt`). Accessed 2026-12-08. https://docs.rs/axum/latest/axum/
- tower-http 0.7.1 docs (trace, timeout, body limit, compression, cors). Accessed 2026-12-08. https://docs.rs/tower-http/latest/tower_http/
- tracing-subscriber 0.3.23 docs (`EnvFilter`, formatting). Accessed 2026-12-08. https://docs.rs/tracing-subscriber/latest/tracing_subscriber/
- RustSec advisory database and cargo-deny. Accessed 2026-12-08. https://rustsec.org/ and https://github.com/EmbarkStudios/cargo-deny
- crates.io metadata for versions above. Accessed 2026-12-08. https://crates.io/crates/tokio

Version caveat: these are versions current on 2026-12-08; resolve the project's from `Cargo.lock`
and toolchain from `rust-toolchain.toml` before relying on a signature or default.

## Reference map

| File | Load when |
|---|---|
| [Lifecycle and shutdown](references/lifecycle-and-shutdown.md) | Wiring runtime, signals, drain deadline and readiness |
| [Observability, limits and deployment](references/observability-limits-deploy.md) | Tracing, layer order, timeouts, body limits, health, config, containers and rollout |
| [Failure modes](references/failure-modes.md) | Diagnosing drain, starvation, layer-order, header-trust or panic-policy failures |
| [Sources](references/sources.md) | Checking which version or page supports a claim |
