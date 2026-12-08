---
name: go-language
description: "Use when the decision is about Go itself: struct and interface design, generics and constraints, error wrapping and classification, slice/map/string/runes behaviour, embedding, zero values, testing idioms, or a language feature whose semantics changed between Go versions. Produces a smaller, version-correct change with a project-native test, and defers concurrency, builds and HTTP application shape to the owning skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: go
  category: languages
  kind: capability
---

# Go language

## Purpose and activation

Resolve the language-level decision behind a Go change: how a value should be represented, which interface the consumer actually needs, whether a type parameter earns its complexity, how an error should be classified, and what the slice, map, string and rune semantics allow. The outcome is a smaller, version-correct change with a test that demonstrates the guarantee.

Activate for:

- a type or interface is hard to change, or every caller needs a cast;
- a new generic function or type is proposed and the constraint is unclear;
- `errors.Is` or `errors.As` does not match, or errors are logged at several layers;
- a slice is unexpectedly mutated, a map write panics, or string indexing returns bytes where runes were expected;
- embedding produces surprising method promotion or a fragile base;
- a zero value is not usable and constructors are spreading;
- tests are copy-pasted, flaky or missing table cases;
- a feature behaves differently on another Go version (loop variables, `new(expr)`, generic methods).

This capability is independently usable. `go` is optional context, not a prerequisite.

## When not to use

- **Goroutine lifetime, channels, select, cancellation, sync or races:** use `go-concurrency`.
- **Builds, cross-compilation, modules/proxies, profiling, containers or deployment:** use `go-operations`.
- **HTTP routing, middleware or handler contracts:** use `go-web` / `go-web-*` (planned).
- **Schema, query plans or transactions:** use `database-*`.
- **Product API resource or versioning design:** use `api-design-*`.
- **A general refactor or review whose subject is not Go semantics:** use `software-engineering`.
- **A measured CPU or memory problem:** establish a profile first; language-level micro-optimisation without evidence is guesswork.
- **An incident:** stabilise with `reliability-*` before changing language-level code.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Toolchain and language version | `go version`; the `go` directive in `go.mod`; per-file `//go:build` constraints; any `toolchain` line. A feature is available only when both the toolchain and the language version permit it. |
| Existing style | Interface placement, error strategy, naming, package boundaries and test style. Match the codebase unless it is the defect. |
| Type surface | Exported types, method sets, embedded fields, generics already in use, and which packages import them. |
| Error strategy | Sentinel errors, typed errors, wrapping conventions, `errors.Is`/`As` call sites, boundary logging and HTTP/CLI mapping. |
| Collections | Slice ownership and aliasing, map key types, nil handling, string versus `[]byte` boundaries, rune handling and Unicode assumptions. |
| Tests | Framework (`testing`, testify, another), table style, helpers, fuzz targets, benchmarks, race usage and CI commands. |
| Acceptance | The observable guarantee: a rejected input, an error that classifies correctly, a mutation that no longer leaks, a test that fails before the change. |

Do not apply defaults from a newer Go release to a module whose `go` directive is older. `go` is a minimum: the compiler rejects language features introduced after it, even when the installed toolchain is newer.

## Workflow

1. **State the guarantee.** One sentence: what must be true, for which caller, and how a test observes it. "Callers can classify `ErrNotFound` through two wrapping layers" is testable; "improve errors" is not.
2. **Discover the language version and existing conventions.** Complete the table and capture a baseline `go test ./...` and `go vet ./...`.
3. **Classify the language decision.** Use the table below. Separate a representation problem from a runtime or build problem.
4. **Choose the least-powerful construct.** Prefer a concrete type, a small consumer interface, a sentinel or typed error, and ordinary control flow before generics, reflection or `any`.
5. **Make the zero value deliberate.** Either the zero value is ready, or a constructor enforces the invariant and the invariant is documented and tested.
6. **Handle errors once.** Wrap where context is added, classify where a decision is made, log where the response is chosen.
7. **Test the semantics.** Add a table or targeted test for the changed guarantee, including a negative case, a nil or empty case, and a boundary value.
8. **Verify and report.** Run the project's tests, vet and formatting; state the language version, the construct selected, the evidence and what remains unverified.

### Decision table

