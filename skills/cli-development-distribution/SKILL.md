---
name: cli-development-distribution
description: "Design and verify how a command-line tool reaches users and keeps working: artifact format, OS and architecture matrix, package-manager channels, checksums and signatures, macOS notarization, Windows signing, shell completions, version and compatibility policy, config migration, opt-in updates, and uninstall that preserves user data. Use when releasing a CLI, adding an install channel, changing update behavior, or planning a safe major upgrade. Does not own command grammar, config semantics, or runtime logging."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: cli-development
  category: developer-tooling
  kind: capability
---

# CLI distribution

Distribution is the contract between a built artifact and a machine you do not control. The goal is one reproducible artifact per platform, promoted consistently to every channel, verifiable by the user, upgradeable without data loss, and removable without surprises.

## Purpose and activation

Activate when the task concerns getting the tool onto a machine or moving it between versions:

- choosing between a single binary, a runtime package, a container image, or a system package;
- adding Homebrew, npm, PyPI, apt/rpm, Scoop/winget, Cargo, Go module, or container distribution;
- signing, notarizing, checksums, SBOM, or provenance;
- shell completions, man pages, PATH placement, or coexisting versions;
- a version policy, `--version` output, config schema migration, or downgrade;
- auto-update, update checks, release channels, pinning, or air-gapped installs;
- uninstall behavior and residual configuration or cache.

Outcome: a documented artifact and channel matrix, a signing and verification path, a compatibility and migration contract, and a lifecycle test plan covering install, upgrade, failed upgrade, downgrade, and uninstall.

## When not to use

- Command names, flags, help text, and exit-code vocabulary belong to `cli-development-interface`.
- Config file syntax, precedence, profiles, and env handling belong to `cli-development-configuration`.
- Runtime logging, cancellation, idempotency, telemetry, and support bundles belong to `cli-development-operations`.
- A failing CI pipeline, registry outage, or compromised release account is incident work. Use `devops-release`, `security-supply-chain`, and `reliability-incident-response`.
- Application packaging for a server or container platform belongs to `docker-images` or `devops-deployment`; this skill owns the CLI artifact contract.
- Legal review of a license or export-control question is not decided here.

Publishing, signing with a real identity, and changing a release channel are user actions. Prepare and verify the steps; do not perform them without explicit approval.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Language and toolchain | Compiler/interpreter version, build command, CGO or native-addon use, static versus dynamic linking, cross-compilation support. |
| Artifact today | Binary, script, runtime package, container, or installer; size, startup cost, runtime dependency. |
| Target matrix | OS and architecture pairs, libc variants, minimum OS, Rosetta/ARM, Windows console and long-path constraints. |
| Channels | Existing package manifests, taps, registries, repositories, container registries, and who owns each. |
| Version source | Manifest, generated version module, git tag, commit and build date; how `--version` is produced. |
| Compatibility | Config schema versions, public flags, output formats, minimum runtime, deprecation window, downgrade expectations. |
| Signing | Checksum process, key or identity names only, notarization setup, Windows certificate source, Sigstore use, secret storage. |
| Release workflow | Build reproducibility, artifact retention, provenance, advisory channel, yank procedure. |
| Update and uninstall | Check frequency, consent, staged rollout, rollback, install directories, PATH changes, purge behavior. |
| Tests | Clean-machine install, previous-version upgrade, corrupt download, downgrade, uninstall with and without purge. |

Record the artifact formats and versions actually in use. Do not assume a Go binary, an npm package, or a Homebrew tap because the project is written in a particular language.

## Workflow

1. **Choose the artifact model.** Pick the smallest surface that serves real users. A single binary avoids a runtime dependency but multiplies signing and platform work; a runtime package is easy to publish but inherits interpreter and dependency risk; a container is reproducible but not a desktop install.

   | Model | Choose when | Main cost |
   |---|---|---|
   | Single native binary | Users need no runtime, or the tool must run in minimal images | Per-platform builds, libc and architecture matrix, signing/notarization |
   | Runtime package | The ecosystem already installs the runtime and expects a package manager | Entry-point, shebang, dependency resolution, global PATH behavior |
   | Wrapper script | A thin launcher over a runtime or downloaded binary is acceptable | Shell portability, PATH and quoting hazards, runtime prerequisite |
   | Container image | The tool runs in CI or a server and immutability matters | Registry trust, image size, no host integration |
   | System package | Distro integration, man pages, and repository trust matter | Repository signing, slow release propagation, packaging policy |

