---
name: electron-release
description: "Use when taking an Electron app from source to installed users: choosing Electron Forge or electron-builder, configuring makers/targets, code signing for Windows and macOS, notarizing macOS builds, publishing update metadata, managing release channels, or adding a packaged smoke test and rollback. Activates on packaging, signing, auto-update, channel and release-pipeline questions rather than on renderer or IPC design."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: electron
  category: mobile-desktop
  kind: capability
---

# Electron release

An Electron release is not a build artifact alone. It is a signed, notarized, versioned bundle plus update metadata plus a channel strategy plus a way to undo it. Most release incidents come from a pipeline that worked on one machine, on one platform, unsigned or without a rollback path.

## Purpose and activation

Produce a release plan or review that names the packaging tool and targets, the signing and notarization path per platform, the update mechanism and channel layout, the smoke test of the packaged artifact, and the rollback procedure.

Activate when:

- setting up or migrating packaging (Electron Forge vs electron-builder);
- configuring makers/targets for Windows, macOS or Linux;
- wiring code signing or macOS notarization;
- publishing to GitHub Releases, S3, a static host or a private update server;
- defining channels (stable/beta/nightly), staged rollout or a kill switch;
- adding packaged smoke tests to CI;
- debugging "works in dev, broken when installed" or an update loop.

Use `electron-architecture` for the in-app updater design and `electron-security` for fuses, signing as a trust boundary, and hardening.

## When not to use

- In-app IPC, window lifecycle or updater state ownership: use `electron-architecture`.
- Sandbox, CSP, navigation, permission or IPC validation hardening: use `electron-security`.
- Broad unclassified Electron work: start at `electron`.
- CI/CD platform mechanics, runners and secrets management: pair with `devops-ci-cd`, `github-actions-workflows`, `devops-deployment`.
- Credentials, certificates and key storage policy: pair with `security-secrets`.
- App Store submission policy details: consult Apple's or Microsoft's current documentation directly.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Version | Installed Electron, Chromium and Node; app version in `package.json` and how it is bumped; git tag scheme. |
| Packaging tool | Electron Forge (`forge.config.*`), electron-builder (`electron-builder.*`), or custom `@electron/packager`. Record its version. |
| Makers / targets | Forge makers (Squirrel.Windows, WiX MSI, ZIP, DMG, PKG, DEB, RPM, Flatpak, Snap, AppX) or Builder targets (NSIS, MSI, DMG, PKG, AppImage, deb, rpm, snap). |
| Platforms built | Which OS each artifact is built on, architecture matrix (x64/arm64/universal), CI runners. |
| Signing | Windows method (Azure Artifact Signing with OV or EV, or cloud HSM), macOS certificate identity, keychain on CI, Linux identity. |
| Notarization | macOS: credentials (Apple ID or API key), tooling (`@electron/notarize`, `notarytool`), staple step. |
| Publishing | Where artifacts and metadata go (GitHub Releases, S3, static storage, update server), authentication. |
| Update mechanism | `autoUpdater`, `update-electron-app`, `electron-updater`, feed URL, channel field, staged rollout. |
| Smoke test | Is the packaged artifact launched and exercised in CI? On which platforms? |
| Rollback | How a bad release is withdrawn, how channels are repointed, whether clients can downgrade. |
| Acceptance | A signed, installed artifact that launches and updates on a staging feed. |

## Workflow

1. **State the outcome.** Which platforms, which channels, and what "released" means (installable, signed, updatable, smoke-tested).
2. **Discover** the existing pipeline and record versions. Do not replace a working pipeline without a reason.
3. **Choose the pipeline deliberately.** Forge is the official, integrated toolchain; electron-builder has broad target support and its own updater. Choose based on existing config, targets and update needs, not fashion.
4. **Define targets and matrix.** Platform × architecture × channel. Record which combinations are built and which are untested.
5. **Sign everything that ships.** App binaries and installers. Plan certificate availability, CI secrets and timestamping.
6. **Notarize macOS.** Sign, submit, wait, staple, verify with Gatekeeper.
7. **Publish artifacts and metadata atomically.** Never point clients at a half-uploaded release. Keep the previous version available.
8. **Set channels and rollout.** Stable first, then staged percentage or beta; include a kill switch.
9. **Smoke-test the installed artifact.** Launch, perform a core action, update from the previous version, restart.
10. **Document rollback.** Who can withdraw a release, how fast, and what users see.
11. **Verify and report.** Distinguish what ran on which platform from what was reasoned.

## Correctness, security and operations

