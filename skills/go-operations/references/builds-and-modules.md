# Builds, cross-compilation and modules

## When to load this reference

Load this when making a build reproducible, selecting a target platform, deciding cgo, or diagnosing module, proxy or checksum resolution in CI.

## 1. Reproducible build checklist

| Input | Fix it by |
|---|---|
| Toolchain | Record `go version`; pin `toolchain` in `go.mod` or the builder image; decide `GOTOOLCHAIN=auto` vs `local` |
| Module graph | Commit `go.sum`; avoid local `replace`; use a vendor directory or a fixed proxy |
| Build flags | Record `-trimpath`, `-buildvcs`, `-tags`, `-ldflags`, `-pgo` and `-gcflags` |
| Source | Build from a tagged commit; record the commit and dirty state |
| Environment | Set `GOOS`, `GOARCH`, `CGO_ENABLED` explicitly; do not inherit a developer shell |
| Time and locale | Make the program independent of build-time locale; embed version data explicitly |

Commands:

```bash
go version
go env GOVERSION GOTOOLCHAIN GOOS GOARCH CGO_ENABLED GOFLAGS
go build -trimpath -buildvcs=false -o /tmp/app ./cmd/app
go version -m /tmp/app
```

`-trimpath` (Go 1.13+) removes local paths. `-buildvcs` (Go 1.18+) stamps VCS metadata; `false` makes the build independent of the working copy, while `true` fails if the metadata cannot be included. Choose one and record it.

## 2. Version metadata

```bash
go build -trimpath \
  -ldflags "-X main.version=1.4.2 -X main.commit=$(git rev-parse --short HEAD)" \
  -o /tmp/app ./cmd/app
```

- Keep version, commit and build date in variables, not in generated source.
- Do not put secrets, tokens or full connection strings in linker flags; `strings` and `go version -m` can recover them.
- `runtime/debug.ReadBuildInfo` reports module versions and build settings at runtime; use it for a startup log or a version endpoint.
- `go version -m <binary>` shows the module path, dependencies and build settings embedded in the binary.

## 3. Cross-compilation

```bash
go tool dist list                       # supported GOOS/GOARCH pairs
GOOS=linux GOARCH=arm64 CGO_ENABLED=0 go build -trimpath -o /tmp/app-arm64 ./cmd/app
file /tmp/app-arm64
```

- `GOOS`/`GOARCH` choose the target. `GOARCH` values include `amd64`, `arm64`, `riscv64`, `ppc64le`, `s390x`, `wasm` and others listed by `go tool dist list`.
- `CGO_ENABLED=0` produces a pure-Go binary, usually static. This is the simplest path to a minimal container, but it changes DNS resolution and disables any cgo-only dependency.
- `CGO_ENABLED=1` cross-compilation needs a C cross toolchain and target libraries. A binary that links libc dynamically will not run in `scratch`.
- A static pure-Go binary can still need CA certificates (for TLS), timezone data (`time.LoadLocation`) and a temp directory. Package them or use a base image that provides them.
- Check the result with `file`, `go version -m`, and a run in the target environment. A correct architecture is not a correct runtime.

## 4. Modules, proxies and checksums

| Variable | Purpose | Safe default |
|---|---|---|
| `GOPROXY` | Proxy list, `direct`, or `off` | Organisation proxy, then public proxy, then direct only if approved |
| `GOPRIVATE` | Patterns that bypass the public proxy and checksum DB | Organisation's private module prefixes |
| `GONOPROXY` | Patterns fetched directly | Narrow exception only |
| `GONOSUMDB` | Patterns excluded from checksum verification | Avoid; prefer `GOPRIVATE` |
| `GOSUMDB` | Checksum database | Keep the default unless self-hosted |
| `GOFLAGS` | Default flags | `-mod=readonly` in CI |
| `GOWORK` | Workspace file | Record whether workspace mode is active |

- `go mod verify` checks downloaded modules against `go.sum`. A mismatch is a supply-chain signal, not a nuisance.
- `go mod tidy` adds missing and removes unused requirements; review the diff, especially indirect versions and tool directives.
- `go mod vendor` creates a reproducible source copy for offline builds. Commit it only if the project's policy says so.
- `replace` and `exclude` apply only in the main module. A local-path replacement must not reach a release artifact.
- `tool` directives (Go 1.24+) pin executable dependencies; `go install tool` installs them into `GOBIN`, and `go tool <name>` runs them.
- Private modules need credentials in the environment or a credential helper, never in `go.mod` or the image.

## 5. Build failure triage

| Symptom | Check |
|---|---|
| `no required module provides package` | `go mod tidy`; the import path or module version is wrong |
| `missing go.sum entry` | Run the module command with `-mod=mod`, review the new sum, commit it |
| `SECURITY ERROR` checksum mismatch | Restore the expected `go.sum`; inspect the proxy or module source |
| `module lookup disabled by GOPROXY=off` | Vendor the dependency or enable an approved proxy |
| `exec format error` in a container | Wrong `GOARCH`; rebuild with the target or use the platform's build |
| `no such file or directory` despite a binary | Dynamic loader or libc missing; use a compatible base or `CGO_ENABLED=0` |
| TLS `x509: certificate signed by unknown authority` | CA roots missing from the image |
| `time: missing Location` | Timezone data missing; import `time/tzdata` or install it |

## Sources

- `go` command documentation, go1.27.4: build flags, `go env`, `go version -m`, `go tool dist`. Accessed 2026-12-08. https://go.dev/cmd/go/
- Go Modules Reference: proxies, checksums, vendor, `replace`, `exclude`, `tool`. Accessed 2026-12-08. https://go.dev/ref/mod
- Go 1.13 Release Notes: `-trimpath`. Accessed 2026-12-08. https://go.dev/doc/go1.13
- Go 1.18 Release Notes: embedded VCS and build information. Accessed 2026-12-08. https://go.dev/doc/go1.18
- Go 1.20 Release Notes: cgo default change when no C compiler is present. Accessed 2026-12-08. https://go.dev/doc/go1.20
- Go 1.24 Release Notes: `tool` directives and `go get -tool`. Accessed 2026-12-08. https://go.dev/doc/go1.24
