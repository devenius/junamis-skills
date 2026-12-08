# Go operations sources

## When to load this reference

Load this when checking which official page, release note or platform document supports a build, profiling, container or deployment claim, or when recording the version that makes a flag or feature available.

## Version anchors

| Feature | Minimum version | Primary source |
|---|---|---|
| `-trimpath` | Go 1.13 | Go 1.13 release notes |
| Embedded VCS and build information; `go version -m` | Go 1.18 | Go 1.18 release notes |
| `-pgo` preview; `go build -cover` | Go 1.20 | Go 1.20 release notes |
| `-pgo=auto` default; `log/slog` | Go 1.21 | Go 1.21 release notes |
| `tool` directives | Go 1.24 | Go 1.24 release notes |
| `goroutineleak` profile generally available | Go 1.27 | Go 1.27 release notes |

## Claim-to-source map

| Claim | Source |
|---|---|
| `-trimpath` removes filesystem paths from the binary | Go 1.13 notes; `go` command docs |
| `-buildvcs` controls embedded VCS metadata and defaults to `auto` | `go` command docs; Go 1.18 notes |
| `go version -m` reads embedded module and build information | `go` command docs; Go 1.18 notes |
| `GOTOOLCHAIN=auto` may download and run a newer toolchain | Go Modules Reference; `go` command docs |
| The `go` directive is a minimum requirement since Go 1.21 | Go Modules Reference |
| `GOPROXY`, `GOPRIVATE`, `GONOPROXY`, `GONOSUMDB`, `GOSUMDB` control resolution | Go Modules Reference |
| `go mod verify` checks downloaded modules against `go.sum` | `go` command docs |
| `tool` directives record executable dependencies | Go Modules Reference; Go 1.24 notes |
| CPU, heap, goroutine, block and mutex profiles serve different questions | Profiling Go Programs; `runtime/pprof` docs |
| `net/http/pprof` exposes handlers under `/debug/pprof/` | Profiling Go Programs; `net/http/pprof` docs |
| `goroutineleak` is generally available in Go 1.27 | Go 1.27 notes |
| `log/slog` is the standard structured logging package since Go 1.21 | Go 1.21 notes; `log/slog` docs |
| `Server.Shutdown` stops accepting and waits for active requests | `net/http` docs |
| Kubernetes gives a Pod a default 30-second graceful termination term | Kubernetes Pod Lifecycle |
| Multi-stage builds copy only the artifact into the final image | Docker multi-stage build docs |

## Verification dates

All pages cited by this skill were opened and checked on 2026-12-08. The `go` command documentation reports go1.27.4, published 2026-11-10. The Kubernetes documentation was the current v1.37 page on that date; the Docker multi-stage page was current on that date. Platform defaults can change; re-check the target platform.

## What not to cite

- A Docker or Kubernetes default as universal across platforms and versions.
- A profile, benchmark or image size from another machine as the user's result.
- A build, container start or deployment as verified before it was executed.
- `go-web-*` planned guidance as if it existed.

## Sources

- `go` command documentation, go1.27.4. Accessed 2026-12-08. https://go.dev/cmd/go/
- Go Modules Reference. Accessed 2026-12-08. https://go.dev/ref/mod
- Profiling Go Programs. Accessed 2026-12-08. https://go.dev/blog/pprof
- Go Release History. Accessed 2026-12-08. https://go.dev/doc/devel/release
- Go 1.13 Release Notes: `-trimpath`. Accessed 2026-12-08. https://go.dev/doc/go1.13
- Go 1.18 Release Notes: embedded build information. Accessed 2026-12-08. https://go.dev/doc/go1.18
- Go 1.20 Release Notes: PGO preview and coverage. Accessed 2026-12-08. https://go.dev/doc/go1.20
- Go 1.21 Release Notes: `log/slog`, `-pgo=auto`. Accessed 2026-12-08. https://go.dev/doc/go1.21
- Go 1.24 Release Notes: `tool` directives. Accessed 2026-12-08. https://go.dev/doc/go1.24
- Go 1.27 Release Notes: `goroutineleak` profile. Accessed 2026-12-08. https://go.dev/doc/go1.27
- `net/http`, `os/signal`, `runtime/pprof`, `runtime/metrics`, `runtime/debug` and `log/slog` package documentation. Accessed 2026-12-08. https://pkg.go.dev/
- Kubernetes, Pod Lifecycle: probes and default 30-second termination term. Accessed 2026-12-08. https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/
- Docker, Multi-stage builds. Accessed 2026-12-08. https://docs.docker.com/build/building/multi-stage/
