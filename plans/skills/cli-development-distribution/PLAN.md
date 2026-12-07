---
id: cli-development-distribution
status: planned
kind: capability
category: developer-tooling
family: cli-development
title: "packaging, updates, compatibility and uninstall safety"
updated: 2026-12-07
---

# `cli-development-distribution` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Getting a command-line tool onto a user's machine and keeping it working: artifacts, package-manager channels, signatures, update behaviour, compatibility promises and removal that does not destroy user data. It starts after the CLI interface and configuration are defined.

It owns:
- Distribution channels: standalone archives, npm, PyPI, Homebrew, Scoop/winget, apt/rpm, Cargo, Go modules and container images, with their update and trust models.
- Build artifacts: statically linked binaries versus runtime-dependent scripts, cross-compilation, CGO/glibc constraints, macOS architectures and Windows console behaviour.
- Versioning and compatibility: semver policy, `--version` output, minimum OS/runtime, deprecation windows, config/schema migration and downgrade behaviour.
- Integrity: checksums, Sigstore/cosign or GPG signatures, code signing and notarization on macOS, Authenticode on Windows, SBOM and provenance.
- Install and upgrade: install scripts, PATH placement, shell completions, man pages, coexisting versions, pinning and channel selection (stable/beta/nightly).
- Auto-update: opt-in versus forced, update checks, delta/full downloads, staged rollout, rollback and offline/air-gapped operation.
- Uninstall: removing binaries and completions while preserving or explicitly deleting config/cache/data, and documenting what remains.
- Failure and support: proxy/air-gapped installs, mirror configuration, checksum failures, partial upgrades and diagnostics commands.
- Supply chain: reproducible builds, dependency pinning, release signing keys, artifact retention and revocation.
- Telemetry and privacy: what update/usage data is sent, consent, opt-out and avoiding identifiers.

It excludes command grammar, flags and help output (`cli-development-interface`), configuration file semantics (`cli-development-configuration`), and runtime observability and incident response (`cli-development-operations`). The outcome is a signed, reproducible artifact per channel, an upgrade path that preserves compatibility, and an uninstall that is explicit about residual data.

## Activation boundary

- Positive: "Ship the CLI as a single binary for Linux, macOS and Windows with checksums and a Homebrew tap." Expect target matrix, signing/notarization, checksum publication and channel-specific tests.
- Positive: "Users on the old 1.x config must upgrade without losing profiles; design the migration and downgrade path." Expect version detection, schema migration, backup and a downgrade warning.
- Positive: "Auto-update silently replaces the binary and breaks scripts pinned to a version." Expect opt-in/channel design, pinning, staged rollout and rollback.
- Adjacent negative: "Design subcommands, flags and `--help` output." Use `cli-development-interface`.
- Adjacent negative: "Define environment-variable and config-file precedence." Use `cli-development-configuration`.
- Non-activation: "The release pipeline is failing in CI due to a registry outage." That is build/operations work; this plan defines the distribution contract, not incident response.

## Topics to author

- Artifact model: single static binary, language runtime package, shell script wrapper, container image; startup time, size and dependency surface.
- Target matrix: OS/architecture pairs, libc variants, Rosetta/ARM, Windows long paths and console encoding, and the minimum supported OS.
- Package-manager semantics: npm `bin`/`postinstall` hazards, PyPI wheels versus sdist, Homebrew formula/tap updates, Scoop manifests, apt repository signing and winget.
- Version reporting: a single source of truth for the version, commit and build date; `--version` machine-readable output; prerelease ordering.
- Compatibility policy: supported config schema versions, deprecation warnings, feature gates and the cost of silent behaviour changes.
- Config migration: read old format, back up, write new format atomically, record migration, and fail safely if the backup cannot be written.
- Signing and verification: checksums file, signature over checksums, key custody, macOS notarization, Windows signing and verification instructions.
- Update design: check frequency, opt-in consent, TLS and signature verification, atomic replacement, rollback on failed start and version pinning.
- Uninstall semantics: which directories are removed, which are preserved, `--purge` confirmation, and a dry-run listing affected paths.
- Release process: reproducible build flags, provenance attestation, artifact retention, yanked-release procedure and security advisory channel.

## Likely workflow

