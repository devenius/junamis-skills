---
name: go
description: "Use when a Go task is broad or mixed: choosing between language design, concurrency and build/operations work, or when the failure class is unclear across a module, command or service. Family entry point that discovers the toolchain, module and package layout, applies cross-cutting Go rules, and routes to go-language, go-concurrency or go-operations without loading all three."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: go
  category: languages
  kind: language
---

# Go

## Purpose and activation

Use Go to build services and command-line programs whose behaviour can be reproduced from the module, toolchain and command line. This family owns the connections that are often learned separately: the language model (types, interfaces, generics, errors), the lifetime of concurrent work, and the build/module/operations path that turns source into a deployable binary.

The outcome is a scoped decision or change that names the Go version, module and package boundary, selects the matching capability, and is verified with the project's own `go` commands. Version-dependent claims are gated on discovery, never on memory of a default.

Activate when:

- the task names Go but not a specific concern ("review this Go service", "make this idiomatic");
- several concerns interact — a leak caused by context misuse inside a handler that is also built incorrectly;
- a new module, command or `internal/` package boundary must be chosen;
- the same symptom could be language, concurrency or build/deployment (tests pass locally, the binary fails in a container);
- a review must separate a language guarantee from a runtime or deployment assumption.

Deactivate once the task resolves to one concern; load that capability directly instead of carrying the whole family.

## When not to use

- **Type design, interfaces, generics, errors, slices/maps/strings, embedding or version semantics:** use `go-language`.
- **Goroutines, channels, select, context, sync, worker pools, leaks or races:** use `go-concurrency`.
- **Builds, cross-compilation, modules/proxies, binaries, containers, profiling, observability or deployment:** use `go-operations`.
- **HTTP routing, middleware, handlers, status contracts or a web framework:** use `go-web` or `go-web-*` (planned). If absent, apply the standard-library rule below and record the gap; do not present planned guidance as implemented.
- **Schema, query plans, transactions or migrations:** use `database` or `database-*`; this family only shapes Go-side data access.
- **Container platform, orchestration, pipeline or rollout:** use `docker`, `kubernetes` or `devops-*`.
- **Product API contract design:** use `api-design-*`; this family enforces the chosen contract in Go.
- **A general refactor, review or delivery decision:** use `software-engineering` or `software-engineering-code-review`.
- **A live incident:** stabilise and roll back with `reliability-*` first.

## Project discovery

Record evidence before recommending anything. Every later claim inherits these facts.

| Area | Evidence to collect |
|---|---|
| Toolchain | `go version`; `go env GOVERSION GOTOOLCHAIN GOOS GOARCH CGO_ENABLED GOFLAGS GOWORK GOMOD`. Note the builder, CI and container toolchains separately. |
| Module | `go.mod` directives: `module`, `go`, `toolchain`, `tool`, `require`, `replace`, `exclude`, `retract`; `go.work`; vendor directory; `go.sum`. |
| Language version | The `go` directive is a minimum requirement, not a suggestion. Per-file build constraints can require a newer language version, never an older one. Check which features the declared version actually permits. |
| Layout | Root package versus `cmd/`, `internal/`, importable sub-packages, generated files, `main` packages and library packages. |
| Dependencies | Direct and indirect requirements, replacements to local paths, retractions, private modules, checksum state. |
| Commands | Exact `go build`, `go test`, `go vet`, formatting and generation commands; which run in CI; the current result on an unmodified tree. |
| Artifact | Binary or library, target OS/architecture, container base, static versus cgo-linked, version metadata, deployment target. |
| Acceptance | The observable guarantee: a failing test, a reproducible build, a race-free run, a profile comparison, a binary that starts in the target image. |

