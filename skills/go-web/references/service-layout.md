# Service layout and request flow

Load this when choosing package boundaries or tracing one request through a Go service.

## Layout options

| Layout | Use when | Trade-off |
|---|---|---|
| Single `main` package | Small service, one or two endpoints | Fast to start; grows into a tangle |
| `main.go` + internal packages | Most services | Clear boundaries with little ceremony |
| `cmd/<binary>/` + `internal/` | Multiple binaries or shared commands | Explicit entry points; more directories |
| Domain packages under `internal/<domain>/` | Several bounded contexts | Requires discipline to avoid cyclic imports |

Rules:

- `internal/` prevents external import; use it for code that is not a public library.
- The `main` package wires dependencies and owns process lifecycle; it should not contain business rules.
- Handlers depend on small consumer-side interfaces, not on concrete repositories.
- Keep generated code (sqlc, mocks, protobuf) identifiable and out of hand-edited files.
- One binary normally means one `cmd/` entry; a worker and an HTTP server are separate entry points or separate lifecycle phases.

## Request flow

```
client -> listener -> http.Server -> middleware -> route handler
                                              -> service
                                              -> repository -> *sql.DB -> driver
```

At each arrow, check:

- **listener/server:** timeouts, TLS, connection limits, trusted proxy configuration;
- **middleware:** request ID, recovery, log, auth, body limit, deadline;
- **handler:** decode, validate, call the service with `r.Context()`, map typed errors to status, write one response;
- **service:** business rules, transaction boundary decision, no HTTP types;
- **repository:** context-aware SQL, row lifecycle, driver-error classification;
- **pool/driver:** connection limits, lifetime, cancellation support.

A request-scoped value belongs in the context only if every layer may need it. A `*http.Request` must not reach the repository, and a `*sql.Tx` must not leak into the handler's response logic.

## Context propagation

- `r.Context()` is cancelled when the client disconnects or the server shuts down the connection.
- Pass the context as the first argument; do not keep a package-level copy.
- Check `ctx.Err()` before expensive work and return a distinguishable cancellation error.
- Database calls use `QueryContext`, `ExecContext`, `QueryRowContext` and `BeginTx`.
- A driver that does not support context cancellation may not return until the query completes even after cancellation; verify the driver's documentation.

## Configuration

- Read configuration at startup, validate it once, and fail fast with a clear error.
- Prefer explicit structs over scattered `os.Getenv` calls.
- Secrets come from the environment or a secret manager, never from committed files or logs.
- Record defaults in code and in the deployment manifest; do not rely on an undocumented zero value.

## Testing seams

- `httptest.NewRecorder` for handler unit tests; `httptest.NewServer` when the client and server interact.
- A fake repository at the consumer interface for handler tests.
- A disposable database for repository and migration tests.
- `go test -race` for the middleware chain and any shared state.
- Shutdown test: start a request that blocks, call `Shutdown`, assert it finishes or the deadline error is returned.
