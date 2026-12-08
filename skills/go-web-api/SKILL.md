---
name: go-web-api
description: "Use when working on the HTTP surface of a Go service: handler and route design, middleware order, request decoding and validation, JSON contracts, status and error mapping, API versioning, server timeouts or graceful shutdown. Applies to net/http ServeMux and to Chi, Gin or Echo, and keeps data-layer transaction policy in go-web-data and deployment in go-web-operations."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: go-web
  category: backend
  kind: capability
---

# Go HTTP API surface

## Purpose and activation

Own the request path of a Go service: router selection and route patterns, middleware order, `context.Context` propagation, decoding and validation boundaries, status and error mapping, response encoding, server timeouts and graceful shutdown.

The observable outcome is a handler chain that honours cancellation and deadlines, returns a consistent error contract, survives malformed and oversized traffic, and shuts down without dropping in-flight requests.

Activate when:

- adding, changing or reviewing a route or handler in a Go HTTP service;
- middleware order or context propagation is in question;
- JSON decoding, validation or error responses need a contract;
- the server keeps serving during deploys, or logs context-canceled errors;
- API versioning, deprecation or a breaking response change is being decided;
- `httptest` coverage for success, malformed input and failure paths is required.

## When not to use

- **SQL, pooling, transactions, migrations or repository errors:** use `go-web-data`; `database-transactions` for isolation and retry theory.
- **Health, readiness, metrics, pprof, configuration, containers or rollout:** use `go-web-operations`.
- **Goroutine lifetime, worker pools or races outside the request path:** use `go-concurrency`.
- **Type design, generics, error values or language-version gating:** use `go-language`.
- **Resource, pagination or versioning contract design:** use `api-design-rest`; this skill enforces the decision in Go.
- **Authentication protocol or access-control model:** use `authentication-authorization`.
- **A broad mixed task with no clear owner:** start with `go-web`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Toolchain | `go version`; `go env GOVERSION GOMOD GOFLAGS`; `go.mod` `go` directive. |
| Router | `net/http` `ServeMux`, Chi v5, Gin, Echo v4; exact version from `go list -m`. |
| Routes | Registration calls, groups, prefixes, wildcards, method matching, trailing-slash rules. |
| Middleware | Order, request ID, recovery, logging, auth, rate limit, body limit, timeout, CORS. |
| Context | Where `r.Context()` is created, replaced, dropped or stored. |
| Decoding | `json.Decoder`, `DisallowUnknownFields`, `MaxBytesReader`, content-type check, trailing-data check. |
| Errors | Sentinel or typed errors, `errors.Is`/`errors.As`, status mapping, response shape, log redaction. |
| Response | One writer per request, content type, status-before-body, no double `WriteHeader`. |
| Server | `http.Server` fields, listener ownership, signal handling, `Shutdown` deadline. |
| Tests | `httptest` recorder/server, table-driven cases, cancellation test, `go test -race`. |
| Acceptance | The route contract: status, body, headers, bounded latency and drain behaviour. |

Version facts (checked 2026-12-08): Go 1.27.5 is the latest stable release and Go 1.26.11 is the other supported line. `ServeMux` method and wildcard patterns require Go 1.22+. Latest router modules at that date are Chi v5.5.0, Gin v1.12.0 and Echo v4.16.6; a project may pin older majors. Confirm the project's versions before naming an API.

## Workflow

1. **Identify the stack.** Run `go version`, read `go.mod`, `main.go` and the router setup; record the framework, middleware chain and language version.
2. **Trace one request end to end.** Follow route registration → middleware → handler → data call; note where context, body limits and errors are handled today.
3. **Fix the boundary before the feature.** Ensure request ID, recovery, body limit and a deadline exist; if not, add them as the smallest separate change with tests.
4. **Implement the handler.** Decode into a typed input, validate, call the data layer with `r.Context()`, map typed failures to statuses, and write the response in one place.
5. **Verify cancellation and malformed input.** Send an oversized body, invalid JSON, unknown fields, trailing data, a cancelled client and a slow upstream; confirm bounded behaviour and no goroutine leak.
6. **Run native checks.** `gofmt -l .`, `go vet ./...`, `go test ./...`, `go test -race ./...`; capture exact output.
7. **Report.** State router and framework versions, middleware order, status/error contract, test evidence and any handoff to data or operations.

