---
name: tauri-release
description: "Use when shipping a Tauri app: choosing bundle targets per platform, configuring code signing and notarization, producing signed updater artifacts, building cross-platform in CI, testing installers, and planning rollback. Discovers the Tauri major, bundle configuration and signing material before changing a release."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: tauri
  category: mobile-desktop
  kind: capability
---

# Tauri release

## Purpose and activation

Turn a working Tauri application into signed, installable artifacts for each platform, with a trustworthy update path and a rollback plan. Tauri builds through its CLI (`tauri build`, `tauri bundle`, `tauri android build`, `tauri ios build`), producing platform-specific bundles: `.deb`, `.rpm`, AppImage, Snap or Flatpak on Linux; `.app` and `.dmg` on macOS; MSI and NSIS installers on Windows. Most platforms require code signing, and the updater requires its own signature regardless of platform signing.

The outcome is a release that names each artifact, its signature and notarization state, the updater manifest and key, the CI job that produced it, and what happens if the release must be withdrawn.

Activate when:

- configuring `bundle.targets`, icons, identifier or installer formats;
- setting up macOS signing/notarization, Windows signing, or Linux package signing;
- enabling or debugging the updater and its signed artifacts;
- building a CI matrix for Windows, macOS and Linux;
- testing installers, upgrades or rollback.

Deactivate for code defects (`tauri-architecture`), capability mistakes (`tauri-security`), or generic pipeline design (`devops-ci-cd`).

## When not to use

- **Command, state, event or window bugs:** use `tauri-architecture`.
- **Capability, CSP, asset-protocol or updater trust model:** use `tauri-security`; this skill handles the artifacts and distribution.
- **Rust compile errors, MSRV or Cargo features:** use `rust-tooling`.
- **Frontend build errors:** use the matching `frontend*` skill.
- **Runner provisioning, cloud infrastructure or deployment environments:** use `devops`, `devops-ci-cd`, `devops-deployment`.
- **Incident response for a bad release:** use `reliability-incident-response` and `reliability-rollback` alongside the Tauri-specific steps below.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Tauri major and CLI | `src-tauri/Cargo.toml`, `package.json` (`@tauri-apps/cli`), `Cargo.lock`, `tauri --version`. Current core line on 2026-12-08: 2.13.0. |
| App identity | `identifier`, `productName`, top-level `version` (or `src-tauri/Cargo.toml` package version), `mainBinaryName`. |
| Bundle config | `bundle.targets`, `bundle.icon`, per-platform sections (`bundle.linux.deb`, `bundle.macOS`, `bundle.windows`), `createUpdaterArtifacts`. |
| Updater | `plugins.updater.pubkey`, `endpoints`, `windows.installMode`, and where the private key lives (CI secret, never the repo). |
| Signing material | macOS certificate identity and notarization credentials; Windows certificate thumbprint or `signCommand`; Linux signing setup. Check they exist without printing secrets. |
| CI | Workflow matrix, runner OS versions, Rust and Node setup, platform libraries, caches, artifact upload, release action (`tauri-action`). |
| Platform libraries | Linux WebKitGTK 4.1/GTK development packages; Windows MSVC tools and WebView2; macOS Xcode command-line tools. |
| Targets | Which OS/arch actually ship (x86_64, aarch64, universal macOS), and which installer formats users receive. |
| Tests | Mock-runtime unit/integration tests, WebDriver E2E, and manual install/upgrade checks per platform. |
| Acceptance | A named artifact that installs, launches, is correctly signed, and updates or rolls back as intended. |

If the bundle configuration or signing state cannot be established, stop before producing or publishing anything.

## Workflow