At authoring time (2026-12-08) Go 1.27.4 is the latest stable release and Go 1.26.11 remains supported; the release policy supports each major until two newer majors exist. Do not assume either is installed. Since Go 1.21 the `go` directive is a strict minimum, and `go mod init` on Go 1.26+ writes a lower `go` line than the running toolchain to encourage compatibility. Language features are version-gated: generics (1.18), per-iteration loop variables and range-over-int (1.22), `tool` directives (1.24), `new(expr)` and `errors.AsType` (1.26), generic methods and `encoding/json/v2` (1.27). Verify the feature in the installed version before relying on it.

## Workflow

1. **Restate the outcome.** One or two sentences: what must be true for the user or operator, and how it will be observed. "The CLI must build for linux/arm64 and exit cleanly on SIGTERM" is an outcome, not a request for more abstractions.
2. **Discover the toolchain and module.** Complete the table. Capture a baseline build, test and vet with the project's own commands before editing.
3. **Classify the failure.** Use the table below. A mixed request is normal at family level; name each class and its owner.
4. **Select the narrowest capability.** Load one child unless the evidence genuinely spans two. Do not load all three because the repository is written in Go.
5. **Bound the change.** Apply the smallest change that satisfies the outcome. Keep language, concurrency and build changes separate where possible so each can be verified.
6. **Verify at the real edge.** Run the project's build and tests, add the race detector for concurrent work, build the real target artifact, and collect profile evidence only when the question is performance.
7. **Report.** State the toolchain and module facts, the failure class, the selected child (or fallback), the evidence produced, and what remains unverified.

### Failure-class selection

| Class | Evidence | Capability | Typical deliverable |
|---|---|---|---|
| Language semantics | Type or interface design is unclear; error wrapping does not classify; generics are over- or under-used; slice/map/string behaviour is surprising | `go-language` | Simpler representation, consumer-side interface, constrained generic, typed error, regression test |
| Concurrency | Goroutine or memory growth; blocked send/receive; cancellation ignored; data race; shutdown hangs | `go-concurrency` | Owned goroutine lifetime, bounded pool, context propagation, race and leak test |
| Build/operations | Local build passes but the artifact fails; module resolution differs in CI; binary is large, slow or not reproducible; no profiles or shutdown path | `go-operations` | Reproducible build, cross-compile matrix, module/proxy policy, profile and drain path |
| HTTP application | Routing, middleware order, handler context, server timeouts or status contracts dominate | `go-web` / `go-web-*` (planned) | Framework or stdlib handler design; otherwise apply `net/http` defaults and record the gap |
| Data access | Query shape, transaction boundary or migration is the cause | `database-*` | Delegate the data decision; keep the Go seam thin |
| General engineering | The defect is process, review or refactoring discipline, not Go | `software-engineering` | Hand off; do not invent a Go-specific cause |

If a child is unavailable, apply this family's rules and the closest reference, state which specialist guidance is missing, and do not present the fallback as equivalent.

## Correctness, security, performance and operations

- **Errors are values, not exceptions.** Return them, wrap with `%w` to preserve the chain, and classify with `errors.Is` / `errors.As` (or `errors.AsType` on Go 1.26+). Reserve `panic` for programmer errors and unrecoverable startup; recover only at a boundary that can report and continue.
- **Interfaces belong to the consumer.** Define the small interface where it is used; return concrete types. A producer-side interface is harder to change and usually duplicates the method set.
- **Generics must simplify the call site.** Use type parameters when the same algorithm serves several types and the constraint is expressible. Do not replace a clear concrete function with a generic one that only hides `any`.
- **Make the zero value useful.** Prefer types whose zero value is ready (`bytes.Buffer`, `sync.Mutex`). A constructor is for invariants that the zero value cannot express, not for habit.
- **Every goroutine needs an owner and an exit.** The function that starts it must be able to stop it, usually through `context` or a closed channel. An unbounded `go func()` in a request path is a leak waiting for load.
- **Cancellation is part of the contract.** Accept `context.Context` as the first parameter of blocking work, derive child contexts, and check `ctx.Err()` before expensive steps. Do not store a context in a struct.
- **The module graph is part of the build.** Keep `go.mod` and `go.sum` consistent, prefer the standard library before a dependency, and treat `replace` directives and vendoring as deliberate policy.
- **Pin and disclose the toolchain.** The `go` directive is a minimum; a `toolchain` line selects a suggested toolchain. Record the actual builder so a local success is not mistaken for a CI guarantee.
- **Build for the target, not the laptop.** `GOOS`, `GOARCH` and `CGO_ENABLED` change what the binary can do. A cgo-linked binary is not a static binary, and a static binary may lack CA roots or timezone data unless packaged.
- **Protect untrusted input at the Go seam.** Bound request bodies and decoders, validate before converting, avoid `text/template` for untrusted templates, and never log secrets or full tokens. `html/template` escapes by context; `text/template` does not.
- **Measure before optimizing.** Use `go test -bench` with `B.Loop` on Go 1.24+, or `pprof`, and state the method. A documented race-detector overhead (roughly 5–10× memory and 2–20× time in the official guide) is not a measurement of the user's program.