### Handler boundary

A handler does four things and no more: bound the input, decode and validate, call one service method with the request context, and write one response.

```go
func (h *Handler) createTicket(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	var in createTicketInput

	body := http.MaxBytesReader(w, r.Body, 1<<20) // 1 MiB, chosen per route
	dec := json.NewDecoder(body)
	dec.DisallowUnknownFields()
	if err := dec.Decode(&in); err != nil {
		var maxErr *http.MaxBytesError
		if errors.As(err, &maxErr) {
			writeProblem(w, http.StatusRequestEntityTooLarge, "payload_too_large")
			return
		}
		writeProblem(w, http.StatusBadRequest, "invalid_json")
		return
	}
	if err := dec.Decode(&struct{}{}); err != io.EOF {
		writeProblem(w, http.StatusBadRequest, "trailing_data")
		return
	}
	if err := in.Validate(); err != nil {
		writeProblem(w, http.StatusUnprocessableEntity, "validation_failed")
		return
	}

	ticket, err := h.service.Create(ctx, in)
	switch {
	case errors.Is(err, ErrConflict):
		writeProblem(w, http.StatusConflict, "conflict")
	case errors.Is(err, context.Canceled):
		return // client is gone; do not write a body
	case err != nil:
		h.log.ErrorContext(ctx, "create ticket", "err", err, "request_id", RequestID(ctx))
		writeProblem(w, http.StatusInternalServerError, "internal")
	default:
		writeJSON(w, http.StatusCreated, ticket)
	}
}
```

The limits and statuses are illustrative. Record why each number and code was chosen, and keep the service free of `http` types.

## Correctness, security and operations

- **Route patterns are version-dependent.** On Go 1.22+, `ServeMux` supports `"GET /items/{id}"`, `{id}` with `r.PathValue`, `{path...}` and `{$}`; the most specific pattern wins and conflicting patterns panic. Before 1.22, or with `GODEBUG=httpmuxgo121=1`, braces are literal. Verify instead of assuming.
- **Middleware order is behaviour.** Request ID and recovery usually wrap logging; authentication must precede authorization; body limits and timeouts should cover the handler. Assert the order with a panic test and a rejected-request test.
- **Context is the request lifetime.** Pass `r.Context()` down; check `ctx.Err()`; distinguish `context.Canceled` from `context.DeadlineExceeded`; never store a context in a struct or global.
- **Decode defensively.** Check `Content-Type`, wrap the body with `http.MaxBytesReader`, use `DisallowUnknownFields` deliberately, reject trailing JSON, and validate before touching the database.
- **Map errors once.** Keep sentinel or typed errors at the boundary, use `errors.Is`/`errors.As`, and return a stable problem shape. Never echo SQL, file paths or upstream bodies to the client; log a correlation ID instead.
- **Write one response.** A handler that writes after an error, or calls `WriteHeader` twice, produces confusing logs and corrupt bodies. Return after writing.
- **Server timeouts are explicit.** In `http.Server`, zero or negative `ReadTimeout` and `WriteTimeout` mean no timeout; `ReadHeaderTimeout` and `IdleTimeout` fall back to `ReadTimeout` when zero. Set them from measured needs.
- **Shutdown drains.** `Shutdown(ctx)` closes listeners and idle connections and waits for active requests; it returns the context error if the deadline expires and does not wait for hijacked connections. Close the database pool after shutdown.
- **Version deliberately.** Additive fields are usually compatible; changing a type, removing a field or changing a status is not. Prefer a versioned path or content negotiation with a documented deprecation window.
- **Observability belongs to the request.** Preserve the request ID through panic recovery, log status and latency, and never log bodies or authorization headers by default.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Missing server timeouts | Slow-client test; rising connections | Set read-header, read, write and idle timeouts |
| Context ignored | Cancelled-context test; work continues after disconnect | Pass `r.Context()` through every layer; check `ctx.Err()` |
| Goroutine leak per request | Goroutine profile before/after load | Bounded workers with a context-derived lifetime |
| Middleware order defect | Panic and 401 tests | Reorder; assert headers and status |
| Error leakage | Review of failure responses | Typed error map; redacted logs |
| Double write | `httptest` body/status mismatch; log "superfluous WriteHeader" | Return after writing; centralise the response helper |
| Unbounded body | Large upload grows memory | `MaxBytesReader`; 413 on `*http.MaxBytesError` |
| Trusting `X-Forwarded-For` | Spoofed IP in logs or rate limit | Configure trusted proxies explicitly; parse only from them |
| Route conflict | Startup panic naming two patterns | Make one pattern more specific or restructure paths |
| Shutdown drops requests | 502s during deploy | `Shutdown(ctx)` with a deadline; test an in-flight request |