1. **State the release outcome.** Name the platforms, architectures, installer formats, version and update channel.
2. **Discover.** Complete the table. Read the existing release workflow and `tauri.conf.json` before editing.
3. **Separate the concerns.** Bundle content, platform signing, updater signing, CI production and rollback are independent; keep each change verifiable.
4. **Configure the bundle.** Choose only the targets you distribute. Pin the identifier and version. Include icons for each platform.
5. **Configure signing.** Platform signing proves the publisher; updater signing proves the update. They use different keys. Store both outside the repository.
6. **Build on each platform.** Cross-compiling desktop bundles is limited; build Windows on Windows, macOS on macOS, Linux on Linux (or the documented Docker/runner equivalents).
7. **Test the artifact.** Install, launch, exercise the WebView and IPC, then upgrade from the previous version and verify the signature.
8. **Plan rollback.** Know how to withdraw the update manifest, keep the previous installers, and decide whether downgrades are allowed.
9. **Report.** List each artifact, signature, notarization state, updater manifest, CI run and what was not tested.

### Release decision table

| Question | Guidance |
|---|---|
| Which installer? | Windows: NSIS for per-user simplicity, MSI for enterprise/managed installs. macOS: DMG for direct download, App Store for the store. Linux: prefer your distribution's package plus AppImage; Flatpak/Snap when the store matters. |
| Where to build? | On each target OS, or in documented containers for Linux. Build Linux on the oldest base system you support to keep glibc compatible. |
| Which signing? | macOS Developer ID + notarization for direct distribution; Windows OV/EV or Azure trusted signing; updater signature on every platform. |
| Update channel? | Separate endpoints per channel (stable/beta), and a manifest you control. |
| Rollback? | Keep the previous artifacts, serve an older manifest deliberately, and only allow downgrades through the updater's version comparator. |

## Correctness, security and operations

- **Two different signatures.** Platform code signing (Authenticode/Apple) and the Tauri updater signature are independent. Losing the updater private key means existing installs can never be updated. Back it up securely.
- **Never commit keys or passwords.** Use CI secret storage or a hardware-backed signer. Redact secrets from logs.
- **Build Linux on the oldest supported base.** Newer glibc on the build host raises the runtime requirement and breaks older distributions.
- **Match WebView availability.** WebView2 on Windows, WKWebView on macOS, WebKitGTK 4.1 on Linux. Test the installers on the minimum OS you support.
- **Version discipline.** The app version and the updater manifest must agree. A `0.0.0` placeholder or mismatched `Cargo.toml`/`package.json` version produces wrong update comparisons.
- **Sign then bundle.** Signing must happen before the artifact is hashed for the updater; rebuilding after signing invalidates the signature.
- **Notarize macOS artifacts.** Developer ID apps need notarization and stapling; ad-hoc signing only helps local ARM execution and still triggers Gatekeeper warnings.
- **Pin CI actions and toolchains.** Floating actions and toolchains make a release unreproducible and increase supply-chain risk.
- **Keep update metadata valid.** Tauri validates the whole updater JSON before the version, so one broken platform entry can block all updates.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Updater rejects the bundle | Missing `.sig` or public-key mismatch | Confirm `createUpdaterArtifacts`, `pubkey`, and that the private key used for signing matches. Signatures cannot be disabled. |
| macOS app is "damaged" | Gatekeeper after download | Sign with a valid Developer ID and notarize/staple; verify with `codesign`/`spctl`. |
| Windows SmartScreen blocks the installer | Unsigned or low reputation | Sign every release with the same certificate; reputation accrues; consider Azure trusted signing. |
| Linux binary fails on older distro | glibc version error | Rebuild on the oldest supported base system. |
| Windows build fails on Linux/macOS | Default signer only works on Windows | Configure a custom `signCommand` when cross-signing. |
| WebView missing on a user machine | Blank window | Windows installer can bootstrap WebView2; document the requirement. |
| Update installs but app won't start | Bad artifact or missing dependency | Test the installed artifact, not just the build output; keep the previous version. |
| Rollback loops | Manifest still serves the newer version | Withdraw or repoint the manifest; use a version comparator only with a deliberate downgrade policy. |
| Wrong architecture | Installer runs under emulation or fails | Check the target triple and artifact name; build per architecture or a universal macOS binary. |

If the signing identity, notarization credential or a platform runner is unavailable, stop and report it. Never claim an artifact was signed, notarized or installed when it was not.

## Verification and completion criteria

