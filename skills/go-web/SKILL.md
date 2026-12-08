---
name: go-web
description: "Use when a Go HTTP service task is broad, mixed or not yet classified: building or reviewing an HTTP API, choosing between the standard library ServeMux and Chi, Gin or Echo, deciding project layout, or separating routing, data-access and operational concerns. Family entry point that discovers the toolchain and stack, applies cross-cutting Go HTTP rules, and routes to go-web-api, go-web-data or go-web-operations without loading all three."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: go-web
  category: backend
  kind: framework
---

# Go web services

## Purpose and activation

Build and review Go HTTP services so that the router, request lifecycle, data access and operational surface are chosen from evidence rather than habit. This family owns the connections that are usually learned separately: `net/http` semantics, the middleware chain, `context.Context` propagation, the SQL boundary, server timeouts, shutdown, health checks and profiling.

The outcome is a scoped decision or change that names the Go version, the HTTP stack and its version, the selected child capability, and the command that will prove it. Version-dependent claims are gated on discovery, never on memory of a default.

Activate when:

- the task says "Go API", "Go service" or "Go web app" without naming routing, data or operations;
- several concerns interact, for example a handler that leaks a database row while ignoring cancellation;
- the stack is unknown and the choice between `net/http` and a router is part of the question;
- a review must separate handler behaviour from transaction policy or deployment behaviour;
- a failing request path could belong to the language, concurrency, data layer or server lifecycle.

Deactivate once the task resolves to one concern; load that capability directly instead of carrying the family.

## When not to use

- **Language semantics, interfaces, generics, error values or version gating:** use `go-language`.
- **Goroutines, channels, `select`, `sync`, leaks or races outside the request path:** use `go-concurrency`.
- **Builds, modules, binaries, containers, profiling mechanics or deployment:** use `go-operations`, `devops-deployment`, `docker` or `kubernetes`.
- **Routing, middleware order, decoding, status mapping or graceful shutdown details:** use `go-web-api`.
- **SQL queries, pooling, transactions, migrations or repository errors:** use `go-web-data`; for schema and transaction theory also `database` and `database-transactions`.
- **Health, readiness, pprof boundaries, configuration or rollout:** use `go-web-operations`.
- **The API contract itself (resources, pagination, versioning scheme):** use `api-design-rest`.
- **Authentication protocol or authorization model:** use `authentication-authorization`.
- **A live incident:** stabilise and roll back with `reliability-incident-response` and `reliability-rollback` first.

## Project discovery

Record evidence before recommending anything. Every later claim inherits these facts.

| Area | Evidence to collect |
|---|---|
| Toolchain | `go version`; `go env GOVERSION GOOS GOARCH CGO_ENABLED GOMOD GOWORK GOFLAGS`. |
| Module | `go.mod` `module`, `go`, `toolchain`, `require`, `replace`; `go.sum`; vendoring. |
| HTTP stack | `net/http` only, or `github.com/go-chi/chi/v5`, `github.com/gin-gonic/gin`, `github.com/labstack/echo/v4`; exact version from `go.mod`/`go list -m`. |
| Routing | `ServeMux` patterns, route groups, method matching, wildcards, trailing-slash behaviour, 404/405 handling. |
| Middleware | Registration order, request ID, recovery, logging, auth, body limits, timeout, CORS. |
| Context | Where `r.Context()` is passed, where it is dropped, whether handlers check `ctx.Done()`. |
| Data | Driver and version (`pgx`, `lib/pq`, `mysql`, `sqlite`), `*sql.DB` settings, repository boundary, migrations. |
| Server | `http.Server` fields, listener ownership, signal handling, `Shutdown` deadline, health endpoints. |
| Layout | Root package versus `cmd/`, `internal/`; handler, service and repository packages; generated code. |
| Acceptance | The observable guarantee: a failing test, a handler contract, a shutdown that drains, a bounded body. |

Version facts to verify, not assume (checked 2026-12-08): Go 1.27.5 is the latest stable release and Go 1.26.11 is the other supported line; each major is supported until two newer majors exist. `net/http.ServeMux` gained method and wildcard patterns in Go 1.22. Do not assume the project uses either the newest toolchain or the newest router.

## Workflow