- **Signing is identity.** Windows signing has required hardware key storage since June 2023, and OV or EV certificates both work; since 2024 EV no longer grants instant SmartScreen reputation, so reputation accrues per publisher and artifact over time. Cloud HSM services such as Azure Artifact Signing (formerly Trusted Signing) are common. macOS requires a Developer ID certificate for distribution outside the App Store. Protect keys, and never print secrets in logs.
- **macOS notarization is mandatory for smooth distribution.** Gatekeeper blocks unsigned or un-notarized apps. Sign with hardened runtime, notarize, staple, and verify.
- **Squirrel.Mac requires a signed app** for auto-update to work at all.
- **Version monotonicity.** The app compares versions; a reused or lower version breaks updates. Derive from one source and tag consistently.
- **Channel separation.** A beta artifact published to the stable feed reaches everyone. Keep feeds, metadata and credentials separate.
- **Atomic publish.** Upload artifacts, then metadata; a client should never see metadata for a missing binary.
- **Reproducibility.** Pin toolchain and Electron versions; lock native rebuild steps.
- **Fuses and asar are release decisions.** Flip fuses and validate asar integrity as part of the release, not ad hoc (details with `electron-security`).
- **Do not test releases with production users.** Use a staging feed and a staging signature.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Works in dev, fails installed | Asar paths, `asarUnpack` for native binaries, resources not bundled, `__dirname`, missing env. Reproduce with the packaged artifact. |
| macOS app "is damaged" | Signing/notarization/staple missing or invalid. Re-sign, notarize, staple, verify with `spctl`/Gatekeeper. |
| Windows SmartScreen warning | Unsigned or un-reputed signature. Sign with OV or EV (or Azure Artifact Signing) and build reputation over time. |
| Update loop | Version not bumped, same artifact served, wrong channel metadata. Fix versioning and feed contents. |
| Update never applies | Unsigned macOS app, wrong feed URL, missing metadata, app not packaged. Check updater logs. |
| Broken release reached users | Withdraw the artifact, repoint the channel, publish a fixed higher version, tell users. |
| Architecture mismatch | Wrong `arch` or universal build; native modules built for one arch. Build and test the matrix. |
| Notarization fails | Inspect the notary log; common causes are unsigned nested binaries, missing entitlements, or forbidden API usage. |
| No credentials or platform runner available | Report `blocked`; do not claim a signed artifact was produced. |

## Verification and completion criteria

```bash
# Forge
pnpm package
pnpm make
pnpm publish --dry-run

# electron-builder equivalents
pnpm exec electron-builder --dir
pnpm exec electron-builder --publish never
```

Platform checks:

```bash
# macOS
codesign --verify --deep --strict --verbose=2 "MyApp.app"
spctl --assess --type execute --verbose "MyApp.app"
xcrun stapler validate "MyApp.app"

# Windows (signtool available from the SDK)
signtool verify /pa /v "MyApp Setup.exe"
```

Then install the artifact on a clean machine or runner, launch it, perform a core action, update from the previous version on a staging feed, restart, and confirm the version. Record which platforms were actually exercised.

Complete when targets and matrix are explicit, signing and notarization are verified per platform (or marked not run), update metadata and channels are correct, the installed artifact passed a smoke test, rollback is documented, and residual risk is listed.

## Related first-party skills

- `electron` — family entry point.
- `electron-architecture` — in-app updater design, window lifecycle, IPC.
- `electron-security` — fuses, asar integrity, signing as a trust boundary.
- `devops-ci-cd`, `github-actions-workflows`, `devops-deployment` — pipeline, runners, secrets and distribution.
- `security-secrets` — certificate, token and signing-key handling.
- `testing-end-to-end` — packaged smoke-test harness design.

Load only what the task needs; related links are advisory, not transitive.

## External recommendations

None. No Electron-specific recommendation exists in `catalog/external-skills.yaml`. Use the official Electron, Forge and electron-builder documentation and this family. Recommendations are optional, disabled by default and never bundled.

## Sources

- Electron documentation, *Code Signing* (v45.6.2), checked 2026-12-08: https://www.electronjs.org/docs/latest/tutorial/code-signing
- Electron documentation, *Updating Applications* (v45.6.2), checked 2026-12-08: https://www.electronjs.org/docs/latest/tutorial/updates
- Electron documentation, *Distributing Apps With Electron Forge* (v45.6.2), checked 2026-12-08: https://www.electronjs.org/docs/latest/tutorial/forge-overview
- Electron documentation, *Electron Releases* (support policy), checked 2026-12-08: https://www.electronjs.org/docs/latest/tutorial/electron-timelines
- Electron releases feed, checked 2026-12-08: https://releases.electronjs.org/releases.json

The dated register is in [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Packaging](references/packaging.md) | Choosing Forge vs Builder, configuring makers/targets and the build matrix. |
| [Signing and notarization](references/signing-and-notarization.md) | Wiring Windows signing and macOS sign/notarize/staple on CI. |
| [Auto-update and channels](references/auto-update-and-channels.md) | Publishing metadata, channel layout, staged rollout and rollback. |
| [Failure modes](references/failure-modes.md) | Diagnosing install, signing, notarization or update failures. |
| [Sources](references/sources.md) | Verifying a version, URL or claim. |