```bash
# local build and bundle
npm run tauri build
ls -R src-tauri/target/release/bundle

# split the steps when you need custom bundles
npm run tauri build -- --no-bundle
npm run tauri bundle -- --bundles app,dmg

# signing evidence (macOS)
codesign --verify --deep --strict --verbose=2 "/Applications/<App>.app"
spctl --assess --type execute --verbose=4 "/Applications/<App>.app"

# Windows (PowerShell)
Get-AuthenticodeSignature .\src-tauri\target\release\bundle\nsis\<App>_x64-setup.exe
```

Add the task-specific checks: install on a clean VM, launch, invoke a privileged command, upgrade from the previous release, verify the updater signature, and (in a safe environment) exercise a rollback.

Complete when:

- every shipped artifact is named with platform, architecture and format;
- platform signing and notarization state is reported per artifact;
- updater artifacts and the manifest are signed with the configured public key;
- the CI matrix that produced them is recorded;
- install, launch and upgrade were tested on each shipped platform, or the gaps are named;
- the rollback path is documented and the key custody is stated;
- no unrun build, signature or install is reported as passed.

## Related first-party skills

- `tauri` and `tauri-security` / `tauri-architecture` for the app itself, its capabilities and its IPC.
- `rust`, `rust-tooling` for the compiled core and Cargo/MSRV issues.
- `frontend` and `frontend-testing` for the web layer's build and tests.
- `devops`, `devops-ci-cd`, `devops-deployment`, `devops-release` for runners, pipelines and rollout.
- `security-secrets`, `security-supply-chain` for key custody and dependency trust.
- `testing`, `testing-end-to-end` for the test strategy around WebDriver.
- `reliability-incident-response`, `reliability-rollback` for a bad release in production.

## External recommendations

None. `catalog/external-skills.yaml` has no Tauri-specific entry as of 2026-12-08. Use the official Tauri distribution and signing documentation, and this repository's first-party skills.

## Sources

- Tauri, *Distribute* (`tauri build`, `--no-bundle`, `tauri bundle`, per-platform formats, signing required): https://tauri.app/distribute/. Accessed 2026-12-08.
- Tauri, *macOS Code Signing* (identity, `APPLE_CERTIFICATE`, notarization variables, ad-hoc signing): https://tauri.app/distribute/sign/macos/. Accessed 2026-12-08.
- Tauri, *Windows Code Signing* (`certificateThumbprint`, `digestAlgorithm`, `timestampUrl`, Azure Key Vault, `signCommand`): https://tauri.app/distribute/sign/windows/. Accessed 2026-12-08.
- Tauri, *Updater* (`createUpdaterArtifacts`, `pubkey`, `endpoints`, signatures, `installMode`, downgrade comparator): https://tauri.app/plugin/updater/. Accessed 2026-12-08.
- Tauri, *Debian* (build on the oldest supported base system; WebKitGTK 4.1 packages): https://tauri.app/distribute/debian/. Accessed 2026-12-08.
- Tauri, *Tests* (mock runtime, WebDriver, tauri-action): https://tauri.app/develop/tests/. Accessed 2026-12-08.
- Tauri, *Tauri Core Releases* (2.13.0, 2026-11-28): https://tauri.app/release/core/. Accessed 2026-12-08.
- Tauri, *Upgrade from Tauri 1.0* (updater is a plugin in v2; `createUpdaterArtifacts` migration): https://tauri.app/start/migrate/from-tauri-1/. Accessed 2026-12-08.
- Rust, *Announcing Rust 1.100.1* (2026-11-27): https://blog.rust-lang.org/2026/11/27/Rust-1.100.1/. Accessed 2026-12-08.

## Reference map

| File | Load when |
|---|---|
| [Bundling and platforms](references/bundling-and-platforms.md) | Choosing installer formats, configuring `bundle`, and handling platform WebView and library differences |
| [Signing and updater](references/signing-and-updater.md) | Setting up platform signing, notarization, updater keys, manifests and rollback |
| [CI and testing](references/ci-and-testing.md) | Building a cross-platform matrix and testing installers, upgrades and E2E |
| [Failure modes](references/failure-modes.md) | Diagnosing unsigned, unnotarized, rejected or non-installing artifacts |
| [Sources](references/sources.md) | Checking the exact Tauri/Rust page, version and date behind a claim |
