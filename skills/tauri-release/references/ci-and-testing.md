# CI and testing

## Cross-platform build matrix

Desktop bundles are best built on their own OS. A typical matrix:

| Job | Runner | Produces |
|---|---|---|
| Linux | `ubuntu-22.04` (oldest supported baseline) | `.deb`, `.rpm`, AppImage |
| Windows | `windows-latest` | NSIS, MSI |
| macOS x86_64 | `macos-13` or an Intel runner | `.app`, `.dmg` |
| macOS arm64 | `macos-latest` (Apple Silicon) | `.app`, `.dmg` |
| Universal macOS | one job merging both | `universal` `.app`/`.dmg` |

Pin runner images rather than `-latest` when you need reproducible glibc/SDK baselines.

## Pipeline outline

```yaml
# shape only; adapt to the project
strategy:
  fail-fast: false
  matrix:
    include:
      - platform: ubuntu-22.04
        args: ''
      - platform: windows-latest
        args: ''
      - platform: macos-latest
        args: '--target aarch64-apple-darwin'
steps:
  - checkout
  - set up node + package manager (cached)
  - set up Rust (pinned toolchain, target)
  - install platform libraries (Linux only)
  - install frontend dependencies
  - run frontend tests and build
  - run cargo test/clippy
  - tauri-apps/tauri-action   # build, sign, upload, release
```

The official `tauri-action` handles building the bundle, creating a GitHub Release and uploading artifacts; it can also generate the updater JSON. Pin the action to a commit or released major.

## Secrets

Set certificates, passwords, updater keys and API tokens as CI secrets. Never echo them. Prefer short-lived or hardware-backed credentials where the platform supports it. A compromised CI runner can sign malicious releases even if it cannot read the key.

## Testing layers

| Layer | Tool | What it proves |
|---|---|---|
| Rust unit/integration | `cargo test` with Tauri's mock runtime | Commands, state and business logic without a native WebView |
| Frontend unit/component | the project's test runner (Vitest, Jest, Playwright component) | UI and IPC mocks |
| End-to-end | WebDriver via `tauri-driver` + WebdriverIO (or Appium for mobile) | A real built app drives a real WebView |
| Installer smoke | clean VM per platform | The artifact installs, launches and can be upgraded |
| Update test | previous released version → new manifest | Signature verification, install, relaunch, data retention |

`tauri-driver` is installed with `cargo install tauri-driver --locked`. On Linux it needs `WebKitWebDriver`; on Windows it uses EdgeDriver. Desktop WebDriver directly supports Windows and Linux; macOS has no WKWebView driver. WebdriverIO documents Tauri support across platforms, but verify what actually runs in your environment rather than assuming.

## Reproducibility and provenance

- Pin the Rust toolchain (`rust-toolchain.toml`), the Node version, the package manager and the CI actions.
- Commit lockfiles (`Cargo.lock`, `package-lock.json`/`pnpm-lock.yaml`).
- Record artifact hashes; compare rebuilds when investigating a suspicious diff.
- Full reproducibility is not guaranteed: Rust and many frontend bundlers are not bit-for-bit reproducible by default. Keep the build system trustworthy and limit who can sign.

## Pre-release checklist

- [ ] Version bumped once and consistent across config/manifest.
- [ ] All shipped targets configured; no accidental extra bundle.
- [ ] Frontend tests and build pass; `cargo test`/`clippy` pass.
- [ ] Capabilities reviewed for the new feature.
- [ ] Updater public key matches the signing key in CI.
- [ ] Installers signed and (macOS) notarized.
- [ ] Clean-VM install and launch tested on each platform.
- [ ] Upgrade from the previous release tested.
- [ ] Rollback plan and previous artifacts retained.
- [ ] Release notes and manifest published atomically.
