# Packaging and channels

## When to load this reference

Load when choosing what to ship, which platforms to support, how a package manager will install it, or how completions and man pages reach the user. Load before writing a formula, manifest, or release matrix.

## Artifact decision table

| Question | Favor a single binary | Favor a runtime package |
|---|---|---|
| Is a runtime already present on target machines? | No, or unknown | Yes, and users manage it |
| Is startup latency critical? | Often | Depends on import graph |
| Is the target a minimal container? | Usually | Only with a matching base image |
| Can you build and sign every platform? | Required | Build once, package per ecosystem |
| Do users expect `npm`/`pip`/`cargo` install? | Secondary | Primary |
| Is native-addon support needed? | Check SEA/addon limits | Normal dependency resolution |

Do not choose a single binary solely to avoid package-manager work; cross-compilation, libc, signing, and notarization are the real cost.

## Target matrix template

| OS | Arch | libc / notes | Minimum version | Status |
|---|---|---|---|---|
| Linux | x64 | glibc | `<version>` | supported |
| Linux | arm64 | glibc | `<version>` | supported |
| Linux | x64 | musl/Alpine | `<version>` | supported / refused |
| macOS | arm64 | native | `<version>` | supported |
| macOS | x64 | Rosetta or native | `<version>` | supported / untested |
| Windows | x64 | console, long paths | `<version>` | supported |
| Windows | arm64 | emulation or native | `<version>` | supported / refused |

State "untested" explicitly. A matrix that claims support without a build or a test is a compatibility defect waiting to happen.

## Platform traps

- **libc:** a glibc-linked binary fails on musl/Alpine; either build a static/musl variant or refuse the target.
- **Architecture:** macOS arm64 and x64 are separate artifacts; Rosetta is not a substitute for a native build when performance or native modules matter.
- **Windows console:** verify encoding, color support, path separators, long paths, and `.cmd` shims. npm creates a `.cmd` file for `bin` entries on Windows.
- **Shell completion:** detect the shell and install to a documented location; regenerate after upgrades. Do not silently overwrite a user's customized completion.
- **Man pages:** install under the package manager's expected `share/man` location; a formula or package that puts them elsewhere will not be found.
- **Node.js SEA:** the documentation marks the feature active development and lists tested support for Windows, macOS arm64 only, and Linux except Alpine and s390x. Native addons cannot load directly from the VFS; they must be extracted to a real file. Cross-platform builds must disable code cache and snapshot.

## Package-manager notes

| Channel | Key metadata | Verification focus |
|---|---|---|
| npm | `bin`, `files`, `engines`, `os`, `cpu`, `libc`, `man` | Packed tarball installs the command and does not ship source or secrets. |
| Homebrew | Formula or cask, `sha256`, `license`, test block | `brew audit` and a real test invocation; casks are pre-built artifacts, which may or may not be signed upstream. |
| PyPI | Wheel versus sdist, entry points, platform tags | Install into a clean venv; no build-time network surprise. |
| apt/rpm | Repository metadata and package signature | Repository key trust and dependency resolution. |
| Container | Immutable tag or digest, base image | Pull by digest; run as non-root; verify registry trust. |
| GitHub Releases | Archive naming, checksums, attestations | One asset per target; checksum and signature published alongside. |

## Completion and man-page checklist

- Generated from the same command definitions as help, not hand-maintained.
- Installed for the shells the project claims to support.
- Regenerated on install or by an explicit command after upgrade.
- Paths documented and removable by uninstall.
- No secret or environment-specific value baked into the script.
- Man page reflects the installed version, not the repository HEAD.

## Sources

- npm CLI v11.21.3, *package.json* — `bin` linking and `.cmd` behavior on Windows, `man`, `os`, `cpu`, `libc`; accessed 2026-12-08: https://docs.npmjs.com/cli/v11/configuring-npm/package-json
- Node.js v26.14.0, *Single executable applications* — platform support, VFS, native addons, cross-build limits; accessed 2026-12-08: https://nodejs.org/docs/latest-v26.x/api/single-executable-applications.html
- Homebrew, *Formula Cookbook* — formula/cask distinction, bottle, tap, test block; accessed 2026-12-08: https://docs.brew.sh/Formula-Cookbook