2. **Define the target matrix explicitly.** List every OS/arch pair and the minimum OS or libc. Decide whether Alpine/musl, macOS x64, Windows arm64, and 32-bit targets are supported, untested, or refused. For Node.js single executable applications, the current documentation states tested support on Windows, macOS arm64 only, and Linux except Alpine and s390x, with active-development stability; treat that as a constraint to verify, not a universal promise.
3. **Establish one version source.** Derive the version, commit, and build date from one place and inject them at build time. `--version` must be offline, deterministic, and machine-parseable; if Commander 15.1.0 is installed, `.version()` adds `-V, --version` by default, but confirm the project's chosen flags. Never make `--version` perform an update check.
4. **Write the compatibility contract.** State semver rules, supported config schema versions, minimum runtime and OS, deprecation window, and what a downgrade does. SemVer 2.0.0 treats a breaking public change as a major version; config schema and output format are part of the public API even when the language API is unchanged.
5. **Build reproducibly.** Pin the toolchain and dependencies, remove timestamps and absolute paths, use the same inputs for every architecture, and record the build command. Generate a checksum manifest and, where supported, an SBOM and provenance attestation. SLSA v1.2 is the current specification; v1.1 is retired, so cite the level and version rather than saying "SLSA compliant".
6. **Sign at the right layer.** Publish SHA-256 checksums, sign the checksum manifest, and publish verification instructions. Sigstore `cosign sign-blob` supports keyless or key-based signing and a bundle containing the signature, certificate, and transparency-log proof; use the installed release's documented verification command. On macOS, sign with a Developer ID identity and notarize; on Windows, use Authenticode with a trusted certificate and timestamp. Key custody is a security decision, not a build detail.
7. **Design install and discovery.** Install only into the tool's own directories or the package manager's prefix. Place the executable on `PATH`, install shell completions and man pages, and record what was written. npm `bin` entries are linked on Unix and create a `.cmd` shim on Windows; the target file needs a shebang. `man`, `os`, `cpu`, and `libc` metadata help the package manager refuse an incompatible host.
8. **Make upgrades safe.** Detect the config schema before writing, back up the old file, write the new one atomically, and record the migration. If the backup cannot be written, stop before changing anything. Preserve the previous binary or artifact until the new one starts successfully. Define downgrade behavior: restore backup, refuse with a clear error, or provide an explicit recovery command.
9. **Bound auto-update.** Updates are opt-in or clearly disclosed, verified before execution, staged by channel, and pin-aware. Replace atomically through a temporary file in the same directory. Keep a previous version for rollback. Air-gapped and offline users must be able to disable checks and install from an archive.
10. **Design uninstall.** Remove the binary, completions, and man pages; preserve config, cache, credentials, and user data by default. Provide `--purge` with an explicit list of paths and a dry run. State what remains and where it lives.
11. **Test the lifecycle per channel.** Install in a clean container or VM, run a real command, upgrade from the previous release, interrupt and corrupt a download, downgrade, and uninstall both ways. Compare the version reported by every channel after release.
12. **Report evidence.** List channels, artifact hashes, signing identity names (not secrets), target matrix, compatibility statement, and every channel or platform not exercised.

### Release-channel checklist

| Control | Stable | Beta / nightly |
|---|---|---|
| Signature required | Yes | Yes; never skip signing to move faster |
| Checksums published | Yes | Yes |
| Version ordering | SemVer release | Pre-release identifiers with lower precedence |
| Default install | Yes | No; explicit opt-in |
| Rollback artifact retained | Yes | Yes, with an expiry policy |
| User warning | Normal | Prominent channel and support boundary |
| Advisory path | Required | Required |

## Correctness, security and operations

**Correctness**