| Question | Choose | Avoid |
|---|---|---|
| Does the caller need behaviour or data? | Small consumer interface for behaviour; concrete struct for data | Producer-side interface that mirrors a struct |
| Is the set of types open or closed? | Closed: concrete types or a sealed interface. Open with a shared algorithm: generics | `any` plus type switches for a known set |
| Is the value's zero value valid? | Make it valid; document it | Constructor-only types with a silently invalid zero value |
| Does an error need classification? | Sentinel for a fixed condition; typed error for structured data; wrap with `%w` | String matching on `err.Error()` |
| Are there several independent failures? | `errors.Join` and a readable aggregate | Dropping all but the last error |
| Is the data a sequence of bytes or text? | `[]byte` for bytes; `string` for text; `[]rune` only when rune indexing is required | Indexing a string as if it were runes |
| Does the type need shared mutable state? | Pointer receiver with explicit ownership | Copying a struct that contains a lock |
| Is a generic needed? | One algorithm, several types, expressible constraint | A generic wrapper around one concrete type |

## Correctness, security, performance and operations

**Types and interfaces**

- Define interfaces where they are consumed and keep them small. The larger the interface, the harder every implementation is to change.
- Return concrete types. Accept the narrowest interface the function needs.
- A nil interface value and an interface holding a nil pointer are different. Test the dynamic value when nil-ness matters.
- Embedding promotes methods and fields; it is composition, not inheritance. Do not embed a type only to reuse one method if that widens the public API unintentionally.
- Use pointer receivers when the method mutates or the value is large; be consistent within a type. Never copy a value after it has been used as a lock.

**Generics**

- A type parameter is justified when the same algorithm serves several types and the constraint is expressible with `~T`, a union, `comparable` or a method set.
- Constraints are API. Prefer standard constraints and keep custom ones minimal.
- Do not use generics to avoid writing two short functions, or to hide `any` behind ceremony.
- Version gate: type parameters (Go 1.18), generic type aliases (Go 1.24), self-referential constraints (Go 1.26), generic methods (Go 1.27). Interface methods still cannot declare type parameters.

**Errors**

- Errors are values. Return them; reserve `panic` for programmer error and unrecoverable startup.
- Wrap with `fmt.Errorf("doing x: %w", err)` when the caller must classify the cause; do not wrap implementation details the caller should not depend on.
- Use `errors.Is` for sentinels and `errors.As` for types; on Go 1.26+ `errors.AsType` is the type-safe generic form.
- Do not compare error strings. Do not log and return the same error at every layer.
- Error messages should be useful without secrets, tokens, SQL or full request bodies.

**Slices, maps, strings and runes**

- A slice is a descriptor over an array. Passing or assigning it shares the backing array; `append` may reuse capacity and overwrite a sibling slice. Clone when ownership matters.
- A nil slice is usable with `len`, `cap`, `append`, `range` and `copy`. A nil map can be read and ranged but not written; initialise before writing.
- Map iteration order is unspecified. Sort keys when output must be deterministic. Concurrent map access is a race and a runtime panic.
- A string is immutable bytes. `len` counts bytes, `s[i]` is a byte, and `range` yields rune start offsets and runes, replacing invalid UTF-8 with U+FFFD. Use `utf8.RuneCountInString`, `[]rune` or `strings` functions when character semantics are required.
- Normalise or validate Unicode where equality or display matters; byte equality is not grapheme equality.

**Testing idioms**

- Prefer table-driven tests with `t.Run`; call `t.Helper()` in helpers; use `t.Cleanup` for teardown.
- Use `t.Context()` (Go 1.24+) for a context cancelled after the test.
- Use `B.Loop` (Go 1.24+) for benchmarks; it keeps setup once and prevents dead-code removal.
- Fuzz parsers and boundary-heavy code with `testing.F`; keep seeds deterministic.
- Test the negative and boundary cases, not only the happy path. A test that cannot fail is documentation, not verification.

**Security and performance**

- Validate and bound untrusted input before conversion; integer conversions can truncate or overflow, and `strconv` errors must be handled.
- `text/template` does not escape; use `html/template` for HTML and never render untrusted templates.
- Do not log secrets or personal data in error chains. Do not include raw tokens in wrapped messages.
- Reflection and generics can allocate; measure before optimising. A language-level micro-optimisation without a profile is not evidence.

