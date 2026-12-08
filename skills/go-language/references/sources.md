# Go language sources

## When to load this reference

Load this when checking which official page, release note or package document supports a language claim, or when recording the version that makes a feature available.

## Version anchors

| Feature | Minimum language version | Primary source |
|---|---|---|
| Error wrapping (`%w`, `Is`, `As`, `Unwrap`) | Go 1.13 | Go 1.13 release notes |
| Generics, `any`, `comparable`, `~T` | Go 1.18 | Go 1.18 release notes |
| Typed atomic values (`atomic.Int64`, `atomic.Pointer[T]`) | Go 1.19 | Go 1.19 release notes |
| Multiple error wrapping, `errors.Join` | Go 1.20 | Go 1.20 release notes |
| `min`, `max`, `clear`; `slices`, `maps`, `cmp` packages | Go 1.21 | Go 1.21 release notes |
| Per-iteration loop variables; range-over-int | Go 1.22 | Go 1.22 release notes |
| Generic type aliases; `B.Loop`; `T.Context` | Go 1.24 | Go 1.24 release notes |
| `new(expr)`; self-referential constraints; `errors.AsType` | Go 1.26 | Go 1.26 release notes |
| Generic methods; struct-literal field selectors; `encoding/json` v2 | Go 1.27 | Go 1.27 release notes |

The installed toolchain may be newer than the module's `go` directive. The compiler rejects language features newer than the directive, and Go 1.27's `go test` runs the `stdversion` vet check by default.

## Claim-to-source map

| Claim | Source |
|---|---|
| A string is a byte sequence; `range` decodes UTF-8 and substitutes U+FFFD for invalid bytes | Go specification, String types and For statements |
| A nil map can be read but not written | Go specification, Map types; Effective Go, Maps |
| A slice shares its underlying array and `append` may reuse capacity | Go specification, Slice types; Effective Go, Slices |
| An interface value is nil only when its type and value are both nil | Go specification, Interface types |
| `%w` wraps; `errors.Is` and `errors.As` walk the chain | Go 1.13 notes; `errors` package documentation |
| `errors.Join` and multiple `%w` operands | Go 1.20 notes; `errors` package documentation |
| `errors.AsType` is generic and added in Go 1.26 | `errors` package documentation; Go 1.26 notes |
| `slices` and `maps` are standard-library packages since Go 1.21 | Go 1.21 notes |
| Generic methods are allowed from Go 1.27, but not on interfaces | Go 1.27 notes; Go specification |
| `encoding/json` is backed by v2 in Go 1.27 with v1 behaviour preserved | Go 1.27 notes |

## Verification dates

All pages cited by this skill were opened and checked on 2026-12-08. The specification is language version go1.27 (May 26, 2026); the `errors` package documentation reports go1.27.4, published 2026-11-10.

## What not to cite

- A feature name without its minimum version, when the project's `go` directive is older.
- Community tutorials as authority for language semantics.
- A benchmark or allocation number from another machine as the user's result.
- `go-web-*` planned guidance as if it were shipped.

## Sources

- The Go Programming Language Specification, go1.27 (May 26, 2026). Accessed 2026-12-08. https://go.dev/ref/spec
- Effective Go. Accessed 2026-12-08. https://go.dev/doc/effective_go
- `errors` package documentation, go1.27.4. Accessed 2026-12-08. https://pkg.go.dev/errors
- Go 1.13 Release Notes: error wrapping. Accessed 2026-12-08. https://go.dev/doc/go1.13
- Go 1.18 Release Notes: generics. Accessed 2026-12-08. https://go.dev/doc/go1.18
- Go 1.19 Release Notes: typed atomics and memory model alignment. Accessed 2026-12-08. https://go.dev/doc/go1.19
- Go 1.20 Release Notes: multiple error wrapping and `errors.Join`. Accessed 2026-12-08. https://go.dev/doc/go1.20
- Go 1.21 Release Notes: `min`/`max`/`clear`, `slices`, `maps`, `cmp`. Accessed 2026-12-08. https://go.dev/doc/go1.21
- Go 1.22 Release Notes: loop variables and range-over-int. Accessed 2026-12-08. https://go.dev/doc/go1.22
- Go 1.24 Release Notes: generic type aliases, `B.Loop`, `T.Context`. Accessed 2026-12-08. https://go.dev/doc/go1.24
- Go 1.26 Release Notes: `new(expr)`, self-referential constraints, `errors.AsType`. Accessed 2026-12-08. https://go.dev/doc/go1.26
- Go 1.27 Release Notes: generic methods, `encoding/json` v2. Accessed 2026-12-08. https://go.dev/doc/go1.27