- One build artifact should be promoted to every channel; rebuilding per channel causes drift. Compare the reported version and hash after publishing.
- A checksum verifies integrity, not authorship. Sign the manifest and verify the signature before trusting the hash.
- Config migration must be idempotent: running it twice must not corrupt the file or lose fields added by a newer minor.
- `--version` and `--help` must work without network, config, or a valid license, because support and scripts use them first.

**Security**

- Never publish an unsigned stable artifact, and never disable notarization or TLS verification to unblock a release. If a channel cannot be signed, mark it clearly and restrict its audience.
- Store signing keys in a hardware token, KMS, or CI identity; never in the repository, build log, or artifact. Record key owners and rotation.
- Publish provenance that identifies the source revision and builder. Provenance attests origin, not safety.
- Protect the release account with strong authentication. A yanked release needs an advisory, a replacement, and user instructions; it is not a silent delete.
- Review install scripts. npm lifecycle scripts and `postinstall` downloads execute with user privileges; prefer shipping built artifacts and using `--ignore-scripts` where supportable.

**Performance and size**

- Measure download size, install time, and startup after install. A single binary may be larger but start faster than a runtime package with a deep import graph.
- Compress archives, avoid shipping source maps and test fixtures, and keep debug symbols in a separate artifact.
- Do not claim a size or startup improvement without a before-and-after measurement on the target platform.

**Operations and supportability**

- Keep artifacts and checksums for every supported version; document retention and the yank procedure.
- Publish a machine-readable release manifest (version, channel, hashes, minimum OS) so installers and support tools do not scrape HTML.
- Provide an offline install path and a mirror configuration for restricted networks.
- Record the exact commands used for install, upgrade, and uninstall in the release notes.

Version-dependent advice: artifact support, signing tools, notarization requirements, package-manager metadata, and single-executable platform coverage vary by toolchain and OS release. Verify the installed versions and the vendor documentation for the target date.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Artifact cannot be verified | Sign the checksum manifest, publish the verification steps, and test them from a clean machine. |
| Update bricks the CLI | Download to a temp file, verify, rename atomically, keep the previous binary, and fall back on failed startup. |
| Config migration truncates the file | Write temp, back up, fsync where required, rename; add a recovery command and a kill-during-migration test. |
| Channel drift | Promote one artifact; compare version and hash per channel after release. |
| Uninstall deletes profiles | Preserve by default; require `--purge` with a dry-run path list and explicit confirmation. |
| Wrong libc or architecture installed | Declare `os`, `cpu`, `libc`, and minimum OS; test the package manager's refusal path. |
| macOS blocks the binary | Sign with the expected identity, notarize, and staple/verify with the installed Xcode toolchain; document quarantine behavior. |
| Windows SmartScreen warning | Use a trusted Authenticode certificate, timestamp the signature, and publish verification instructions. |
| Completions stale after upgrade | Regenerate on install or expose a `completion` command; version the generated script. |
| Checksum mismatch after mirror download | Stop, report the mirror and expected hash, and retry from the canonical source; never bypass verification. |
| Revoked or expired signing key | Publish an advisory, rotate, re-sign supported artifacts, and give users a verification path for old releases. |

Report blocked work explicitly: no signing identity available, no clean VM for a channel, a package-manager policy that forbids the artifact, or an unverified notarization requirement.

## Verification and completion criteria

Use the project's commands and preserve output. These are patterns, not claims that they were run here:

```bash
sha256sum -c checksums.txt
mycli --version
mycli --help
brew audit --strict --online <formula>     # when Homebrew is a channel
npm pack --dry-run                          # when npm is a channel
docker run --rm <image> mycli --version     # when a container is a channel
```

Add lifecycle evidence from a clean environment: install, run a representative command, upgrade from the previous release, interrupt the download, corrupt the payload, downgrade, uninstall, and uninstall with purge. Record the version and hash each channel serves.

Complete when:

- the artifact model, target matrix, minimum OS/runtime, and unsupported targets are documented;
- one version source feeds `--version`, the artifact metadata, and the release manifest;
- every stable artifact has a published checksum and a verified signature or notarization path;
- config migration backs up, writes atomically, is idempotent, and has a tested recovery path;
- updates are opt-in or disclosed, verified, atomic, pin-aware, and reversible;
- uninstall preserves user data by default and lists purge targets;
- each claimed channel has clean-machine install evidence, or is explicitly marked untested;
- the handoff lists hashes, signing identity names, compatibility promises, and residual risk.

## Related first-party skills

Load only what the task needs; genuinely planned IDs are marked `(planned)`.

- `cli-development` — family entry point for a release that spans interface, configuration, operations, and distribution.
- `cli-development-interface` — command grammar, help, output formats, and exit codes that distribution must preserve.
- `cli-development-configuration` — config schema, precedence, profiles, and migration inputs.
- `cli-development-operations` — runtime behavior after install, including update checks, logging, and cancellation.
- `security-supply-chain` — signing, provenance, dependency integrity, and release-account controls.
- `devops-release` and `devops-ci-cd` — release pipeline, artifact retention, and deployment gates.
- `nodejs-packaging` — npm file set, `bin`/`exports`, ESM/CJS shape, and consumer testing.
- `package-managers` (planned) — cross-ecosystem install and registry policy; use `nodejs-packaging` for npm specifics until it is available.
- `testing` and `testing-end-to-end` — lifecycle test design and clean-environment verification.
- `software-engineering` and `software-engineering-dependency-management` — risk gates and version policy.

## External recommendations

None. Official toolchain, package-manager, signing, and OS vendor documentation is authoritative. If the project already uses an external release or packaging skill, cite its exact ID and installed version, review its commands, and fall back to this skill and its references.

## Sources

- Node.js v26.14.0, *Single executable applications* — `--build-sea`, assets, VFS, native-addon limits and tested platform coverage; accessed 2026-12-08: https://nodejs.org/docs/latest-v26.x/api/single-executable-applications.html
- npm CLI v11.21.3, *package.json* — `bin`, `man`, `engines`, `os`, `cpu`, `libc`, `files`, and always-included files; accessed 2026-12-08: https://docs.npmjs.com/cli/v11/configuring-npm/package-json
- Homebrew, *Formula Cookbook* — formula versus cask, bottle, tap, `sha256`, test block and caveats; accessed 2026-12-08: https://docs.brew.sh/Formula-Cookbook
- Sigstore, *Signing Blobs* — `cosign sign-blob`, keyless and key-based signing, bundle contents, CI `--yes`; accessed 2026-12-08: https://docs.sigstore.dev/cosign/signing/signing_with_blobs/
- Microsoft Learn, *SignTool* — sign, timestamp and verify commands; `/fd` and `/td` required in current SDK builds, SHA-256 recommended; page updated 2026-11-20, accessed 2026-12-08: https://learn.microsoft.com/en-us/windows/win32/seccrypto/signtool
- Semantic Versioning 2.0.0 — major/minor/patch, pre-release precedence and deprecation; accessed 2026-12-08: https://semver.org/
- SLSA, *Specification* — v1.2 is current and v1.1 is retired; accessed 2026-12-08: https://slsa.dev/spec/v1.2/
- Commander.js 15.1.0 — version option and CLI behavior; accessed 2026-12-08: https://github.com/tj/commander.js

Apple's notarization documentation did not render in the authoring environment on 2026-12-08; confirm current notarization and stapling requirements against the installed Xcode toolchain before claiming them. Windows Authenticode steps should likewise be confirmed against the installed Windows SDK.

## Reference map

| File | Load when |
|---|---|
| [Packaging and channels](references/packaging-and-channels.md) | Choosing an artifact model, target matrix, package-manager metadata, or completions |
| [Signing and provenance](references/signing-and-provenance.md) | Checksums, Sigstore, macOS signing/notarization, Windows Authenticode, SBOM or provenance |
| [Updates and uninstall](references/updates-and-uninstall.md) | Version policy, config migration, auto-update, rollout, rollback, or removal semantics |
| [Failure modes](references/failure-modes.md) | An install, upgrade, signature, channel, or uninstall path is failing |
| [Sources](references/sources.md) | Checking the toolchain or vendor claim behind a distribution rule |
