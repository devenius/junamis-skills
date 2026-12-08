# Containers, shutdown and deployment

## When to load this reference

Load this when packaging a Go binary into an image, running it as a non-root process, adding probes, draining on `SIGTERM`, or verifying a deployment and its rollback.

## 1. Image construction

| Decision | Guidance |
|---|---|
| Base image | Distroless or minimal when the binary is static; a compatible libc image when cgo or dynamic linking is used |
| User | Create and use a non-root UID; never run as root by default |
| Filesystem | Read-only root where possible; mount a writable temp or data volume only when needed |
| CA roots | Include `ca-certificates` or embed roots; a TLS client fails without them |
| Timezone | Include `tzdata` or import `time/tzdata` when `time.LoadLocation` is used |
| Shell | Omit it in a minimal image; do not rely on shell entrypoints for signal handling |
| Size | Multi-stage build; copy only the binary and required data |
| Reproducibility | Pin the builder and base image by digest; record the build args |

Example shape, not a required Dockerfile:

```dockerfile
FROM golang:1.27 AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -trimpath -o /out/app ./cmd/app

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /out/app /app
USER nonroot:nonroot
ENTRYPOINT ["/app"]
```

Verify the base tag and digest at build time; the example is a shape, not a pinned recommendation.

## 2. Signals and graceful shutdown

```go
ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
defer stop()

srv := &http.Server{Addr: ":8080", Handler: mux}
go func() {
    if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
        // report
    }
}()

<-ctx.Done()
shutdownCtx, cancel := context.WithTimeout(context.Background(), drainDeadline)
defer cancel()
_ = srv.Shutdown(shutdownCtx)
```

Sequence:

1. Mark not ready so the platform stops routing.
2. Stop accepting new work (listener, consumer, scheduler).
3. Cancel the root context.
4. Wait for in-flight work with a bounded deadline.
5. Close dependencies and flush telemetry.
6. Exit with the defined code; force a non-zero exit after the deadline.

Rules:

- The drain deadline must be shorter than the platform's termination grace period, leaving margin for process exit.
- `Server.Shutdown` stops accepting and waits for active requests; it does not close hijacked connections. Handle WebSockets and long-lived streams separately.
- A second signal may shorten the deadline but must not start a second, overlapping shutdown.
- Do not use `os.Exit` before logs and metrics are flushed unless the deadline has expired.
- Background workers need the same contract: a stop signal, a wait group and a bounded join.

## 3. Probes and resources

| Probe | Question | Guidance |
|---|---|---|
| Liveness | Should the process be restarted? | Cheap, process-local; do not include optional dependencies |
| Readiness | Should it receive traffic? | Fail when shutting down or when a required dependency is unavailable |
| Startup | Has initialisation finished? | Use when startup is slow; avoid a liveness restart loop |

- Set CPU and memory requests/limits from measurement, not habit. A Go process may use `GOMEMLIMIT` to align the heap with a container limit; verify the runtime version and behaviour.
- Set `terminationGracePeriodSeconds` longer than the drain deadline.
- Keep a small pre-stop or readiness transition so the load balancer stops sending new requests before the drain begins.

## 4. Deployment verification

- Confirm the running version from `runtime/debug.ReadBuildInfo` or a version endpoint; it must match the artifact you intended to deploy.
- Hit readiness, then a representative request, then an authenticated and an unauthorized request.
- Send `SIGTERM` during a request and assert the request completes or fails within the deadline, the port closes and the exit code is the defined one.
- Check logs for startup configuration, without secrets, and metrics for the new instance.
- Verify the rollback image or digest exists and has been tested before declaring the deploy complete.

## 5. Failure triage

| Symptom | Likely cause | Check |
|---|---|---|
| Container exits immediately | Wrong entrypoint, missing binary, permission denied | `docker run` logs; `file`; user and mode |
| `exec format error` | Wrong `GOARCH` | `go version -m`; rebuild for the target |
| TLS verification fails | No CA roots | Add `ca-certificates` or embed roots |
| `time: missing Location` | No tzdata | Install tzdata or import `time/tzdata` |
| Requests dropped on deploy | Readiness did not fail before drain, or drain deadline exceeded the grace period | Align probe and grace settings; test `SIGTERM` |
| Process killed after grace period | Shutdown hangs | Bound the drain; find the goroutine or dependency that ignores cancellation |
| OOM kill | Limit below real usage, or unbounded concurrency | Measure heap and in-flight work; set a memory limit and bound concurrency |
| Image unexpectedly large | Build stage copied into runtime, or debug data kept | Multi-stage build; inspect layers |

## 6. Safety

The user builds, runs and deploys. Do not claim a container started, a probe passed, a `SIGTERM` drain completed or a rollout succeeded unless it was executed and observed. When the daemon, registry, cluster or target platform is unavailable, report the blocker and the exact command that could not run.

## Sources

- `go` command documentation: build flags and cross-compilation environment variables. Accessed 2026-12-08. https://go.dev/cmd/go/
- `net/http` package documentation: `Server.Shutdown`, `ErrServerClosed`. Accessed 2026-12-08. https://pkg.go.dev/net/http
- `os/signal` and `context` package documentation: `NotifyContext`, cancellation. Accessed 2026-12-08. https://pkg.go.dev/os/signal
- `runtime/debug` package documentation: `ReadBuildInfo`. Accessed 2026-12-08. https://pkg.go.dev/runtime/debug
- Kubernetes documentation: container lifecycle, probes and termination grace. Accessed 2026-12-08. https://kubernetes.io/docs/concepts/containers/
- Docker documentation: multi-stage builds and non-root users. Accessed 2026-12-08. https://docs.docker.com/
