---
name: go-web-operations
description: "Use when operating a Go HTTP service rather than changing its business logic: http.Server timeouts, graceful shutdown and cancellation, structured logs, metrics and traces, health versus readiness endpoints, pprof exposure boundaries, container images, configuration and secrets, deployment and rollback. Keeps handler design in go-web-api and SQL policy in go-web-data."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: go-web
  category: backend
  kind: capability
---

# Go web operations

## Purpose and activation

Own the running service: `http.Server` timeouts, shutdown and cancellation, observability, health and readiness, profiling boundaries, configuration, containerisation, deployment and rollback.

The observable outcome is a process that starts with validated configuration, rejects slow and oversized traffic within budget, reports its state honestly, exposes diagnostics only where authorised, drains cleanly on a deploy signal, and can be rolled back without guessing.

Activate when:

- the server has no timeouts, drops requests during deploys, or logs context-canceled errors as faults;
- health and readiness endpoints are missing, conflated or cause restart storms;
- `/debug/pprof` is exposed, or profiling is needed without exposing it publicly;
- logs, metrics or traces cannot answer "which request, how slow, how many errors?";
- configuration is scattered across `os.Getenv` calls or secrets are committed;
- a container image, Kubernetes manifest or rollout strategy is being reviewed;
- a release needs a rollback plan or a post-deploy check.

## When not to use

- **Handlers, middleware order, decoding, status mapping or route patterns:** use `go-web-api`.
- **SQL, pooling, transactions or migrations:** use `go-web-data`.
- **Language semantics, generics or version gating:** use `go-language`.
- **Goroutine lifetime, worker pools or races outside the server lifecycle:** use `go-concurrency`.
- **Build, module, binary or cross-compilation mechanics:** use `go-operations`.
- **Pipeline, image and orchestration mechanics in depth:** use `devops-deployment`, `docker` or `kubernetes`.
- **Metrics, logs, traces and SLO design in depth:** use `observability-logging`.
- **Incident response or rollback execution:** use `reliability-incident-response` and `reliability-rollback`.
- **A broad mixed Go service task:** start with `go-web`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Toolchain | `go version`; `go.mod` `go` directive; build tags; `CGO_ENABLED`. |
| HTTP stack | `net/http`, Chi, Gin or Echo version; `http.Server` fields; listener ownership. |
| Lifecycle | Signal handling, readiness flip, `Shutdown` deadline, orchestrator grace period, exit codes. |
| Observability | Logger (`log/slog` or other), fields, request ID; metrics backend; tracing exporter; retention. |
| Health | Liveness and readiness routes, dependency checks, status codes, timing. |
| Profiling | Whether `net/http/pprof` is imported, where it is mounted, who can reach it. |
| Configuration | Sources (env, file, flag), validation, defaults, secret injection. |
| Packaging | Dockerfile or buildpack, base image, user, binary flags, CA roots, timezone data. |
| Deployment | Platform, replicas, probes, resource limits, rollout strategy, rollback command. |
| Acceptance | A drain test, a slow-client test, a probe test, a profile access test and a rollback rehearsal. |

Version facts (checked 2026-12-08): Go 1.27.4 is the latest stable release and Go 1.26.11 is the other supported line. `net/http` documentation for go1.27.4 was current. Confirm the project's versions before naming an API.

## Workflow

1. **Discover the lifecycle.** Read `main.go`, the server construction and the deployment manifest; record grace periods, probes and signal handling.
2. **Baseline the failure.** Reproduce with a slow client, a deploy under load, a failed dependency or a probe transition. Capture logs, metrics and goroutine state.
3. **Separate the concerns.** Timeout is not shutdown; health is not readiness; a metric is not a trace. Name which one the evidence implicates.
4. **Apply the smallest operational change.** One timeout, one probe, one metric, one profile boundary at a time, each with a test or a manifest diff.
5. **Verify under realistic conditions.** Slow-client test, in-flight shutdown test, probe failure test, pprof access test, container start test.
6. **Plan the rollout.** State the deploy order, the observation window, the success signals and the exact rollback.
7. **Report.** State what changed, the evidence, what remains unverified and who must approve the production step.

## Correctness, security and operations

- **Timeouts are explicit.** In `http.Server`, zero or negative `ReadTimeout` and `WriteTimeout` mean no timeout; `ReadHeaderTimeout` and `IdleTimeout` fall back to `ReadTimeout` when zero. `MaxHeaderBytes` defaults to 1 MB. Choose values from measured payload and upstream latency and record them.
- **Shutdown is ordered.** Stop accepting, flip readiness false, `Shutdown(ctx)` with a deadline below the orchestrator grace period, then close the pool and flush telemetry. `Shutdown` waits for active connections to become idle, does not wait for hijacked connections, and returns the context error on expiry. `http.ErrServerClosed` is normal.
- **Cancellation is a request property.** `Request.Context()` is cancelled on client disconnect; handlers and queries must honour it. Logging cancellation as 500 creates false alarms.
- **Liveness and readiness answer different questions.** Liveness: is the process able to make progress (restart if not)? Readiness: should traffic be sent now (remove from endpoints if not)? A deep dependency check in liveness causes restart storms during a database blip.
- **pprof is privileged.** `net/http/pprof` registers handlers under `/debug/pprof/` on `DefaultServeMux`; as of Go 1.22 the paths require GET. Profiles can reveal heap contents, goroutines, command line and traces. Never expose it on a public listener. Use a separate localhost or Unix-socket listener, or an authenticated internal route, and restrict who can reach it.
- **Logs are data.** Structured fields, request ID, status, latency, route template (not raw path with IDs), and no bodies, tokens, cookies or PII by default.
- **Metrics need labels with bounded cardinality.** Do not use user IDs or raw paths as labels.
- **Configuration is validated at startup.** Fail fast on missing or malformed values; log the effective non-secret configuration once.
- **Secrets never live in the image or the repository.** Inject at runtime; do not print them.
- **Containers are minimal and explicit.** Pin the base image, run as non-root, set a read-only filesystem where feasible, handle `SIGTERM`, and ensure CA roots and timezone data if needed. Record the Go version used to build.
- **Rollouts must be reversible.** Know the previous image digest, the migration compatibility, and whether rollback needs a data change. Roll back before attempting a forward fix during an incident.

