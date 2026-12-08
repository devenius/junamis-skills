# Go family sources

## When to load this reference

Load this when you need to check which official page, version or release note supports a claim, record discovery evidence, or date a version-dependent statement.

## Version anchors

| Fact | Value at authoring | Source |
|---|---|---|
| Latest stable Go | 1.27.4, released 2026-11-10 | Release History |
| Supported previous major | 1.26.11, released 2026-11-10 | Release History |
| Support policy | Each major supported until two newer majors exist | Release History |
| Specification version | go1.27, May 26, 2026 | Go spec |
| `go` command docs | go1.27.4, published 2026-11-10 | cmd/go |
| Generics | Go 1.18 | Go 1.18 notes |
| Per-iteration loop variables; range-over-int | Go 1.22 | Go 1.22 notes |
| `tool` directives; `B.Loop`; `T.Context` | Go 1.24 | Go 1.24 notes |
| `new(expr)`; `errors.AsType`; self-referential type constraints | Go 1.26 | Go 1.26 notes |
| Generic methods; `encoding/json/v2`; goroutine-leak profile GA | Go 1.27 | Go 1.27 notes |

These are orientation points, not evidence of what a project has installed. Always run `go version` and read the module's `go` and `toolchain` directives.

## Claim-to-source map

| Claim | Primary source |
|---|---|
| The `go` directive is a required minimum since Go 1.21 | Go Modules Reference, `go` directive |
| `tool` directive adds executable dependencies since Go 1.24 | Go Modules Reference, `tool` directive; Go 1.24 notes |
| Minimal version selection chooses the highest minimum | Go Modules Reference, MVS |
| A module path needs `/vN` from major version 2 | Go Modules Reference, major version suffixes |
| A data race is a concurrent write and read/write without synchronisation | Go Memory Model; Data Race Detector |
| The race detector requires cgo and a C compiler, and has documented overhead | Data Race Detector, Requirements and Runtime Overhead |
| `goroutineleak` profile is generally available in Go 1.27 | Go 1.27 release notes |
| `B.Loop` keeps benchmark setup once and prevents dead-code removal | Go 1.24 release notes |
| `errors.AsType` is the generic version of `errors.As` | Go 1.26 release notes |
| Generic methods were added in Go 1.27 | Go 1.27 release notes |
| `encoding/json` is backed by v2 in Go 1.27, with v1 behaviour preserved | Go 1.27 release notes |
| `go mod init` on Go 1.26+ writes a lower `go` line | Go 1.26 release notes |
| Layout guidance recommends `internal/` and `cmd/` for servers | Organizing a Go module |

## Verification dates

All pages in this skill were opened and checked on 2026-12-08. The release history, specification version and command documentation were current on that date. Re-check before making a claim about a newer release.

## What not to cite

- Blog posts, conference talks or community benchmarks as proof of a project's behaviour.
- A version number remembered from training rather than observed with `go version` or read from the official page.
- Benchmark or profile numbers from another machine, presented as the user's result.
- Unloaded `go-web`, `go-web-*` guidance or future release notes as if they described shipped behaviour.

## Sources

- Go Release History. Accessed 2026-12-08. https://go.dev/doc/devel/release
- The Go Programming Language Specification, go1.27 (May 26, 2026). Accessed 2026-12-08. https://go.dev/ref/spec
- `go` command documentation, go1.27.4. Accessed 2026-12-08. https://go.dev/cmd/go/
- Go Modules Reference. Accessed 2026-12-08. https://go.dev/ref/mod
- Organizing a Go module. Accessed 2026-12-08. https://go.dev/doc/modules/layout
- Effective Go. Accessed 2026-12-08. https://go.dev/doc/effective_go
- The Go Memory Model (June 6, 2022). Accessed 2026-12-08. https://go.dev/ref/mem
- Data Race Detector. Accessed 2026-12-08. https://go.dev/doc/articles/race_detector
- Go 1.18, 1.22, 1.24, 1.26 and 1.27 Release Notes. Accessed 2026-12-08. https://go.dev/doc/devel/release