1. **Restate the outcome.** One or two sentences: what must be true for the caller or operator and how it will be observed. "POST /v1/tickets returns 201, 409 on a duplicate and 422 on malformed JSON" is an outcome.
2. **Discover and baseline.** Fill the table above, then run the project's own `go build ./...`, `go test ./...` and `go vet ./...` before editing. Record failures as the starting state.
3. **Classify the concern.** Use the selection table below. A mixed request is normal at family level; name each class and its owner.
4. **Select the narrowest capability.** Load one child unless the evidence genuinely spans two. Do not load all three because the repository is written in Go.
5. **Bound the change.** Apply the smallest change that satisfies the outcome. Keep handler, data and operations changes separate so each can be verified.
6. **Verify at the real edge.** Exercise the route through `httptest`, add `-race` for concurrent work, test shutdown with an in-flight request, and inspect pool statistics when data access changed.
7. **Report.** State the toolchain, stack and versions, the selected child, the evidence produced, and what remains unverified.

### Concern selection

| Concern | Primary owner | Typical deliverable |
|---|---|---|
| Route patterns, middleware order, decoding, validation, status/error contract, server timeouts, shutdown | `go-web-api` | Handler chain with tests for success, malformed input, cancellation and panic recovery |
| Pool settings, context-aware queries, row lifecycle, transactions, migrations, driver-error mapping | `go-web-data` | Repository with typed errors, transaction boundary and migration review |
| Health/readiness, metrics, logs, tracing, pprof exposure, configuration, container and rollout | `go-web-operations` | Operational endpoints, timeouts, profile boundary and deployment plan |
| Language-version gating, type or error design, generics | `go-language` | Simpler construct and a version-compatible test |
| Goroutine lifetime, leak, race, worker pool | `go-concurrency` | Owned lifetime, bounded work and a race/leak test |
| Build, module, binary or container mechanics | `go-operations` | Reproducible build or artifact diagnosis |
| Resource, status and versioning contract | `api-design-rest` | Contract decision the Go handlers enforce |
| Transaction or schema theory | `database`, `database-transactions` | Data-layer decision; keep the Go seam thin |

If a child or cross-domain skill is unavailable, apply this family's rules and the closest reference, state which specialist guidance is missing, and do not present the fallback as equivalent.

## Correctness, security and operations

- **One owner per concern.** The family does not restate its children. If a routing detail belongs to `go-web-api`, name it and hand off rather than duplicating a partial rule.
- **Context is the request's lifetime.** `Request.Context()` is cancelled when the client disconnects; pass it through handlers, services and `...Context` database calls. Do not store a request context in a struct or a global.
- **Bound untrusted input.** Use `http.MaxBytesReader` or `MaxBytesHandler` for bodies, reject unknown JSON fields deliberately, check content type, and never echo an internal error to the client.
- **Timeouts are configuration, not defaults.** In `http.Server`, zero or negative `ReadTimeout` and `WriteTimeout` mean no timeout; `ReadHeaderTimeout` and `IdleTimeout` fall back to `ReadTimeout` when zero. Set them explicitly from measured needs.
- **Shutdown is an order of operations.** Stop accepting, drain in-flight requests with `Shutdown(ctx)`, then close the database pool and flush telemetry. `Shutdown` does not wait for hijacked connections.
- **The database handle is a pool.** `*sql.DB` is safe for concurrent use; unbounded open connections and a tiny idle pool are both production hazards.
- **Profiling is a privileged endpoint.** `net/http/pprof` exposes heap, goroutine, CPU and trace data; never mount it on a public listener. Profiles can contain request data and secrets.
- **Health is not readiness.** Liveness answers "restart me?"; readiness answers "send me traffic?". A deep dependency check in liveness causes restart storms.
- **Version-dependent advice.** `ServeMux` method/wildcard patterns require Go 1.22+; `GODEBUG=httpmuxgo121=1` restores old matching. Router context wrappers and middleware APIs differ by major version. Confirm both the Go version and the router version before naming an API.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Stack assumed instead of discovered | Advice names an API the module does not import | Read `go.mod`; confirm with `go list -m all`; cite the version |
| Old Go, new pattern | Route silently never matches or braces are literal | Check `go version` and the `go` directive; use a compatible pattern or router; never lower the directive silently |
| Context dropped in a layer | Work continues after client disconnect; cancelled errors logged as 500s | Trace `r.Context()` end to end; check `ctx.Err()`; classify cancellation separately |
| Missing server timeouts | Slow clients exhaust connections | Set read-header, read, write and idle timeouts; add a shutdown deadline |
| Body unbounded | Memory grows with upload size | `MaxBytesReader`; return 413 via `*http.MaxBytesError` |
| Pool exhaustion | Requests wait on connections; `DBStats.WaitCount` rises | Bound open/idle connections, close rows, shorten transactions |
| Shutdown drops requests | 502s during deploy; in-flight handlers killed | `Shutdown(ctx)` before exit; test with an in-flight request |
| Unverified claim | No command output or test evidence | Report `unverified` and the exact next command |