### Probe contract

| Endpoint | Question | Checks | Must not |
|---|---|---|---|
| `/healthz` (liveness) | Can this process make progress? | Event loop, deadlock detection, essential local state | Query the database or a remote dependency |
| `/readyz` (readiness) | Should traffic be sent now? | Dependency reachability with a short timeout, warm caches, draining flag | Block for a long retry |
| `/startupz` (startup, optional) | Has initialisation finished? | Migrations or cache warm-up completed | Stay true forever if startup can fail later |

Rules: return a small JSON or text body, set an explicit status code, bound every check with a timeout, never include secrets or connection strings, and log a probe transition once rather than on every poll.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| No server timeouts | Slow-client test; connection growth | Set read-header/read/write/idle timeouts |
| Requests dropped on deploy | 502s during rollout | Readiness drain, `Shutdown(ctx)`, grace period longer than drain |
| Restart loop on dependency blip | Liveness fails while the process is healthy | Lightweight liveness; dependency check in readiness only |
| Traffic sent before ready | 5xx spike after pod start | Readiness gate; startup probe |
| pprof public | External scan or route review | Remove from the public mux; internal listener; rotate anything exposed |
| Metric cardinality explosion | Series count and memory | Bound labels; route template; drop high-cardinality fields |
| Context-canceled logged as 500 | Abort logs | Classify cancellation separately |
| Config error at 3 a.m. | Startup crash loop | Validate at startup with a clear message; keep the previous revision |
| Image works locally, fails in cluster | Missing CA roots, timezone, non-root permission | Inspect the container filesystem and user; test the real image |
| Rollback impossible | Previous digest or schema incompatible | Rehearse rollback; use expand/contract migrations |

Report blocked work with the command, output and missing environment. Never claim a deploy, probe transition, profile collection or rollback succeeded when it was not executed.

## Verification and completion criteria

```bash
go version
go build ./...
go test ./... -race
docker build -t app:local .
docker run --rm -p 8080:8080 app:local          # when Docker is available
curl -sS localhost:8080/healthz
curl -sS localhost:8080/readyz
```

Operational evidence:

- slow-client test against `ReadHeaderTimeout`;
- shutdown test with an in-flight request and the orchestrator grace period;
- readiness flips false before the process exits;
- pprof reachable only on the intended listener (curl from outside must fail);
- a metric and a log line for one request, correlated by request ID;
- container starts as the intended user with the intended config;
- a documented rollback command and, where possible, a rehearsal.

Complete when the lifecycle, probes, observability, profile boundary, configuration and rollout are each evidenced or explicitly marked unverified, and the rollback is written down.

## Related first-party skills

- `go-web` - family entry for a broad task.
- `go-web-api` - handler chain, middleware, timeouts and shutdown code.
- `go-web-data` - pool and migration concerns behind the service.
- `go-operations` - Go builds, binaries, containers and profiling mechanics.
- `observability-logging` - logs, metrics, traces and SLOs.
- `devops-deployment`, `docker`, `kubernetes` - pipeline, image and rollout mechanics.
- `reliability-incident-response`, `reliability-rollback` - incident and rollback execution.
- `security-secrets` - secret handling; `authentication-authorization` for access to diagnostic endpoints.
- `go`, `go-language`, `go-concurrency` - language and concurrency questions.

## External recommendations

None. `catalog/external-skills.yaml` was consulted on 2026-12-08 and contains no verified entry that applies to Go web operations.

## Sources

- Go Release History: Go 1.27.4 (2026-11-10), Go 1.26.11 (2026-11-10), support policy. Accessed 2026-12-08. https://go.dev/doc/devel/release
- `net/http` documentation, go1.27.4 (published 2026-11-10): `Server` timeouts, `Shutdown`, `RegisterOnShutdown`, `MaxHeaderBytes`, `Request.Context`. https://pkg.go.dev/net/http
- `net/http/pprof` documentation, go1.27.4: registered paths, GET requirement since Go 1.22, available profiles and parameters. https://pkg.go.dev/net/http/pprof
- Go 1.22 Release Notes: pprof GET requirement and `ServeMux` patterns. https://go.dev/doc/go1.22
- Go blog, "Routing Enhancements for Go 1.22" (2024-02-13). https://go.dev/blog/routing-enhancements
- `database/sql` documentation, go1.27.4: pool close and stats. https://pkg.go.dev/database/sql

## Reference map

| File | Load when |
|---|---|
| [Server lifecycle](references/server-lifecycle.md) | Setting timeouts, wiring signals, draining or tuning probes |
| [Observability and health](references/observability-and-health.md) | Designing logs, metrics, traces, liveness and readiness |
| [Profiling and deployment](references/profiling-and-deployment.md) | Exposing pprof safely, building the image, rolling out or rolling back |
| [Failure modes](references/failure-modes.md) | Diagnosing dropped requests, restart loops, bad probes or leaked diagnostics |
| [Sources](references/sources.md) | Checking which documentation or version supports a claim |