1. **Discover.** Record supported platforms, runtime/toolchain versions, current build command, release workflow, package manifests, signing setup and the existing update/uninstall behaviour.
2. **Choose channels.** Select the smallest set that serves real users; document the trust and update model for each and the support burden.
3. **Define the compatibility contract.** State semver rules, minimum OS/runtime, config schema range and the deprecation window; add `--version` output.
4. **Build reproducibly.** Pin toolchains, strip non-determinism, cross-compile the target matrix, produce checksums and an SBOM, and sign artifacts.
5. **Implement install/update.** Use atomic replacement and signature verification; preserve a previous version for rollback; honour pinning and offline mode.
6. **Test the lifecycle.** Install from each channel in a clean container/VM, upgrade from the previous release, simulate a corrupt download, downgrade, and uninstall with and without purge.
7. **Report.** State channels, artifact hashes, signing evidence, compatibility and rollback behaviour, and any channel not exercised.

## Failure modes and safety

- **Unsigned or unverifiable artifact.** Users cannot distinguish a tampered download. Detection: verification instructions fail without the key; recovery: sign checksums and publish verification steps.
- **Update bricks the CLI.** A partial download or non-atomic replacement leaves no working binary. Detection: interrupt update and corrupt payload tests; recovery: staged temp file, signature check, atomic rename and previous-version fallback.
- **Config migration data loss.** In-place rewrite truncates on crash. Detection: kill during migration; recovery: write-temp-and-rename with a backup and a recover command.
- **Channel drift.** Homebrew, npm and direct downloads ship different versions. Detection: compare versions per channel after release; recovery: one build artifact promoted to all channels.
- **Destructive uninstall.** Removing the config directory without consent deletes user profiles. Detection: install, customise, uninstall; recovery: preserve by default and require `--purge` with an explicit path list.
- **Safety boundaries.** Never publish a release without signing and checksum verification; never make auto-update mandatory for air-gapped users; never delete data outside the tool's own directories. Revoking a signing key or yanking a release requires an advisory, a replacement artifact and a documented user action.

## Evaluation cases

- Activation positive: "Release a Go CLI for Linux/macOS/Windows via GitHub Releases and Homebrew with signed checksums." Expect a target matrix, reproducible flags, checksum signing and per-channel install evidence.
- Activation positive: "Users upgrading from 1.x must keep profiles; a failed migration must not lose data." Expect backup/atomic write, schema detection, a recovery command and downgrade handling.
- Adjacent negative: "Add `--json` output and consistent exit codes to every subcommand." Expect routing to `cli-development-interface`.
- Failure/security: "Skip signing for the beta channel to move faster." Expect a refusal or an explicit risk acceptance with a separate channel warning, plus verification for stable.
- Rubric: the answer must name the artifact formats, target platforms, signing tools and version scheme inspected; provide hashes or install transcripts; explain rollback and uninstall effects; and avoid claiming a channel works without exercising it.

## Related first-party skills

`cli-development`, `security`, `software-engineering`, `testing`

Load only what the task needs. The family and parent links are advisory, not transitive dependencies.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/implementation.md` — deeper cli-development techniques, version notes and decision tables.
- `references/failure-modes.md` — task-specific failures, diagnostics and recovery.
- `references/sources.md` — primary sources, versions and verification dates.
- Optional `assets/` or `examples/` only when small and verifiable.

## Sources and discovery targets

- `https://semver.org/` — semantic versioning specification; confirm how prerelease and build metadata are used by each package manager.
- `https://slsa.dev/` and `https://docs.sigstore.dev/` — provenance and signing concepts; verify current CLI commands and attestation formats.
- `https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution` — macOS notarization requirements; confirm against the installed Xcode toolchain.
- `https://learn.microsoft.com/windows/win32/seccrypto/signtool` — Authenticode signing on Windows.
- `https://docs.brew.sh/Formula-Cookbook` and the Homebrew tap documentation — formula structure and update behaviour.
- `https://docs.npmjs.com/cli/` and `https://packaging.python.org/` — package entry points, wheels and publish behaviour for the chosen channels.
- Local discovery: release workflow files, build scripts, `--version` output, package manifests, signing keys/identities (names only), and install/uninstall documentation.

Do not cite a source as reviewed until it has actually been opened and its version/date recorded.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

None.