Version-dependent advice: loop-variable capture semantics, `new(expr)`, `errors.AsType`, generic methods, `encoding/json` v2 defaults, `tool` directives, `B.Loop`, `synctest` stability and `testing.T.Context` all depend on the language version and, for library features, the standard library version. Confirm both before recommending either.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| `go` directive newer than the builder | `go build` refuses or the toolchain tries to download another version | Align the builder, the `go` line and the `toolchain` line deliberately; do not silently lower the language version |
| Module resolution differs between laptop and CI | CI cannot fetch a private module or checksum mismatch | Record `GOPROXY`, `GOPRIVATE`, `GONOPROXY`, `GOSUMDB`; use `go mod verify`; keep `go.sum` committed |
| Local `replace` path leaks into a release | Build works only on one machine | Remove or gate the `replace`; build from the module versions in `go.mod` |
| Binary fails only in the container | Missing CA roots, timezone data, wrong architecture or dynamic loader | Inspect with `file` and `go version -m`; rebuild with `CGO_ENABLED=0` where valid or package the runtime dependencies |
| Goroutine or memory growth | Heap and goroutine profiles rise with traffic | Route to `go-concurrency`; find the blocked primitive and add an exit path |
| Race reported only in production | `go test -race` is clean but behaviour is nondeterministic | Reproduce with the race detector under realistic load; do not claim the race test passed unless it ran |
| Tests pass, `go vet` fails | CI runs vet or `go test` enables analyzers | Fix the diagnostic instead of disabling the analyzer; record any deliberate suppression |
| Broad refactor for a narrow defect | Diff touches unrelated packages and cannot be verified | Bound the change; keep behaviour and verify with a characterization test |
| Unverified performance claim | No baseline, profile or benchmark | Measure first; report `unmeasured` rather than inventing a number |

When a toolchain, module, cgo compiler or target platform is unavailable, stop and report the blocker with the exact command attempted. Never claim a build, test, race run, profile or benchmark passed when it was not executed.

## Verification and completion criteria

Use the project's commands, not substitutes. Distinguish **passed**, **failed** and **not run**.

```bash
go version
go env GOVERSION GOOS GOARCH CGO_ENABLED GOMOD GOWORK GOFLAGS
go build ./...
go test ./...
go vet ./...
gofmt -l .
# concurrency evidence, when in scope
go test -race ./...
# artifact evidence, when in scope
go build -trimpath -o /tmp/app ./cmd/app
go version -m /tmp/app
```

Complete when:

- the toolchain, `go` directive, module path and package boundary are recorded;
- the failure class is named and the selected child (or fallback) is justified;
- the project's build, tests and vet pass with the recorded toolchain, or failures are reported;
- concurrent work has a race or leak test when the change touches goroutines;
- the real target artifact builds and starts, or the missing platform is named;
- version-gated advice cites the version that supports it;
- remaining risk and the next check are listed, and no unrun check is reported as passed.

