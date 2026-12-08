# Server lifecycle

Load this when configuring `http.Server`, handling signals or implementing graceful shutdown.

## `http.Server` timeouts

Verified against `net/http` documentation for go1.27.4 (accessed 2026-12-08):

| Field | Meaning | Zero behaviour |
|---|---|---|
| `ReadHeaderTimeout` | Time to read request headers | Falls back to `ReadTimeout`; if both are zero/negative, no timeout |
| `ReadTimeout` | Whole request including body | No timeout |
| `WriteTimeout` | Response write time, reset when the request header is read | No timeout |
| `IdleTimeout` | Wait for the next request on a keep-alive connection | Falls back to `ReadTimeout`; if both are zero/negative, no timeout |
| `MaxHeaderBytes` | Header size limit | `DefaultMaxHeaderBytes` (1 MB) |

Start from `ReadHeaderTimeout` for slow-client protection, then add read/write/idle budgets from measured payload and upstream latency. A long `WriteTimeout` is not a substitute for a per-handler deadline.

## Shutdown order

1. Stop accepting new work: close listeners (or mark readiness false and let the load balancer drain).
2. Call `srv.Shutdown(ctx)` with a deadline shorter than the orchestrator's termination grace period.
3. Wait for active handlers to finish; they observe cancellation only if they use `r.Context()`.
4. Close the database pool after HTTP shutdown.
5. Flush logs, metrics and traces.
6. Exit non-zero only on a real failure; `http.ErrServerClosed` is normal after `Shutdown`.

`Shutdown` closes listeners and idle connections and waits for active connections to become idle. It returns the context error if the deadline expires, and it does not wait for hijacked connections such as WebSockets; use `RegisterOnShutdown` for those.

```go
ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
defer stop()

srv := &http.Server{
	Addr:              addr,
	Handler:           mux,
	ReadHeaderTimeout: 5 * time.Second,
	ReadTimeout:       15 * time.Second,
	WriteTimeout:      30 * time.Second,
	IdleTimeout:       60 * time.Second,
}

go func() {
	if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
		log.Error("server", "err", err)
	}
}()

<-ctx.Done()
shutdownCtx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
defer cancel()
if err := srv.Shutdown(shutdownCtx); err != nil {
	log.Error("shutdown", "err", err)
}
// then db.Close() and telemetry flush
```

The numbers are illustrative. Record the orchestrator's grace period and choose a shutdown deadline below it.

## Readiness and draining

- Flip readiness to false before `Shutdown` so new traffic stops arriving.
- Keep liveness true until the process exits; otherwise the orchestrator may restart it mid-drain.
- In Kubernetes, `terminationGracePeriodSeconds` must exceed the shutdown deadline plus telemetry flush.

## Tests

- Start a request that blocks on a channel; call `Shutdown`; assert the request finishes or the deadline error is returned.
- Assert `ErrServerClosed` is treated as success.
- Assert the pool is closed after shutdown.
- A slow-client test for `ReadHeaderTimeout`.
- `go test -race` for the shutdown coordination.
