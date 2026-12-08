# Go concurrency sources

## When to load this reference

Load this when checking which official page, release note or package document supports a concurrency claim, or when recording the version that makes a primitive or profile available.

## Version anchors

| Feature | Minimum language version | Primary source |
|---|---|---|
| Typed atomic values (`atomic.Int64`, `atomic.Pointer[T]`) | Go 1.19 | Go 1.19 release notes |
| Revised Go memory model | Go 1.19 | Go 1.19 release notes; Go Memory Model |
| `context.WithCancelCause`, `context.Cause` | Go 1.20 | Go 1.20 release notes |
| `context.WithoutCancel`, `WithDeadlineCause`, `AfterFunc` | Go 1.21 | Go 1.21 release notes |
| `testing/synctest` (experimental, later stabilised) | Go 1.24 | Go 1.24 release notes |
| `goroutineleak` profile generally available | Go 1.27 | Go 1.27 release notes |

## Claim-to-source map

| Claim | Source |
|---|---|
| A data race is a concurrent write and read/write without synchronisation | Go Memory Model; Data Race Detector |
| Race-free programs execute as if goroutines were multiplexed onto one processor (DRF-SC) | Go Memory Model |
| A send on a channel happens before the corresponding receive completes | Go Memory Model, Channel communication |
| Closing a channel happens before a receive that returns because the channel is closed | Go Memory Model, Channel communication |
| `sync.Mutex` unlock happens before a later lock returns | Go Memory Model, Locks |
| The race detector requires cgo and a C compiler on non-Darwin systems | Data Race Detector, Requirements |
| Race-detector overhead is roughly 5–10× memory and 2–20× time | Data Race Detector, Runtime Overhead |
| `GORACE` controls logging, halt-on-error and exit code | Data Race Detector, Options |
| The `goroutineleak` profile is generally available in Go 1.27 | Go 1.27 release notes |
| Typed atomics were added in Go 1.19 | Go 1.19 release notes |
| `WithCancelCause` and `Cause` were added in Go 1.20 | Go 1.20 release notes |

## Verification dates

All pages cited by this skill were opened and checked on 2026-12-08. The specification is go1.27; the memory model is the version dated June 6, 2022; the race-detector guide was current on that date.

## What not to cite

- A blog post or conference talk as proof that this program is race-free.
- A race-detector pass on a different platform or package set as evidence for the current change.
- A documented overhead figure as a measured benchmark of the user's code.
- `testing/synctest` behaviour without checking whether the installed version includes it or has changed its API.
- `go-web-*` planned guidance as if it existed.

## Sources

- The Go Memory Model (June 6, 2022). Accessed 2026-12-08. https://go.dev/ref/mem
- Data Race Detector. Accessed 2026-12-08. https://go.dev/doc/articles/race_detector
- The Go Programming Language Specification, go1.27. Accessed 2026-12-08. https://go.dev/ref/spec
- `go` command documentation, go1.27.4: `-race`, `-count`, test flags. Accessed 2026-12-08. https://go.dev/cmd/go/
- `context` package documentation. Accessed 2026-12-08. https://pkg.go.dev/context
- `sync` and `sync/atomic` package documentation. Accessed 2026-12-08. https://pkg.go.dev/sync
- `runtime/pprof` package documentation. Accessed 2026-12-08. https://pkg.go.dev/runtime/pprof
- Go 1.19 Release Notes: typed atomics and memory model. Accessed 2026-12-08. https://go.dev/doc/go1.19
- Go 1.20 Release Notes: `WithCancelCause` and `Cause`. Accessed 2026-12-08. https://go.dev/doc/go1.20
- Go 1.21 Release Notes: `WithoutCancel`, `WithDeadlineCause`, `AfterFunc`. Accessed 2026-12-08. https://go.dev/doc/go1.21
- Go 1.24 Release Notes: `testing/synctest`. Accessed 2026-12-08. https://go.dev/doc/go1.24
- Go 1.26 and 1.27 Release Notes: goroutine-leak profile. Accessed 2026-12-08. https://go.dev/doc/devel/release
