---
name: go-operations
description: "Use when a Go program must become a reproducible, observable, deployable artifact: builds and cross-compilation, module and proxy policy, static binaries and containers, profiling, metrics/logs/traces, graceful shutdown or deployment verification. Produces a build and runtime contract the user can execute, and never claims a build, profile or deployment ran when it did not."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: go
  category: languages
  kind: capability
---

# Go operations

## Purpose and activation

Turn Go source into an artifact that can be reproduced, inspected, profiled and stopped safely. This capability owns the path from `go build` to a running process: toolchain and module resolution, target platform, binary contents, container runtime, profile and telemetry endpoints, shutdown behaviour, and the deployment checks that prove the artifact works where it will run.

The outcome is a build and runtime contract with exact commands, a named target, a profile or telemetry plan where needed, and a shutdown deadline. The user runs the build, profile and deployment; this skill specifies and reviews them.

Activate for:

- a binary works locally but fails in a container or on another architecture;
- cross-compilation, cgo, static linking or image size is the question;
- module downloads fail in CI, a private module is unreachable, or checksums disagree;
- CPU, memory, goroutine or block behaviour must be measured and explained;
- a service needs structured logs, metrics, traces, health or readiness;
- `SIGTERM` drops in-flight work, the process never exits, or a deploy has no rollback;
- build metadata, version reporting or reproducible builds are required.

This capability is independently usable. `go` is optional context, not a prerequisite.

## When not to use

- **Language semantics, types, generics, errors, slices or strings:** use `go-language`.
- **Concurrency design, leaks, races or cancellation logic:** use `go-concurrency`.
- **HTTP routing, middleware or handler contracts:** use `go-web` / `go-web-*` (planned).
- **Container platform, orchestration, ingress or rollout mechanics:** use `docker`, `kubernetes` or `devops-*`.
- **Pipeline definition, artifact registry policy or environment promotion:** use `devops-*`.
- **Database migrations, backups or query performance:** use `database-*`.
- **A live incident:** stabilise and roll back with `reliability-*` first.
- **A measured optimisation with no operational change:** profile first, then use `performance` / `performance-budgets`; the profiling and optimization children are planned.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Toolchain | `go version`; `GOTOOLCHAIN`; the `go` and `toolchain` directives; builder image and CI toolchain. |
| Module graph | `go.mod` requirements, `replace`, `exclude`, `retract`, `tool`, vendor directory, `go.sum`; `GOPROXY`, `GOPRIVATE`, `GONOPROXY`, `GONOSUMDB`, `GOSUMDB`. |
| Target | `GOOS`, `GOARCH`, cgo on/off, static versus dynamic, CPU features, OS minimum version. |
| Artifact | Binary name and path, version metadata, image base, user, entrypoint, filesystem contents, size budget. |
| Deployment | Platform, replicas, resource limits, termination grace period, readiness and liveness semantics, rollout and rollback. |
| Runtime config | Environment variables, config files, secret injection, required versus optional values, fail-fast behaviour. |
| Observability | Log format and destination, metrics endpoint, trace exporter, health/readiness, profile endpoint and access control. |
| Acceptance | The observable outcome: binary starts in the target image, version is reported, a profile is captured, shutdown completes within the deadline. |

At authoring time (2026-12-08) Go 1.27.4 is the latest stable release and Go 1.26.11 remains supported. Do not assume the builder has either; record the actual toolchain. The `go` directive is a minimum, and `GOTOOLCHAIN=auto` may download a newer toolchain, which changes the build silently.

## Workflow

