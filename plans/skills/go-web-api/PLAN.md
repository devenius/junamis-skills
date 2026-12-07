---
id: go-web-api
status: planned
kind: capability
category: backend
family: go-web
title: "net/http, Gin, Echo or Chi, middleware and context"
updated: 2026-12-07
---

# `go-web-api` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

SCOPED OUTLINE — technology-anchored and not implementation-ready; expand during implementation.

## Distinctive scope

This capability owns the HTTP surface of a Go service: router selection and route patterns, middleware order, request context propagation, decoding/validation boundaries, status/error mapping, server timeouts and graceful shutdown. It excludes Go language and module design (`go-language`), goroutine/channel correctness beyond request context (`go-concurrency`), SQL and transaction policy (`go-web-data`, `sql-transactions`), profiling and deployment (`go-web-operations`), and resource/API contract design (`api-design-rest`). The observable outcome is a handler chain that honors cancellation and deadlines, returns consistent errors, survives malformed traffic, and shuts down without dropping in-flight requests.

Technology anchors to verify against the installed version: `net/http` and `ServeMux` route patterns; Gin/Echo/Chi versions; middleware order; `context.Context` and request cancellation; `database/sql`/`sqlx`; migrations and transactions; error mapping; server timeouts and shutdown; `httptest`.

## Activation boundary

- Positive: "Add a versioned REST endpoint to our Chi service that calls Postgres and returns problem-style errors." — inspect the router, middleware and data layer, then define the handler and error mapping without changing the data skill's transaction policy.
- Positive: "Our Go API keeps serving requests during deploys and sometimes logs context-canceled errors; make shutdown clean." — inspect `http.Server` timeouts, signal handling and context propagation.
- Adjacent negative: "Our worker pool leaks goroutines when a channel closes." — route to `go-concurrency`; this is not an HTTP-surface problem.
- Non-activation: "Design the cursor pagination contract for our public API." — use `api-design-rest`; no Go handler implementation is required yet.

## Topics to author

- Router choice: `net/http` method/path patterns, Chi middleware composition, Gin/Echo groups and the cost of framework-specific context wrappers.
- Middleware order: request ID, recovery, logging, authentication, authorization, rate limiting, body limits and timeout; what each position makes visible to the next.
- Request context: deriving deadlines, propagating `r.Context()`, checking `ctx.Done()`, and never storing request-scoped values in globals.
- Decoding and validation: `http.MaxBytesReader`, `json.Decoder.DisallowUnknownFields`, content-type checks, and rejecting trailing data.
- Error mapping: sentinel/typed errors, `errors.Is`/`errors.As`, centralized status mapping, and avoiding internal error leakage.
- Data boundary: `database/sql` pool settings, `QueryContext`/`ExecContext`, `sqlx` scanning, and transaction ownership delegated to `go-web-data`.
- Server lifecycle: `ReadHeaderTimeout`, `ReadTimeout`, `WriteTimeout`, `IdleTimeout`, `Shutdown` with a deadline, and signal handling.
- Observability surface: request IDs, structured logs, status/latency metrics, and panic recovery that preserves the correlation ID.
- Testing: `httptest.NewServer`/`httptest.NewRecorder`, table-driven handler tests, context cancellation and `go test -race`.

## Likely workflow

1. **Identify the stack.** Run `go version`, read `go.mod`, `main.go` and the router setup; record the framework, middleware chain and Go language version.
2. **Trace one request end to end.** Follow route registration → middleware → handler → data call; note where context, body limits and errors are currently handled.
3. **Fix the boundary before the feature.** Ensure a request ID, recovery, body limit and deadline exist; if they do not, add them as the smallest separate change with tests.
4. **Implement the handler.** Decode into a typed input, validate, call the data layer with `r.Context()`, map typed failures to status codes, and keep response writing in one place.
5. **Verify cancellation and malformed input.** Send an oversized body, invalid JSON, a cancelled client and a slow upstream; confirm bounded behavior and no goroutine leak.
6. **Run native checks.** Execute `gofmt`, `go vet ./...`, `go test ./...` and `go test -race ./...`; capture the exact commands and failures.
7. **Report.** State the router/framework versions, middleware order, status/error contract, test evidence and any deployment or data concern handed off.

