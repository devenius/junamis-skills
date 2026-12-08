# Go language model and child routing

## When to load this reference

Load this when a Go task is broad or mixed, when it is not yet clear whether the defect is a language decision, a concurrency lifetime or a build/module problem, or when selecting among `go-language`, `go-concurrency` and `go-operations`.

## 1. Route by evidence, not by vocabulary

| What the request actually contains | Route | Why |
|---|---|---|
| "Make this type-safe", interface design, generic constraints, error classification, slice/map/string behaviour | `go-language` | The guarantees are compile-time or value-semantics decisions |
| "Requests hang", "memory grows", "data race", "shutdown never returns", cancellation ignored | `go-concurrency` | The defect is in goroutine lifetime or synchronisation |
| "Binary fails in the container", "cross-compile for arm64", "module download fails in CI", "where is the CPU going", "add metrics", "SIGTERM drops work" | `go-operations` | The defect is in artifact, dependency or runtime operations |
| Routing, middleware, handler context, HTTP status mapping | `go-web` / `go-web-*` (planned) | The concern is HTTP application shape, not the language |
| Schema, index, transaction isolation, migration order | `database-*` | The data layer owns the decision |
| The request is about how to review or deliver a change | `software-engineering*` | Go is incidental |

A single ticket can contain two classes. Example: a handler leaks goroutines because cancellation is not propagated (concurrency) and also compiles for the wrong architecture in the image (operations). Fix the leak first; a correct build of a leaking service is still a leak.

## 2. Cross-cutting Go rules

### Errors

- Errors are ordinary values. Return them; do not use panic for expected failure.
- Wrap with `fmt.Errorf("...: %w", err)` when the caller must classify the cause. Do not wrap when the cause is an implementation detail the caller should not depend on.
- Classify with `errors.Is` for sentinel values and `errors.As` for types. On Go 1.26+, `errors.AsType` is the type-safe generic form; do not use it on older language versions.
- `errors.Join` (Go 1.20+) carries multiple independent failures; keep the message readable and do not join unrelated retries into one opaque value.
- Log an error once, at the boundary that decides the response. Wrapping and logging at every layer produces duplicate noise and can leak internals.

### Interfaces

- Define the interface at the consumer. Keep it small; one or two methods is usually enough.
- Return concrete types from constructors. A producer-side interface makes every implementation change a breaking change.
- Avoid `interface{}` / `any` as a shortcut for a known set of types. On Go 1.18+, a type parameter or a small interface expresses the contract.
- A nil interface is not a nil pointer. `var err error = (*MyError)(nil)` is non-nil; test the behaviour, not just `err == nil`.

### Generics

- Use a type parameter when one algorithm genuinely serves multiple types and the constraint is expressible with `~T`, unions or `comparable`.
- Do not use generics to avoid writing two short functions, or to wrap `any` in ceremony.
- A constraint is part of the API. Prefer standard constraints where possible and document custom ones.
- Go 1.18 introduced type parameters; Go 1.24 added generic type aliases; Go 1.26 lifted the self-reference restriction on type parameter lists; Go 1.27 added generic methods. Gate each on the module's language version.

### Zero values and value semantics

- Prefer a useful zero value: `bytes.Buffer`, `sync.Mutex`, `sync.Map` are ready to use.
- Slices, maps and channels are reference-like; assigning or passing them does not copy the backing data. Arrays and structs are copied.
- A nil map can be read and ranged, but writing panics. A nil slice can be appended to and ranged, and `len`/`cap` return zero.
- `append` may reuse the backing array. If two slices share it, appending to one can overwrite the other; use `slices.Clone` or a full slice expression when aliasing matters.

### Testing idioms

- Prefer table-driven tests with `t.Run`; call `t.Helper()` in assertion helpers so failures point at the caller.
- Use `t.Cleanup` for teardown and `t.Context()` (Go 1.24+) for a context cancelled after the test.
- Use `B.Loop` (Go 1.24+) for benchmarks so setup runs once and the compiler cannot delete the loop body.
- Use fuzzing (`testing.F`) for parsers and boundary-heavy code; keep fuzz targets deterministic and seed the corpus.
- `testing/synctest` supports deterministic concurrent tests but has changed stability across releases; verify the installed version before relying on it.

## 3. Review checklist

- Does the change introduce a new interface, and is it defined by the consumer?
- Is every error either handled, wrapped once or returned; is any error logged twice?
- Is a generic used where a concrete type or small interface would be clearer?
- Does the zero value work, or is there a documented constructor and invariant?
- Are slice/map aliasing and nil behaviour covered by a test?
- Does the code use a language or library feature newer than the `go` directive allows?
- Is a version-gated API guarded by a build tag or a documented minimum?

## 4. Reporting an unavailable capability

If `go-language`, `go-concurrency` or `go-operations` is absent from the installed set, apply the corresponding rules above, say which specialist guidance is missing, and keep the verification steps. Do not pretend the fallback is the full capability, and do not cite planned `go-web-*` guidance as if it existed.

## Sources

- Go specification, language version go1.27: errors, interfaces, type parameters, slices and maps. Accessed 2026-12-08. https://go.dev/ref/spec
- Go 1.18, 1.24, 1.26 and 1.27 release notes: generics, generic aliases, `errors.AsType`, generic methods. Accessed 2026-12-08. https://go.dev/doc/devel/release
- Effective Go: zero values, slices, maps, interfaces; official note that it predates generics and modules. Accessed 2026-12-08. https://go.dev/doc/effective_go
- `go` command documentation: `go test`, `go vet`, `go doc`. Accessed 2026-12-08. https://go.dev/cmd/go/
