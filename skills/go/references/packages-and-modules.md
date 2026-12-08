# Packages, modules and toolchain

## When to load this reference

Load this when choosing or reviewing a Go package layout, a module boundary, a toolchain pin, or a dependency-resolution policy, or when a build behaves differently across a laptop, CI and a container.

## 1. Discovery commands

```bash
go version
go env GOVERSION GOTOOLCHAIN GOOS GOARCH CGO_ENABLED GOFLAGS GOMOD GOWORK GOPROXY GOSUMDB GOPRIVATE
go list -m -json all          # module graph and selected versions (can be large)
go list ./...                 # packages in the main module
go mod graph | head           # requirement edges, when diagnosing a conflict
go mod verify                 # checksum verification of downloaded modules
go mod edit -json             # parsed go.mod, including tool and replace directives
```

Record the resolved toolchain, not only the version in `go.mod`. A `toolchain` directive is a suggestion that applies only when the module is the main module and the default toolchain is older; it is not a pin on every builder.

## 2. Package layout

| Shape | Layout | Use when |
|---|---|---|
| Basic package | module root: `go.mod`, `name.go`, `name_test.go` | One importable package, no command |
| Basic command | module root: `go.mod`, `main.go` | One small executable |
| Package/command with support | `internal/<area>/`, root package or `main` | Implementation should not be importable by other modules |
| Multiple packages | root package plus sub-directories, `internal/` for private code | Public API plus internals |
| Multiple commands | `cmd/<prog>/main.go`, shared `internal/` | Several binaries, optional importable packages |
| Server | `cmd/<server>/main.go`, `internal/...`, non-Go assets elsewhere | Self-contained service, little or no public package surface |

Rules of thumb:

- Start flat. Add `internal/` when code must not be imported by other modules; add `cmd/` when there is more than one binary or a mix of commands and packages.
- Keep the package name equal to the last path element; avoid `util`, `common` and `helpers` as the only organising idea.
- A package should have one reason to change. Splitting by layer (`models`, `services`, `handlers`) is usually weaker than splitting by capability.
- Generated files belong next to their generator and should carry the standard `// Code generated ... DO NOT EDIT.` line. Regenerate; do not hand-edit.
- Avoid import cycles by moving shared types or interfaces to the consumer or to a small leaf package, not by adding a grab-bag package.

## 3. Module and version semantics

- A module is a collection of packages released and versioned together; the module path is the import prefix. Major version 2+ needs a `/vN` suffix.
- `go.mod` directives: `module`, `go`, `toolchain`, `require`, `replace`, `exclude`, `retract`, `godebug`, `tool`, `ignore`.
- The `go` directive is the minimum language/toolchain version. Since Go 1.21 the toolchain refuses a module that declares a newer version.
- The `tool` directive (Go 1.24+) records executable dependencies so `go tool <name>` works without a `tools.go` blank-import file. `go get -tool` adds one.
- `replace` and `exclude` apply only in the main module. A replace to a local path makes the build machine-specific; remove it before release or make it deliberate in a workspace.
- `retract` tells consumers not to select a version; it does not delete the version from a proxy.
- Minimal version selection chooses the highest minimum required version, not the newest release. `go get -u` changes the graph; `go mod tidy` reconciles it.
- `go.sum` records checksums. Commit it for applications and libraries; verify with `go mod verify` when debugging a mismatch.

## 4. Proxies, private modules and checksums

| Variable | Effect | Typical project policy |
|---|---|---|
| `GOPROXY` | Comma-separated proxy URLs, or `direct` / `off` | Corporate proxy first, public proxy fallback, then direct only if approved |
| `GOPRIVATE` | Comma-separated glob patterns that bypass the public proxy and checksum database | Set to the organisation's private module prefixes |
| `GONOPROXY` | Patterns fetched directly, bypassing proxies | Use when a private proxy cannot serve a path |
| `GONOSUMDB` | Patterns excluded from checksum-database verification | Use narrowly; prefer `GOPRIVATE` |
| `GOSUMDB` | Checksum database name and key | Keep the default unless the organisation runs its own |
| `GOFLAGS` | Default flags for `go` commands | Keep minimal; `-mod=readonly` is a common CI guard |
| `GOWORK` | Selects a workspace file | Record whether workspace mode is active; it changes the main modules |

Never commit credentials or proxy tokens. If a private module cannot be fetched, report the missing proxy or credential rather than disabling checksum verification.

## 5. Toolchain pinning and reproducibility

- Record the builder's `go version` and `GOTOOLCHAIN`. `GOTOOLCHAIN=auto` may download a newer toolchain; `local` forbids it. Choose deliberately for CI.
- Pin the toolchain in `go.mod` (`toolchain go1.x.y`) when reproducibility matters, and mirror it in CI and the container builder.
- Use a committed `go.sum`, a lockfile-equivalent module graph and `-mod=readonly` in CI.
- Build with `-trimpath` to remove local paths and `-buildvcs=false` when embedded VCS metadata would be non-reproducible.
- Reproduce a failure with the same `GOOS`, `GOARCH`, `CGO_ENABLED`, tags and build flags as the failing environment before changing code.

## Sources

- Go Modules Reference: modules, versions, `go.mod` directives, `tool` directive, minimal version selection, proxies and checksums. Accessed 2026-12-08. https://go.dev/ref/mod
- `go` command documentation: `go env`, `go list`, `go mod`, `go get -tool`, build flags. Accessed 2026-12-08. https://go.dev/cmd/go/
- Organizing a Go module: `cmd/`, `internal/` and package layout. Accessed 2026-12-08. https://go.dev/doc/modules/layout
- Go 1.24 release notes: `tool` directives and `go get -tool`. Accessed 2026-12-08. https://go.dev/doc/go1.24
- Go 1.26 release notes: `go mod init` default `go` line and `go fix`. Accessed 2026-12-08. https://go.dev/doc/go1.26
