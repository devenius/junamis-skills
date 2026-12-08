# Profiling and deployment

Load this when pprof must be available safely, or when building, rolling out or rolling back a Go service.

## pprof

Verified against `net/http/pprof` for go1.27.4 (opened 2026-12-08):

- Importing `net/http/pprof` registers handlers under `/debug/pprof/` on `DefaultServeMux`.
- As of Go 1.22, the paths must be requested with GET.
- Available: the `runtime/pprof` profiles (heap, goroutine, allocs, block, mutex, threadcreate, CPU) plus cmdline, symbol and trace.
- Parameters: `debug=N` (0 binary, >0 text), `gc=1` for heap, `seconds=N` for deltas or CPU/trace duration.
- `go tool pprof http://localhost:6060/debug/pprof/heap` and `go tool trace` consume the output.

Safe exposure:

```go
// separate internal listener, never the public mux
go func() {
	_ = http.ListenAndServe("127.0.0.1:6060", nil)
}()
```

- Bind to localhost or a Unix socket, or put it behind authenticated internal access.
- Never mount it on the public listener or the same mux that serves users.
- Profiles can contain heap contents, goroutine stacks, command-line arguments and traces. Treat them as sensitive; restrict, retain briefly and delete after analysis.
- In containers, use `kubectl port-forward` or an exec/sidecar path rather than publishing the port.
- CPU profile: `?seconds=30` (default 30). Trace: `?seconds=5` (default 1). Heap: add `gc=1` for a fresh collection.
- For a one-off, `go tool pprof -http=:0 <binary> <profile>` locally.

## Container

```dockerfile
FROM golang:1.27 AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/app ./cmd/app

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /out/app /app
USER nonroot:nonroot
ENTRYPOINT ["/app"]
```

Illustrative, not a prescription. Rules:

- Pin base images by tag or digest and record the Go version.
- Build static where valid; otherwise include the runtime libraries.
- Run as non-root; set a read-only root filesystem where feasible.
- Include CA roots and timezone data if the app needs them.
- Handle `SIGTERM`; do not use `sh -c` as PID 1 unless it forwards signals.
- Do not bake secrets into layers or environment defaults.
- Record binary version metadata (`go version -m`).

## Deployment

1. Build and test the exact image digest.
2. Run the migration job separately with a single writer.
3. Roll out with a readiness gate and a surge/unavailable policy sized to capacity.
4. Watch error rate, latency, saturation and probe transitions for a defined window.
5. Confirm the new pods serve and the old pods drain.
6. Record the previous digest and the migration compatibility.

## Rollback

- Know the exact command and previous digest before deploying.
- Prefer a rollback that does not need a schema change. If the migration was destructive, rollback may be unsafe: decide before deploying.
- Expand/contract migrations keep old and new binaries compatible.
- During an incident, roll back first and investigate after, unless evidence says otherwise.
- Rehearse at least once in a non-production environment.

## Post-deploy checks

```bash
kubectl rollout status deploy/app
kubectl get pods -l app=app
curl -sS https://service/readyz
# dashboard: error rate, p95 latency, restarts, saturation
```