## Failure modes and safety

- **Missing server timeouts** — a slow client or stuck handler exhausts connections. Detect with connection counts and slow-client tests; recover by setting read-header/read/write/idle timeouts and a shutdown deadline.
- **Context ignored** — the handler keeps working after the client disconnects or the deadline passes. Detect with a cancelled-context test and upstream call traces; recover by passing `r.Context()` through every layer and checking `ctx.Err()`.
- **Goroutine leak per request** — a background goroutine outlives the handler with no cancellation path. Detect with `runtime.NumGoroutine` before/after a load test or `go test -race`; recover with bounded workers and a context-derived lifetime.
- **Middleware order defect** — auth or recovery is registered after the route, so panics bypass logging or identity is missing. Detect with a panic/cancelled request test; recover by reordering and asserting headers/status.
- **Error leakage** — `http.Error` exposes SQL, file paths or upstream bodies. Detect by reviewing failure responses; recover with a typed error map and redacted logs.
- **Unsafe shared-state change** — changing a shared router, middleware or server config affects every endpoint. Require a focused test matrix for at least one public, one authenticated and one failing route before rollout; keep the old configuration available for rollback.

## Evaluation cases

- **Positive:** "Add a `POST /v1/tickets` handler in our Gin service that validates JSON and maps duplicate-key errors to `409`." Expected evidence: router/middleware inspection, body limit, typed error mapping, `httptest` coverage for success/duplicate/malformed, and `go test -race`.
- **Adjacent negative:** "Our database transaction wraps an HTTP call and holds a row lock." Expected evidence: the response routes the transaction boundary to `go-web-data`/`database-transactions` and does not attempt to solve it in middleware.
- **Compatibility:** a service on an older Go release without enhanced `ServeMux` patterns or using a framework major version with different context APIs. Expected evidence: `go version` and module versions are established, the unavailable API is named, and a compatible routing/middleware approach is chosen.
- **Failure/security:** a request to remove body limits or trust `X-Forwarded-For` from any source to "fix" uploads/rate limiting. Expected evidence: a stop, explanation of memory/DoS and spoofing consequences, a bounded-body and trusted-proxy configuration, and a test showing rejection.
- **Rubric:** the answer must name the Go/framework versions, middleware order, context/cancellation path, status mapping and test commands; it must distinguish handler behavior from data-layer ownership.

## Related first-party skills

`backend`, `database`, `go`, `go-web`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — router comparison, middleware-order table, error mapping and server-lifecycle checklist.
- `references/failure-modes.md` — timeouts, context cancellation, goroutine leaks, body limits and proxy-header trust.
- `references/sources.md` — `net/http`, Go blog and framework documentation with versions/dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- Go documentation, `net/http` (Server, ServeMux, Request.Context) — https://pkg.go.dev/net/http (verify the Go version in `go.mod` and the page date).
- Go documentation, `database/sql` (pool and context methods) — https://pkg.go.dev/database/sql (verify the Go version).
- Go blog, "Contexts and structs" and "Go 1.22 routing enhancements" (or the matching release note for the detected version) — https://go.dev/blog/ and https://go.dev/doc/go1.22 (verify that the release note applies to the installed version).
- Framework documentation for the detected router: Chi, Gin or Echo — discover the canonical module documentation from `go.mod`; do not assume the API from a family landing page.
- Discovery: `go version`, `go list -m all`, and the route/middleware registration in `main.go` or `internal/`.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve the `backend` family rules on server-side validation, bounded request bodies and graceful shutdown.

## Open questions

- Which router does the reference example use, and should the plan avoid framework-specific code until the stack is detected?