1. **Name the artifact and target.** "A linux/arm64 static binary in a distroless image, version reported at startup, drains within 20 seconds" is testable. "Make it deployable" is not.
2. **Discover the build environment.** Record toolchain, module graph, target platform, cgo state and the exact CI command.
3. **Make the build reproducible.** Pin the toolchain, commit `go.sum`, use `-trimpath`, decide `-buildvcs`, and put version data in `-ldflags` rather than in generated source.
4. **Cross-compile deliberately.** Enumerate the matrix with `go tool dist list`; set `CGO_ENABLED=0` when a pure-Go static binary is required and no dependency needs cgo. Verify the result with `file` and `go version -m`.
5. **Control module resolution.** Configure `GOPROXY`, `GOPRIVATE`, `GONOPROXY`, `GONOSUMDB` and `GOSUMDB` for the environment; run `go mod verify`; use a vendor directory when the build must not reach the network.
6. **Package the runtime.** Include CA roots, timezone data and any dynamic libraries the binary needs; run as non-root; keep the image minimal but not empty of required data.
7. **Instrument before optimising.** Add structured logs, metrics and health; capture a CPU, heap, goroutine, block or mutex profile only with a question and a controlled method.
8. **Implement graceful shutdown.** Stop accepting, cancel work, drain with a deadline, close dependencies, flush telemetry, exit with the defined code.
9. **Verify where it runs.** Build the real target, start the real image, hit health and a representative request, send `SIGTERM`, and record the result. The user executes; report what was and was not run.

### Decision table

| Question | Choose | Avoid |
|---|---|---|
| Does the binary need cgo? | `CGO_ENABLED=1` only for a dependency that requires it; otherwise `0` | Assuming cgo is free in a scratch image |
| Static or dynamic? | Static pure-Go for a minimal image; dynamic when cgo or the platform requires it | A static binary that silently lacks CA roots |
| Vendor or proxy? | Vendor for hermetic/offline builds; proxy plus checksum DB for normal CI | `GONOSUMDB=*` to make a failure disappear |
| Debug symbols? | Keep a separate debug build; ship stripped only with a symbol store | Stripping the only artifact you will debug |
| Container base? | Distroless or minimal with required data; `scratch` only when fully static and self-contained | A full OS image by reflex |
| PGO? | `-pgo=auto` with a representative `default.pgo` when a measured benefit exists | Enabling PGO with a stale or unrepresentative profile |
| Profile endpoint? | Localhost or authenticated internal endpoint | Public `/debug/pprof` |
| Shutdown deadline? | Shorter than the platform grace period, with a forced exit after it | Waiting indefinitely for a stuck goroutine |

## Correctness, security, performance and operations

**Builds and modules**

- A build is reproducible only when toolchain, module graph, build flags and source are fixed. Record all four.
- `-trimpath` removes local filesystem paths from the binary. `-buildvcs` controls embedded VCS metadata; set it deliberately for reproducible artifacts.
- `-ldflags "-X main.version=..."` is the normal way to inject a version. Do not put secrets in linker flags; they are recoverable from the binary.
- `go.sum` is a supply-chain control. Do not delete it or disable the checksum database to bypass a disagreement; find the cause.
- A `replace` to a local path is a development convenience, not a release configuration. Remove or gate it before building the artifact.
- `go install pkg@version` builds a tool outside the main module; use it for pinned generators rather than an unpinned `go run`.

**Cross-compilation and containers**

- `GOOS`/`GOARCH` select the target; `CGO_ENABLED` decides whether a C toolchain and dynamic libraries are involved. A cross-compiled cgo binary needs a matching cross toolchain.
- Pure-Go static binaries still need CA certificates for TLS, timezone data for `time.LoadLocation`, and a writable temp directory if the program uses one.
- Run as a non-root user, use a read-only root filesystem where possible, and do not include a shell or package manager in a minimal image.
- Pin the base image by digest for reproducibility, and scan the final image with the organisation's tool.
- A container health check is not a substitute for application readiness. Route liveness to process health and readiness to dependency readiness.

**Profiling**

- Ask a question first: CPU-bound, allocation-heavy, blocked, contended or leaking. Choose the profile type to match.
- CPU profiles sample running stacks; heap profiles sample allocations; goroutine, block and mutex profiles show waiting and contention. The official pprof article explains the sampling model.
- `go test -cpuprofile`, `-memprofile`, `-blockprofile` and `-mutexprofile` produce profiles for benchmarks and tests. `runtime/pprof` and `net/http/pprof` cover a running process.
- Go 1.27 adds the generally available `goroutineleak` profile; use it for blocked goroutines, understanding its reachability limits.
- `go tool pprof -http=:0 <binary> <profile>` opens a local UI. Keep the binary and profile from the same build.
- Profiles can contain request data, paths and secrets. Restrict access, collect the minimum, and delete artifacts on a schedule.
- Never expose `/debug/pprof` publicly. Bind it to localhost or an authenticated internal listener.

