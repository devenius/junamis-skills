# Sources and verification record

## When to load this reference

Load when checking an artifact, signing, notarization, package-manager, or versioning claim, or when completing the evidence record for a release review.

## Verification record

| Item | Value observed | How to observe |
|---|---|---|
| Toolchain and version | `<compiler/runtime/package manager>` | Version command |
| Artifact formats | `<binary/package/container>` | Build output |
| Target matrix | `<os/arch/libc>` | Release workflow |
| Version source | `<manifest/generated file/tag>` | Build script |
| Minimum OS/runtime | `<value>` | Manifest and docs |
| Signing identity | `<name only>` | Signing configuration |
| Checksum algorithm | `<sha256 etc.>` | Release assets |
| Provenance format | `<SLSA/in-toto/registry>` | Release workflow |
| Channels | `<list>` | Package manifests |
| Update policy | `<off/opt-in/forced>` | Code and docs |
| Uninstall paths | `<list>` | Installer or formula |

Never record a private key, token, certificate password, or full signing command containing a secret.

## Version-dependent claims

- Node.js single executable applications are documented as active development; macOS x64 is not covered by the documented test matrix, Alpine and s390x are excluded, and native addons require extraction to a real file.
- npm `bin` linking uses a symlink on Unix and a `.cmd` shim on Windows; the target needs a shebang.
- Homebrew distinguishes formulae (built from source or bottles) from casks (pre-built artifacts, which may or may not be signed upstream); check which model the project uses.
- Sigstore verification flags and identity policy vary by cosign release; use the documented command for the installed version.
- Apple notarization requirements and the `notarytool` interface change with Xcode and macOS. The Apple documentation page did not render during authoring, so no exact notarization command is asserted here.

## Limits

This record documents documentation review, not execution. No build, publish, sign, notarize, install, upgrade, downgrade, or uninstall was performed while authoring this skill. A release handoff must state which of those were actually exercised.
## Sources

- Node.js v26.14.0, *Single executable applications* — `--build-sea`, `useVfs`, native-addon limitation, platform support, `codesign`/`signtool`; accessed 2026-12-08: https://nodejs.org/docs/latest-v26.x/api/single-executable-applications.html
- npm CLI v11.21.3, *package.json* — `bin`, `man`, `engines`, `os`, `cpu`, `libc`, `files`, unconditionally included files; accessed 2026-12-08: https://docs.npmjs.com/cli/v11/configuring-npm/package-json
- npm CLI v11.21.3, *Generating provenance statements* — registry provenance; accessed 2026-12-08: https://docs.npmjs.com/generating-provenance-statements
- Homebrew, *Formula Cookbook* — formula/cask, bottle, tap, `sha256`, test block, caveats, audit; accessed 2026-12-08: https://docs.brew.sh/Formula-Cookbook
- Sigstore, *Signing Blobs* — `cosign sign-blob`, keyless and key-based modes, bundle, `--yes`; accessed 2026-12-08: https://docs.sigstore.dev/cosign/signing/signing_with_blobs/
- Microsoft Learn, *SignTool* — signing, timestamping and verification; `/fd` and `/td` requirements, SHA-256 recommendation; updated 2026-11-20, accessed 2026-12-08: https://learn.microsoft.com/en-us/windows/win32/seccrypto/signtool
- Semantic Versioning 2.0.0 — version increments, pre-release precedence, deprecation; accessed 2026-12-08: https://semver.org/
- SLSA, *Specification* — v1.2 is current, v1.1 retired; accessed 2026-12-08: https://slsa.dev/spec/v1.2/
- Commander.js 15.1.0 — default `-V, --version` and CLI behavior; accessed 2026-12-08: https://github.com/tj/commander.js

