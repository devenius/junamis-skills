# Standard library and routers

Load this when choosing between `net/http` and Chi, Gin or Echo, or when routing behaviour depends on the Go version.

## `net/http.ServeMux` since Go 1.22

Verified against the Go 1.22 release notes and the Go blog (accessed 2026-12-08):

- Patterns may include a method: `"POST /items/create"`. A method pattern takes precedence over the same path without one.
- `"GET"` also matches `HEAD`. Other methods match exactly.
- Wildcards match one segment: `/items/{id}`, read with `r.PathValue("id")`.
- A trailing `...` wildcard matches the rest of the path and must be last: `/files/{path...}`.
- A pattern ending in `/` is a prefix match. `{$}` anchors the exact path: `/posts/{$}` matches `/posts/` but not `/posts` or `/posts/234`.
- The most specific pattern wins, independent of registration order. If two patterns overlap and neither is more specific, registering both panics.
- An unmatched method on a known path produces `405 Method Not Allowed` with an `Allow` header.
- `GODEBUG=httpmuxgo121=1` restores pre-1.22 matching; braces were literal before 1.22.

Before 1.22, `ServeMux` has prefix matching only; method checks, path parameters and exact-match anchors must be written in the handler or supplied by a router.

## Choosing a stack

| Requirement | Standard library | Third-party router |
|---|---|---|
| Simple method + path routing | `ServeMux` is sufficient | Probably unnecessary |
| Route groups and per-group middleware | Compose handlers manually | Natural fit (Chi, Gin, Echo) |
| Path parameters | `{id}` on Go 1.22+ | Available across majors |
| Rich binding/validation helpers | Write decoding explicitly | Framework-specific |
| Minimal dependency surface | Best | Trade convenience for a module |
| Stable `http.Handler` interop | Native | Chi is native; Gin/Echo expose their own context |

Do not assume a router's API from a family landing page. Read the version in `go.mod` and that major's documentation. Latest modules checked 2026-12-08: Chi v5.5.0, Gin v1.12.0, Echo v4.16.6.

## Context wrappers

Gin (`*gin.Context`) and Echo (`echo.Context`) wrap the standard request. The underlying request is still available (`c.Request` for Gin, `c.Request()` for Echo), and `r.Context()` remains the cancellation source.

Rules:

- Derive from `r.Context()`; never create `context.Background()` inside a request path.
- Keep request-scoped values in the context only for cross-cutting data (request ID, authenticated subject), not for business objects.
- Do not store a context in a struct.
- If a middleware replaces the request, it must carry the original context forward.

## Middleware order

Order is behaviour. A common server-side order, outermost first:

1. request ID and panic recovery;
2. access log and metrics;
3. trusted-proxy/real-IP resolution;
4. body limit and timeout;
5. authentication;
6. authorization and rate limiting;
7. route handler.

Putting authentication after routing or logging after recovery changes what is visible on a panic or a rejected request. Assert the order with a test that triggers a panic and a 401, not by reading registration lines.

## Version checks

- `go version` and the `go` directive: ServeMux patterns need Go 1.22+.
- `go list -m all`: router and driver versions.
- `GODEBUG`: a project-wide `httpmuxgo121=1` changes route matching globally.
- Router majors: middleware signatures, context types and error handling differ; do not copy code across majors.

## Minimal standard-library skeleton

```go
mux := http.NewServeMux()
mux.HandleFunc("GET /v1/tickets/{id}", getTicket)   // Go 1.22+
mux.HandleFunc("POST /v1/tickets", createTicket)

srv := &http.Server{
	Addr:              ":8080",
	Handler:           mux,
	ReadHeaderTimeout: 5 * time.Second,
	ReadTimeout:       15 * time.Second,
	WriteTimeout:      30 * time.Second,
	IdleTimeout:       60 * time.Second,
}
```

The numbers are illustrative; choose them from measured payload sizes and upstream latency, and record the reason. A zero `ReadTimeout` or `WriteTimeout` means no timeout.