Report blocked work with the command, output and missing dependency. Never claim a handler test, race run or shutdown test passed when it did not run.

## Verification and completion criteria

```bash
go version
go list -m all
gofmt -l .
go vet ./...
go test ./...
go test -race ./...
```

Task-specific evidence:

- `httptest` cases for success, malformed JSON, unknown field, oversized body, duplicate or not-found, and a cancelled context;
- a middleware-order test that triggers a panic and asserts recovery plus request ID;
- a shutdown test with an in-flight request and a deadline;
- `curl -i` against a locally started server when the toolchain and port are available.

Complete when the route contract (status, body, headers) is documented and tested, cancellation and body limits are proven, middleware order is asserted, and no unrun check is reported as passed.

## Related first-party skills

- `go-web` - family entry when the task is broad or the stack is unknown.
- `go-web-data` - repository, pooling, transactions and migrations behind the handler.
- `go-web-operations` - health, observability, pprof, configuration and deployment.
- `go`, `go-language`, `go-concurrency` - language semantics, version gating, goroutine lifetime and races.
- `backend` - generic request lifecycle, validation, resilience and background work.
- `api-design-rest` - the contract the handler enforces.
- `authentication-authorization`, `security-secrets` - identity, access control and secrets.
- `testing` - test strategy and integration topology beyond `go test`.

## External recommendations

None. `catalog/external-skills.yaml` was consulted on 2026-12-08 and has no verified Go web entry. Use the Go standard-library documentation and the detected router's own documentation.

## Sources

- Go Release History, Go 1.27.5 (2026-12-04) and Go 1.26.11 (2026-11-10). Accessed 2026-12-08. https://go.dev/doc/devel/release
- `net/http` documentation, go1.27.5 (published 2026-12-04): `Server` timeouts, `Shutdown`, `MaxBytesReader`, `Request.Context`. https://pkg.go.dev/net/http
- Go 1.22 Release Notes: `ServeMux` patterns, `PathValue`, `GODEBUG=httpmuxgo121`. https://go.dev/doc/go1.22
- Go blog, "Routing Enhancements for Go 1.22" (2024-02-13). https://go.dev/blog/routing-enhancements
- `database/sql` documentation, go1.27.5: context methods and `ErrNoRows`. https://pkg.go.dev/database/sql
- Chi v5.5.0, Gin v1.12.0, Echo v4.16.6 latest module versions via `https://proxy.golang.org/<module>/@latest`, checked 2026-12-08.

## Reference map

| File | Load when |
|---|---|
| [Routing and middleware](references/routing-and-middleware.md) | Choosing a router, ordering middleware or debugging context wrappers |
| [Requests and errors](references/request-and-errors.md) | Designing decoding, validation and the status/error contract |
| [Server lifecycle](references/server-lifecycle.md) | Setting timeouts, handling signals or implementing graceful shutdown |
| [Failure modes](references/failure-modes.md) | Diagnosing a stuck request, leak, panic or malformed-input failure |
| [Sources](references/sources.md) | Checking which documentation or module version supports a claim |
