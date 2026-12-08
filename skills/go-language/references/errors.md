# Errors, wrapping and classification

## When to load this reference

Load this when choosing between sentinel, typed and opaque errors; when `errors.Is` or `errors.As` does not match; when errors are logged at several layers; or when an error must cross an HTTP, CLI, queue or RPC boundary without leaking internals.

## 1. Error strategy

| Need | Use | Example shape |
|---|---|---|
| A fixed condition callers compare | Sentinel error | `var ErrNotFound = errors.New("not found")` |
| Structured data attached to a failure | Typed error with fields and an `Error()` method | `type ValidationError struct { Field string; Reason string }` |
| Context added while preserving the cause | `fmt.Errorf("...: %w", err)` | `fmt.Errorf("loading user %d: %w", id, err)` |
| Several independent failures | `errors.Join` (Go 1.20+) | `errors.Join(err1, err2)` |
| An opaque failure callers must not inspect | `errors.New` or a wrapped error without `%w` | `errors.New("internal error")` |
| A timeout or cancellation | `context.DeadlineExceeded`, `context.Canceled` | Check with `errors.Is` |

Guidelines:

- Return errors; do not panic for expected failure. Panic for programmer errors and unrecoverable startup, and recover only at a boundary that can report.
- Wrap when the caller needs the cause. Do not wrap when the cause is an implementation detail that would become an accidental API.
- Add context at the point where it is known (`loading config`, `writing row 42`) rather than repeating a generic prefix at every layer.
- `%w` supports one wrapped error per `Errorf` call; use `errors.Join` or a multi-error type for several.
- `errors.Is` and `errors.As` unwrap automatically. `==` does not. Do not compare `err.Error()` strings.

## 2. Classification

```go
if errors.Is(err, os.ErrNotExist) {
    // missing, possibly through several wraps
}

var ve *ValidationError
if errors.As(err, &ve) {
    // structured validation data
}
```

On Go 1.26+, `errors.AsType` is the generic, type-safe form:

```go
if ve, ok := errors.AsType[*ValidationError](err); ok {
    // ve is already typed
}
```

Gate `errors.AsType` on the language version; do not use it in a module whose `go` directive is older.

Rules:

- `errors.Is` compares against a target using `Is` methods and equality. A custom error can implement `Is(target error) bool` to define matching.
- `errors.As` panics if the target is not a non-nil pointer to a type implementing `error` or to an interface type; `AsType` avoids that class of mistake.
- `errors.Unwrap` exposes one layer; `errors.Is`/`As` walk the chain. Prefer the walkers.
- A wrapped error's message should read naturally from the outside in: `loading config: open /etc/app: permission denied`.

## 3. Boundary mapping

| Boundary | Map to | Keep out |
|---|---|---|
| HTTP | Status code plus a stable error envelope | SQL, filesystem paths, stack traces, secrets |
| CLI | Non-zero exit code plus a human message | Panics and raw goroutine dumps for expected failure |
| Queue consumer | Retryable versus permanent classification | Infinite retry of a permanent validation failure |
| RPC | A typed status code plus a safe message | Internal implementation detail |
| Logs | One structured record at the decision point | Duplicate records at every layer, tokens, PII |

Define the classification once, near the boundary, and test it. A handler that switches on error strings will break when a message changes.

## 4. Security and observability

- Error messages can leak secrets, tokens, connection strings, SQL and personal data. Wrap with a safe description, not the raw payload.
- Log the error once, with correlation data, at the layer that chooses the response. Return a safe message to the caller.
- Preserve the cause for logs and metrics, but do not expose it across a trust boundary.
- Distinguish cancellation and deadline from a real failure; retries on a cancelled request waste capacity.
- Do not use error text as a metric label; cardinality explodes. Use a stable code or class.

## 5. Testing errors

- Test classification through at least two wrapping layers, not only at the point of creation.
- Test a negative case: the wrong sentinel or type must not match.
- Test the boundary mapping: a known error becomes the expected status, code or exit value.
- Test that secrets and raw payloads do not appear in the rendered message or log.
- For `errors.Join`, test that each constituent is still discoverable with `errors.Is`/`As`.

## 6. Common mistakes

| Mistake | Consequence | Fix |
|---|---|---|
| `if err == ErrX` with wrapped errors | Never matches | `errors.Is` |
| `fmt.Errorf("%v", err)` when classification is needed | Chain broken | `%w` |
| Logging and returning at every layer | Duplicate noise, leaked internals | Log once at the boundary |
| `errors.New(err.Error())` | Loses type and cause | Wrap or return the original |
| Exposing `err.Error()` to users | Leaks internals | Map to a safe message and code |
| Panicking on invalid input | Process crash | Return a validation error |

## Sources

- Go specification, go1.27: errors and the `error` interface. Accessed 2026-12-08. https://go.dev/ref/spec
- Go 1.13 release notes: `%w`, `errors.Is`, `errors.As`, `errors.Unwrap`. Accessed 2026-12-08. https://go.dev/doc/go1.13
- Go 1.20 release notes: `errors.Join`. Accessed 2026-12-08. https://go.dev/doc/go1.20
- Go 1.26 release notes: `errors.AsType`. Accessed 2026-12-08. https://go.dev/doc/go1.26
- `errors` package documentation. Accessed 2026-12-08. https://pkg.go.dev/errors
