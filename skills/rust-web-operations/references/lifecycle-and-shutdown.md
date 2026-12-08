# Lifecycle and shutdown

Load this when wiring the runtime, handling signals, or proving that in-flight work drains.

## Runtime setup

```rust
#[tokio::main] // multi-thread by default
async fn main() -> anyhow::Result<()> { /* ... */ }
```

Use `tokio::runtime::Builder` when you need a specific worker count, thread names, or only some
drivers (`enable_io`, `enable_time`). Keep the runtime in `main`; libraries must not start one.

Blocking work goes to `spawn_blocking`. A synchronous database driver, file IO, or CPU-heavy
hashing on a worker thread starves every task on that thread.

## Signals

```rust
async fn shutdown_signal() {
    let ctrl_c = async { tokio::signal::ctrl_c().await.expect("ctrl-c"); };
    #[cfg(unix)]
    let terminate = async {
        tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate())
            .expect("sigterm").recv().await;
    };
    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();
    tokio::select! { _ = ctrl_c => {}, _ = terminate => {} }
}
```

Verify the exact axum signal APIs against the installed Tokio version; `ctrl_c` and Unix
`signal` are stable, but surrounding APIs move.

## Graceful shutdown

```rust
let listener = tokio::net::TcpListener::bind(addr).await?;
axum::serve(listener, app)
    .with_graceful_shutdown(shutdown_signal())
    .await?;
```

- Stop accepting new connections, then wait for in-flight requests.
- Flip readiness to "not ready" before draining so the load balancer stops sending traffic.
- Enforce a drain deadline: after N seconds, return from `main` even if a request is stuck. A pod
  that never exits is killed harder and loses more.
- Log drain start, in-flight count, and drain end with elapsed time.
- Ensure the platform's termination grace period is larger than the drain deadline.

For actix-web, `HttpServer::run().await` returns a `Server`; call `.handle().stop(true)` for a
graceful stop and wire signals with `actix_web::rt::signal`.

## Proving it

Write a test or a recorded manual run:

1. start the server on an ephemeral port;
2. send a request that sleeps longer than the deploy grace but shorter than the drain deadline;
3. send `SIGTERM` (or trigger the signal channel);
4. assert the request completes with its body and the process exits within the deadline;
5. repeat with a request longer than the deadline and assert bounded termination.

`tokio::time::pause()` makes deadline tests fast and deterministic, but it affects every timer in
the runtime; keep the test scoped.