**Observability**

- Use `log/slog` (Go 1.21+) or the project's logger for structured logs; include request or trace IDs, not raw payloads.
- Expose RED metrics (rate, errors, duration) for request paths and USE metrics (utilisation, saturation, errors) for resources. Choose names with the observability owner.
- `runtime/metrics` exposes scheduler, GC and memory metrics; `runtime/debug.ReadBuildInfo` reports module and build settings at runtime.
- Health endpoints should be cheap and dependency-aware only where the platform expects it. A readiness check that includes an optional dependency turns an outage into a restart loop.

**Graceful shutdown and deployment**

- Use `signal.NotifyContext` (or an equivalent signal handler) to cancel a root context on `SIGTERM`/`SIGINT`.
- For `net/http`, call `Server.Shutdown` with a bounded context; it stops accepting, closes idle connections and waits for active requests. Close other dependencies after it returns.
- Define the exit code. A clean shutdown is zero; a forced deadline exit is non-zero and should be visible to the platform.
- The deployment must have a termination grace period longer than the drain deadline, a readiness probe that fails before the process stops accepting, and a rollback plan.
- Record the deployed version from build metadata, and verify it in the running environment.

Version-dependent advice: `log/slog` is Go 1.21+; `goroutineleak` is Go 1.27+; `-pgo=auto` is the default from Go 1.21; `-buildvcs` embedding dates from Go 1.18. Confirm the installed toolchain before relying on any of them.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Works locally, fails in the image | `exec format error`, missing library, no CA roots, no timezone data | Check `file` and `go version -m`; rebuild for the target; add required data or use a compatible base |
| Module fetch fails only in CI | `GOPROXY`/`GOPRIVATE`/credentials differ | Record the resolved environment; configure the proxy and private patterns; do not disable checksums |
| Checksum mismatch | `go mod verify` or a `SECURITY ERROR` | Find the changed module or proxy; restore `go.sum`; do not delete the check |
| Non-reproducible binary | Different hashes for the same commit | Pin the toolchain, use `-trimpath`, fix flags and build metadata, remove local `replace` |
| Binary too large | Size budget exceeded | Measure with `go tool nm -size` or a binary-size tool; remove unused dependencies; strip only with a symbol plan |
| CPU profile shows no hotspot | Wrong profile type or too short a sample | Choose heap/block/mutex/goroutine; run a representative workload longer; state the method |
| Profile endpoint exposed | Public `/debug/pprof` reachable | Remove the route or bind it to localhost/authenticated internal access; verify from outside |
| Shutdown drops requests | Platform kills before drain completes | Fail readiness first, call `Shutdown` with a deadline shorter than the grace period, then exit |
| Shutdown never exits | A goroutine or dependency ignores cancellation | Bound the drain; cancel; force exit after the deadline; find the leaked dependency |
| Rollout has no rollback | No previous image or migration plan | Record the previous digest and a tested rollback before deploying |

When a builder, cross toolchain, target image or deployment environment is unavailable, stop and report the blocker with the exact command attempted. Never claim a build, profile, container run or deployment passed when it was not executed.

## Verification and completion criteria

```bash
go version
go env GOVERSION GOOS GOARCH CGO_ENABLED GOPROXY GOSUMDB GOPRIVATE
go build -trimpath -o /tmp/app ./cmd/app
go version -m /tmp/app
file /tmp/app
GOOS=linux GOARCH=arm64 CGO_ENABLED=0 go build -trimpath -o /tmp/app-arm64 ./cmd/app
go mod verify
go test ./...
# profiling, when in scope and run by the user
go test ./pkg -run '^$' -bench . -cpuprofile /tmp/cpu.out -memprofile /tmp/mem.out
go tool pprof -http=:0 /tmp/cpu.out
```

