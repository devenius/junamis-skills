# Routing and middleware

Load this when choosing a router, ordering middleware, or debugging why a request does not reach the expected handler.

## Route patterns

`net/http.ServeMux` on Go 1.22+ (verified against the Go 1.22 release notes and blog):

- `"GET /v1/tickets/{id}"` - method plus wildcard; `GET` also matches `HEAD`.
- `r.PathValue("id")` - read a wildcard.
- `"/files/{path...}"` - trailing wildcard, last segment only.
- `"/v1/tickets/{$}"` - exact trailing slash.
- Most specific pattern wins, regardless of registration order; ambiguous overlaps panic at registration.
- Method mismatch on a known path returns 405 with `Allow`.

Before Go 1.22, or with `GODEBUG=httpmuxgo121=1`, braces are literal and method matching is manual. Check `go version`, the `go` directive and the environment.

## Router comparison

| Need | `ServeMux` | Chi | Gin | Echo |
|---|---|---|---|---|
| Native `http.Handler` | yes | yes | adapter needed at edges | adapter needed at edges |
| Route groups | compose manually | yes | yes | yes |
| Context type | `*http.Request` | `*http.Request` | `*gin.Context` | `echo.Context` |
| Binding helpers | no | minimal | built in | built in |
| Dependency weight | none | small | larger | larger |

Latest modules on 2026-12-08: Chi v5.5.0, Gin v1.12.0, Echo v4.16.6. Read the detected major's documentation; do not copy middleware across majors.

## Middleware order

A defensible server-side order, outermost first:

1. **Request ID** - available to every later layer and the response.
2. **Panic recovery** - logs with the request ID and returns 500.
3. **Access log and metrics** - records status and latency after the handler.
4. **Trusted proxy / real IP** - only after confirming the deployment topology.
5. **Body limit** - before anything reads the body.
6. **Timeout/deadline** - derived from the request context.
7. **Authentication** - establishes the subject.
8. **Authorization and rate limit** - uses the subject.
9. **Route handler.**

Why order matters:

- Recovery outside logging means a panic still yields a log line.
- Auth before routing means unauthenticated requests never touch a handler.
- Body limits before decoding prevent memory growth.
- A timeout placed inside the handler misses middleware work.
- A request ID created after logging is missing from the log.

## Context wrappers

- Gin: `c.Request` is the `*http.Request`; `c.Request.Context()` is the cancellation source.
- Echo: `c.Request()` returns the request.
- Never create `context.Background()` in a request path.
- Request-scoped values should be cross-cutting (request ID, subject), not business entities.
- Do not store a context in a struct.

## Tests

- One test per route for method, path, wildcard and trailing-slash behaviour.
- A 405 test that asserts the `Allow` header.
- A panic test that asserts recovery, status 500 and the request ID in the log.
- A 401/403 test that asserts the middleware order.
- `go test -race` for any middleware with shared state.
