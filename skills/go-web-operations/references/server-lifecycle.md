# Server lifecycle

Load this when wiring `http.Server`, signals, shutdown or probes.

## Timeouts

Verified against `net/http` for go1.27.5 (2026-12-08):

| Field | Covers | Zero behaviour |
|---|---|---|
| `ReadHeaderTimeout` | Request headers | Falls back to `ReadTimeout`; no timeout if both are zero/negative |
| `ReadTimeout` | Entire request including body | No timeout |
| `WriteTimeout` | Response writes, reset when the header is read | No timeout |
| `IdleTimeout` | Next request on a keep-alive connection | Falls back to `ReadTimeout`; no timeout if both are zero/negative |
| `MaxHeaderBytes` | Header size | 1 MB (`DefaultMaxHeaderBytes`) |

Guidance:

- Always set `ReadHeaderTimeout`; it is the cheap defence against slow clients.
- Set `ReadTimeout` only if the whole body must arrive within a budget; otherwise the handler needs its own body deadline.
- `WriteTimeout` must exceed the slowest legitimate response, including streaming endpoints - which usually need a different mechanism.
- `IdleTimeout` should exceed the load balancer's idle timeout to avoid races.
- Per-request deadlines belong in middleware (`context.WithTimeout`), not only in the server fields.

## Shutdown

```go
ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
defer stop()

// start server in a goroutine; treat http.ErrServerClosed as success

<-ctx.Done()
ready.Store(false) // stop new traffic if a readiness endpoint exists

shutdownCtx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
defer cancel()
if err := srv.Shutdown(shutdownCtx); err != nil {
	log.Error("shutdown", "err", err)
}
_ = db.Close()
// flush telemetry
```

Facts verified in the `net/http` docs:

- `Shutdown` closes listeners and idle connections, then waits for active connections to become idle.
- It returns the context error if the deadline expires.
- `Serve`, `ListenAndServe` and related methods return `ErrServerClosed` after shutdown.
- It does not wait for hijacked connections (WebSockets); use `RegisterOnShutdown`.

Set the shutdown deadline below the orchestrator's termination grace period, leaving time for telemetry flush and process exit. If the deadline expires, log the goroutine dump or the remaining request IDs rather than exiting silently.

## Probes

- Liveness must be cheap and local. A failing database must not restart every pod.
- Readiness may check dependencies, with a short timeout and a cached last result if polling is frequent.
- Flip readiness false before `Shutdown`; keep liveness true until exit.
- `startupProbe` (Kubernetes) protects slow initialisation without extending liveness forever.
- Do not expose internal topology or credentials in a probe response.

## Kubernetes timing

`terminationGracePeriodSeconds` > readiness drain + `Shutdown` deadline + telemetry flush. PreStop hooks can add delay; account for them. `initialDelaySeconds`, `periodSeconds`, `timeoutSeconds` and `failureThreshold` determine how quickly probes react - and how quickly a real outage is detected.

## Tests

- In-flight request during `Shutdown`: it completes, or the deadline error is explicit.
- Slow client: rejected by `ReadHeaderTimeout`.
- Readiness endpoint flips false before exit.
- `ErrServerClosed` is treated as success.
- `go test -race` on the lifecycle coordination.