Report blocked work with the command attempted, its output and the missing toolchain, dependency or environment. Never claim a build, test, race run, profile or rollout passed when it was not executed.

## Verification and completion criteria

Use the project's commands, not substitutes. Distinguish **passed**, **failed** and **not run**.

```bash
go version
go list -m all
go build ./...
go test ./...
go vet ./...
gofmt -l .
go test -race ./...          # concurrent request paths
curl -sS -o /dev/null -w '%{http_code}\n' localhost:8080/healthz   # when a server can run
```

Complete when:

- the Go version, module path, HTTP stack and router version are recorded;
- the concern is classified and the selected child or cross-domain skill is justified;
- the change has tests for the happy path, malformed input and at least one failure path;
- cancellation and shutdown have been exercised, or the missing environment is named;
- the database pool and transaction boundary are unchanged unless `go-web-data` was selected;
- no unrun check is reported as passed, and remaining risk plus the next check are listed.

## Related first-party skills

Children are ready and independently selectable; never require all of them.

- `go-web-api` - handlers, middleware, routing, decoding, errors, timeouts and graceful shutdown.
- `go-web-data` - `database/sql`, pooling, transactions, migrations, repository layering and driver errors.
- `go-web-operations` - observability, health/readiness, pprof boundaries, containers, configuration and rollout.
- `go` - family entry for language, concurrency and build concerns; `go-language`, `go-concurrency`, `go-operations` when those dominate.
- `backend` - generic request lifecycle, validation, resilience and background work around the Go service.
- `api-design-rest` - resource, status, pagination and versioning contract that the handlers enforce.
- `database`, `database-transactions` - schema, query and isolation decisions behind the repository.
- `testing` - test strategy and integration topology beyond `go test`.
- `observability-logging` - logs, metrics, traces and SLOs for the running service.
- `devops-deployment`, `docker`, `kubernetes` - pipeline, image and rollout mechanics.
- `authentication-authorization`, `security-secrets` - identity, access control and secret handling.
- `reliability-incident-response`, `reliability-rollback` - live incidents and rollback.

Load only what the task needs. Family and parent links are advisory, not transitive dependencies.

## External recommendations

None. `catalog/external-skills.yaml` was consulted on 2026-12-08 and contains no verified entry that applies to Go web services. The Go documentation, release notes and the detected router's own documentation are the authorities; no external skill is bundled or silently applied.

## Sources

- Go Release History: Go 1.27.5 released 2026-12-04, Go 1.26.11 released 2026-11-10, support policy. Accessed 2026-12-08. https://go.dev/doc/devel/release
- Go 1.22 Release Notes: enhanced `ServeMux` routing patterns, `Request.PathValue`, `GODEBUG=httpmuxgo121`. Accessed 2026-12-08. https://go.dev/doc/go1.22
- Go blog, "Routing Enhancements for Go 1.22" (Jonathan Amsterdam, 13 February 2024): method matching, wildcards, precedence and conflicts. https://go.dev/blog/routing-enhancements
- `net/http` documentation, go1.27.5 (published 2026-12-04): `Server` timeouts, `Shutdown`, `MaxBytesReader`. Accessed 2026-12-08. https://pkg.go.dev/net/http
- `database/sql` documentation, go1.27.5 (published 2026-12-04): pool settings, `BeginTx`, `ErrNoRows`, `DBStats`. Accessed 2026-12-08. https://pkg.go.dev/database/sql
- Chi v5 latest module version v5.5.0 (2026-10-14) via https://proxy.golang.org/github.com/go-chi/chi/v5/@latest, checked 2026-12-08.
- Gin latest module version v1.12.0 (2026-02-28) via https://proxy.golang.org/github.com/gin-gonic/gin/@latest, checked 2026-12-08.
- Echo v4 latest module version v4.16.6 (2026-11-20) via https://proxy.golang.org/github.com/labstack/echo/v4/@latest, checked 2026-12-08.

## Reference map

| File | Load when |
|---|---|
| [Selection](references/selection.md) | Choosing between the three children and the cross-domain skills for a mixed task |
| [Standard library and routers](references/stdlib-routing.md) | Deciding between `ServeMux` and Chi/Gin/Echo, or checking version-dependent routing behaviour |
| [Service layout](references/service-layout.md) | Choosing package boundaries and tracing a request through handler, service and repository |
| [Failure modes](references/failure-modes.md) | Diagnosing a stack, context, timeout, pool or shutdown problem |
| [Sources](references/sources.md) | Checking which page or module version supports a claim, or recording discovery evidence |