## Related first-party skills

Children are ready and independently selectable; never require all of them. If a named cross-domain skill is unavailable, apply this family's method and record the gap.

- `go-language` — types, interfaces, generics, errors, slices/maps, strings/runes, embedding, zero values, testing idioms and version semantics.
- `go-concurrency` — goroutines, channels, select, context, sync, worker pools, leaks, race detector and cancellation.
- `go-operations` — builds, cross-compilation, modules/proxies, binaries/containers, profiling, observability, graceful shutdown and deployment.
- `go-web` and `go-web-*` (planned) — HTTP routing, middleware and framework-specific behaviour. Load only if present.
- `backend`, `backend-*` — request lifecycle, validation, resilience and background work around a Go service.
- `api-design-*` — resource, status and versioning contracts enforced by the Go server.
- `database-*` — schema, query and transaction decisions behind `database/sql` or a driver.
- `testing`, `testing-*` — test strategy, fuzzing and integration topology beyond `go test`.
- `observability-*` — metrics, traces, logs and SLOs for the running service.
- `devops-*`, `docker`, `kubernetes` — pipeline, image and rollout mechanics.
- `security`, `security-*` — threat modelling, secret handling and supply-chain policy.
- `software-engineering`, `software-engineering-code-review` — general change and review discipline.

## External recommendations

None. The Go specification, release notes, `go` command documentation and standard-library documentation are the authorities. No external skill is required, bundled or silently applied.

## Sources

- The Go Programming Language Specification, language version go1.27 (May 26, 2026). Accessed 2026-12-08. https://go.dev/ref/spec
- Go Release History: Go 1.27.4 released 2026-11-10; Go 1.26.11 released 2026-11-10; support policy. Accessed 2026-12-08. https://go.dev/doc/devel/release
- Go 1.27 Release Notes: generic methods, `encoding/json/v2`, goroutine-leak profile, vet and `go mod tidy` changes. Accessed 2026-12-08. https://go.dev/doc/go1.27
- Go 1.26 Release Notes: `new(expr)`, self-referential type constraints, `errors.AsType`, `go fix`. Accessed 2026-12-08. https://go.dev/doc/go1.26
- Go 1.24 Release Notes: `tool` directives, `B.Loop`, `testing/synctest`, `T.Context`. Accessed 2026-12-08. https://go.dev/doc/go1.24
- Go 1.22 Release Notes: per-iteration loop variables, range-over-int. Accessed 2026-12-08. https://go.dev/doc/go1.22
- Go 1.18 Release Notes: generics, `any`, `comparable`. Accessed 2026-12-08. https://go.dev/doc/go1.18
- Go Modules Reference: `go.mod` directives, minimum version selection, `tool` directive. Accessed 2026-12-08. https://go.dev/ref/mod
- `go` command documentation (go1.27.4): build flags, `go test`, `go env`, `go version -m`. Accessed 2026-12-08. https://go.dev/cmd/go/
- Organizing a Go module: `cmd/`, `internal/` and package layout guidance. Accessed 2026-12-08. https://go.dev/doc/modules/layout
- Effective Go: core idioms, with the official caveat that it predates generics and modules. Accessed 2026-12-08. https://go.dev/doc/effective_go

## Reference map

| File | Load when |
|---|---|
| [Language model and routing](references/language-model.md) | Classifying a mixed task, choosing among the three children, or reviewing cross-cutting type, error and concurrency decisions |
| [Packages, modules and toolchain](references/packages-and-modules.md) | Choosing a package layout or module boundary, or diagnosing toolchain and dependency resolution |
| [Concurrency selection](references/concurrency.md) | Deciding whether a problem belongs to `go-concurrency` and which primitive family fits |
| [Sources](references/sources.md) | Checking which page, version or release note supports a claim, or recording discovery evidence |