Version-dependent advice: loop-variable capture (Go 1.22), range-over-int (Go 1.22), `B.Loop` and `T.Context` (Go 1.24), `new(expr)` and `errors.AsType` (Go 1.26), generic methods and `encoding/json` v2 (Go 1.27). Confirm the language version before using any of them.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Typed nil stored in an interface | A nil check passes but a method call panics | Check the concrete value or return a true nil interface; add a test |
| Interface defined by the producer | Every implementation change breaks callers | Move the interface to the consumer and shrink it |
| Generics obscure a simple function | Call sites need explicit type arguments for no benefit | Replace with a concrete function or a small interface |
| Error not matched by `errors.Is` | Sentinel comparison fails through wrapping | Wrap with `%w` at each layer; use `errors.Is` rather than `==`; add a multi-layer test |
| Error logged twice | Duplicate entries with different prefixes | Log once at the response boundary; return wrapped context below |
| Slice aliasing corrupts data | Appending to one slice changes another | Clone or use a full slice expression; test ownership |
| Write to nil map | `assignment to entry in nil map` panic | Initialise with `make` or a literal before writing |
| Concurrent map access | `fatal error: concurrent map writes` | Route to `go-concurrency`; protect or partition the map |
| String indexed as runes | Wrong character, split UTF-8, wrong length | Range over runes or convert deliberately; test non-ASCII input |
| Copying a used lock | `go vet` copylocks or a stuck program | Pass a pointer; keep the lock in a stable struct |
| Feature newer than the `go` directive | Compiler rejects the syntax or `stdversion` vet reports it | Raise the language version deliberately or use an older construct |
| Test asserts nothing meaningful | Test passes with the implementation removed | Assert the observable result and add a negative case |

When a type, version or dependency cannot be inspected, report the missing evidence and keep the diagnosis conditional. Never claim a test passed when it was not run.

## Verification and completion criteria

```bash
go version
go test ./...
go vet ./...
gofmt -l .
# focused evidence
go test ./path/to/pkg -run 'TestName' -v
go test ./path/to/pkg -run '^$' -bench . -benchmem   # only when benchmarking
```

Complete when:

- the language version and existing conventions are recorded;
- the representation, interface, error or generic decision is named and justified;
- the zero value or constructor invariant is explicit;
- a table or targeted test covers the changed guarantee, including a negative or boundary case;
- `go test`, `go vet` and formatting pass, or failures are reported;
- no language feature newer than the `go` directive is used;
- any unverified behaviour or platform path is listed as an assumption.

## Related first-party skills

- `go` — family entry point; load when the task is broad or the toolchain/module context is unresolved.
- `go-concurrency` — goroutine lifetime, channels, context, sync, leaks and races.
- `go-operations` — builds, modules, profiling and deployment.
- `go-web` / `go-web-*` (planned) — HTTP application shape.
- `software-engineering` and `software-engineering-code-review` — refactoring and review discipline around the language change.
- `testing` / `testing-*` — test strategy beyond a single package.
- `security` / `security-*` — untrusted input, template safety and secret handling.
- `api-design-*` — when the error or type decision is really a public contract decision.

## External recommendations

None. The Go specification, release notes, Effective Go and standard-library documentation are the authorities; no external skill is required or bundled.

## Sources

- The Go Programming Language Specification, go1.27 (May 26, 2026): types, interfaces, type parameters, errors, slices, maps, strings, runes. Accessed 2026-12-08. https://go.dev/ref/spec
- Effective Go: interfaces, embedding, zero values, slices, maps, errors, formatting; official note that it predates generics and modules. Accessed 2026-12-08. https://go.dev/doc/effective_go
- Go 1.18 Release Notes: generics, `any`, `comparable`. Accessed 2026-12-08. https://go.dev/doc/go1.18
- Go 1.22 Release Notes: per-iteration loop variables and range-over-int. Accessed 2026-12-08. https://go.dev/doc/go1.22
- Go 1.24 Release Notes: generic type aliases, `B.Loop`, `T.Context`. Accessed 2026-12-08. https://go.dev/doc/go1.24
- Go 1.26 Release Notes: `new(expr)`, self-referential constraints, `errors.AsType`. Accessed 2026-12-08. https://go.dev/doc/go1.26
- Go 1.27 Release Notes: generic methods, struct-literal field selectors, `encoding/json` v2. Accessed 2026-12-08. https://go.dev/doc/go1.27
- `go` command documentation: `go test`, `go vet`, `go doc`. Accessed 2026-12-08. https://go.dev/cmd/go/

## Reference map

| File | Load when |
|---|---|
| [Types and interfaces](references/types-and-interfaces.md) | Designing a struct, interface, method set, embedding relationship or nil-safe API |
| [Generics](references/generics.md) | Deciding whether a type parameter is warranted, writing constraints, or reviewing generic API complexity |
| [Errors](references/errors.md) | Choosing sentinel versus typed versus opaque errors, wrapping, joining, classifying or mapping to a boundary |
| [Collections and strings](references/collections-and-strings.md) | Slice aliasing, map semantics, rune/byte handling, Unicode, deterministic output or allocation-sensitive code |
| [Sources](references/sources.md) | Checking which page, version or release note supports a language claim |