Complete when:

- the toolchain, module graph, target platform and exact build command are recorded;
- the artifact builds for the named target and its format, architecture and version metadata are checked;
- module and checksum policy is explicit, and offline or private builds are reproducible;
- required runtime data (CA roots, timezone, libraries) is present in the image;
- the observability plan names logs, metrics, health and any profile endpoint with access control;
- shutdown has a bounded deadline shorter than the platform grace period and a defined exit code;
- the deployment has a readiness check, version verification and a rollback path;
- every check that ran is reported with its result, and unrun checks are labelled.

## Related first-party skills

- `go` — family entry point; load when the toolchain or concern boundary is unresolved.
- `go-language` — language-level decisions inside the program.
- `go-concurrency` — goroutine lifetime, cancellation and race diagnosis.
- `go-web` / `go-web-*` (planned) — HTTP server, handler and middleware contracts.
- `docker` — image construction, multi-stage builds and runtime user.
- `kubernetes` — probes, resource limits, termination grace and rollout.
- `devops` / `devops-deployment` — pipeline, artifact promotion and deployment verification.
- `observability-*` — metrics, traces, logs, SLOs and dashboards.
- `performance` / `performance-budgets` — measurement method and thresholds beyond Go; the profiling, optimization and capacity children are planned.
- `security` / `security-*` — supply chain, image hardening and secret handling.
- `reliability-incident-response` / `reliability-rollback` — live incident and rollback.

## External recommendations

None. The `go` command, Go release notes, pprof documentation and the platform's own runtime documentation are the authorities; no external skill is required or bundled.

## Sources

- `go` command documentation, go1.27.4: build flags (`-trimpath`, `-buildvcs`, `-ldflags`, `-pgo`, `-tags`), `go env`, `go version -m`, `go tool dist`. Accessed 2026-12-08. https://go.dev/cmd/go/
- Go Modules Reference: `go.mod`, proxies, checksums, vendor, `tool` directive. Accessed 2026-12-08. https://go.dev/ref/mod
- Profiling Go Programs: CPU and heap profiles, `go tool pprof`, `net/http/pprof` endpoints. Accessed 2026-12-08. https://go.dev/blog/pprof
- Go 1.27 Release Notes: `goroutineleak` profile, `encoding/json/v2`, toolchain changes. Accessed 2026-12-08. https://go.dev/doc/go1.27
- Go 1.21 Release Notes: `log/slog`, `-pgo=auto`, `slices` and `maps`. Accessed 2026-12-08. https://go.dev/doc/go1.21
- Go 1.20 Release Notes: PGO preview, `go build -cover`, cgo default change. Accessed 2026-12-08. https://go.dev/doc/go1.20
- Go 1.18 Release Notes: embedded VCS/build information and `go version -m`. Accessed 2026-12-08. https://go.dev/doc/go1.18
- Go 1.13 Release Notes: `-trimpath`. Accessed 2026-12-08. https://go.dev/doc/go1.13
- `runtime/pprof`, `net/http/pprof`, `log/slog`, `runtime/metrics` and `runtime/debug` package documentation. Accessed 2026-12-08. https://pkg.go.dev/
- Go Release History: Go 1.27.4 and Go 1.26.11 released 2026-11-10. Accessed 2026-12-08. https://go.dev/doc/devel/release

## Reference map

| File | Load when |
|---|---|
| [Builds and modules](references/builds-and-modules.md) | Making a build reproducible, cross-compiling, choosing cgo, or diagnosing module/proxy resolution |
| [Profiling and observability](references/profiling-and-observability.md) | Choosing a profile type, designing metrics/logs/traces, or securing a profile endpoint |
| [Containers and shutdown](references/containers-and-shutdown.md) | Packaging the binary, running as non-root, adding probes, draining on SIGTERM and verifying a deployment |
| [Sources](references/sources.md) | Checking which page, version or release note supports an operations claim |
