---
name: tauri
description: "Use for broad or mixed Tauri desktop work: identifying Tauri 1 versus Tauri 2, the Rust toolchain, the frontend framework and build output, and the platform WebView; mapping the Rust core/WebView split; and selecting tauri-architecture, tauri-security or tauri-release plus the relevant rust, frontend or devops skills. Family entry point, not a replacement for its children."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: tauri
  category: mobile-desktop
  kind: framework
---

# Tauri

## Purpose and activation

Build or review a Tauri desktop application by first establishing what is actually installed and how the project is wired, then choosing the narrowest capability that owns the task. Tauri pairs a Rust core (an ordinary binary that owns windows, menus, the tray and privileged work) with a web frontend rendered in the operating system's WebView. The frontend cannot call Rust directly; it asks through commands or events, and the Rust side decides whether to answer. Version 2 adds a capabilities/permissions layer over that boundary; version 1 used an allowlist.

The outcome is a scoped change or review with a recorded Tauri major, Rust toolchain, frontend stack, WebView target and security configuration, a justified child selection, and verification on the platform that actually matters.

Activate when:

- the task names Tauri but not a specific concern ("our Tauri app is slow", "make this production-ready", "why does invoke fail?");
- Tauri 1 versus 2, allowlist versus capabilities, or the plugin layout must be established before advice;
- frontend, Rust core, IPC, security and release concerns interact;
- the platform WebView (WebView2, WKWebView, WebKitGTK, Android WebView) may explain a difference;
- a review must separate a Rust defect, a web-frontend defect and a Tauri configuration defect.

Deactivate once the task resolves to one child; load that child directly instead of carrying the whole family.

## When not to use

- **Command signatures, state, events, window/menu/plugin wiring:** use `tauri-architecture`.
- **Capabilities, permissions, CSP, IPC validation, asset protocol, updater trust:** use `tauri-security`.
- **Bundling, code signing, updater artifacts, CI cross-builds, platform testing:** use `tauri-release`.
- **Rust ownership, async, macros or Cargo mechanics that are not Tauri-specific:** use `rust`, `rust-language`, `rust-async` or `rust-tooling`.
- **UI framework, routing, state or accessibility in the WebView:** use `frontend` and its children.
- **Pipeline, runner or deployment infrastructure:** use `devops` and its children.
- **Another desktop shell (Electron, native toolkits):** use the matching family. Tauri-specific advice does not transfer silently.
- **A live incident or rollback:** stabilise with `reliability-*` first.

## Project discovery

Record evidence before recommending anything. Never assume the newest Tauri is installed.

| Area | Evidence to collect |
|---|---|
| Tauri version | `src-tauri/Cargo.toml` (`tauri`, `tauri-build`, `tauri-plugin-*`), `Cargo.lock`, `package.json` (`@tauri-apps/api`, `@tauri-apps/cli`, plugin packages), `tauri.conf.json`, and `tauri info` if the CLI runs. As of 2026-12-08 the current core line is Tauri 2.13.0 (2026-11-28). |
| Major and config shape | Tauri 1 uses a `tauri` config key with `allowlist`, `distDir`/`devPath`, and the built-in updater. Tauri 2 uses top-level `app`/`bundle`, `frontendDist`/`devUrl`, `src-tauri/capabilities/`, and plugin-based updater and filesystem. A mixed shape means an incomplete migration. |
| Rust toolchain | `rustc --version --verbose`, `cargo --version`, `rustup show`, `rust-toolchain.toml`, edition and `rust-version` in `src-tauri/Cargo.toml`. As of 2026-12-08 Rust stable is 1.100.1 (2026-11-27); edition 2024 is current since 1.85.0. Tauri crates declare their own MSRV; read it, do not infer it. |
| Frontend | Framework and version in `package.json`, lockfile, build output directory, dev server URL and port, SPA/SSG/MPA shape. Tauri serves static assets; it does not natively support SSR. |
| WebView target | Windows: WebView2 (Chromium-based). macOS/iOS: WKWebView/WebKit tied to the OS. Linux: WebKitGTK 4.1 for Tauri 2. Android: system WebView. Record OS versions, not just "desktop". |
| Plugins | `tauri-plugin-*` crates, `@tauri-apps/plugin-*` packages, `.plugin(...)` registrations in `lib.rs`, and each plugin's permission identifiers. |
| Security config | `src-tauri/capabilities/*.json|toml`, `app.security.capabilities`, `app.security.csp`, `app.security.assetProtocol`, remote URL access, and updater public key. |
| IPC surface | `#[tauri::command]` functions, `invoke_handler(tauri::generate_handler![...])`, managed state, event listeners, channels, and any restricted command manifest in `build.rs`. |
| Packaging | `bundle.targets`, identifier, icons, signing configuration, updater artifacts, and the CI matrix that builds each platform. |
| Checks | Exact dev, build, test and lint commands; the current result on an unmodified tree; which platform produced it. |
| Acceptance | The observable behaviour and the platform/WebView where it must be observed. |

If the Tauri major, Rust toolchain or frontend stack cannot be established, stop and report the missing evidence.

## Workflow

1. **Restate the outcome.** One or two sentences: what must be true for the user, on which platform, and how it will be observed.
2. **Discover.** Complete the table above. Capture a baseline build or test result with the project's own commands.
3. **Classify.** Architecture/IPC, security/permissions, release/packaging, Rust language, web frontend, or infrastructure. A mixed request is normal at family level; name each class and its owner.
4. **Select minimally.** Use the child table below. Record why each selected child is needed and why adjacent children are not.
5. **Bound the change.** Keep Rust, frontend and configuration changes separable so each can be verified. Do not refactor across the IPC boundary without a reason.
6. **Implement or review.** Apply the smallest change that satisfies the outcome. Preserve existing capability scope unless the task explicitly widens it.
7. **Verify at the real edge.** Build the real platform target, exercise the command or window path, and check the generated capability schema. A browser-only frontend check is not evidence for IPC, filesystem or updater behaviour.
8. **Report.** State the Tauri major, toolchain, frontend stack, WebView target, selected child, evidence, untested platforms, remaining risk and whether the work is complete or blocked.

### Child selection

All three children are independently selectable. Never load all of them by default.

| Child | Load when | Do not load when | Use instead |
|---|---|---|---|
| `tauri-architecture` | Commands, IPC, managed state, events, channels, plugins, windows, menus or tray shape the task. | The question is only which permission a command needs. | `tauri-security` |
| `tauri-security` | Capabilities, permissions, scopes, CSP, asset protocol, remote content, IPC validation or updater trust shape the task. | The task is ordinary command design with no security boundary change. | `tauri-architecture` |
| `tauri-release` | Bundling, signing, notarization, updater artifacts, CI cross-builds, platform compatibility or rollback shape the task. | The failure is app code or configuration rather than packaging. | `tauri-architecture` |

### Cross-domain composition

Add a cross-domain skill only for a concern the task actually has:

- `rust`, `rust-language`, `rust-async`, `rust-tooling` for ownership, async, macros, Cargo and MSRV work in `src-tauri`.
- `frontend` and its children for UI, routing, state, accessibility and performance inside the WebView.
- `devops`, `devops-ci-cd`, `devops-deployment`, `devops-release` for runners, pipelines and rollout.
- `security`, `security-secrets`, `security-supply-chain`, `security-web-security` for threat modelling, key custody, dependency trust and web content.
- `testing` and its children for test strategy beyond Tauri's own mock runtime and WebDriver harness.

## Correctness, security and operations

- **Version first.** Tauri 1 and 2 differ in configuration keys, the JavaScript API (`@tauri-apps/api/tauri` versus `core`), the updater, filesystem access and the permission model. Never give v2 advice to a v1 tree, or the reverse, without saying which applies.
- **The WebView is the least trusted component.** Treat the page as potentially compromised. Keep privileged work in Rust, validate every command argument, and grant the smallest capability that makes the feature work.
- **The Rust core is trusted code.** A capability system cannot fix a command that trusts a path, a shell argument or a URL from the frontend. Validate and normalize in Rust.
- **Version-dependent behaviour.** The WebView engine differs by OS and updates independently. Test the platforms you ship to; do not generalize a Windows result to Linux or macOS.
- **Secrets stay out of the bundle.** Signing keys, updater private keys and API tokens belong in CI secret storage or a hardware-backed store, never in `tauri.conf.json`, the repository or frontend assets.
- **Builds are per platform.** A Windows `.msi`, a macOS `.dmg`/`.app` and a Linux `.deb`/AppImage are different artifacts with different signing rules. Name which one was produced.
- **Keep the lockfiles and toolchains pinned.** `Cargo.lock` for the app, the package-manager lockfile for the frontend, and a recorded Rust toolchain make a release reproducible enough to compare.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| v1 configuration read as v2 (or the reverse) | `allowlist` present, or `tauri` key instead of `app`/`bundle` | Establish the major from the manifest and config; follow the official migration guide; do not mix shapes. |
| WebView difference blamed on app code | Works on Windows, fails on Linux/macOS | Record the WebView engine and version; test the CSS/JS feature against the actual engine; add a fallback. |
| Missing Linux system libraries | `webkit2gtk` or GTK link error | Install the Tauri 2 prerequisites (`libwebkit2gtk-4.1-dev`, GTK, librsvg, and the rest) for the distribution. |
| Rust toolchain too old for a crate | Resolver or `rust-version` error | Read the crate MSRV; update the pinned toolchain deliberately, not by accident. |
| Command works in dev but not in the bundle | Dev server origin differs from the bundled origin | Check CSP, `connect-src`, capability windows and the production origin; test the bundled build. |
| Capability widened to fix a symptom | Permissions grow without a named feature | Identify the exact command and scope needed; prefer a narrow permission over a broad default set. |
| Plugin added on one side only | JS import fails or Rust plugin is never initialized | Register the Rust plugin and install the JS package; confirm the permission identifier. |
| Unverified release claim | No artifact, signature or platform result | Report exactly what was built and what was not; never present a guess as evidence. |

When the toolchain, platform libraries, signing identity or device are unavailable, stop and report the blocker with the exact command attempted.

## Verification and completion criteria

Use the project's own commands; adjust to the package manager and CLI:

```bash
# discovery
tauri info                 # if the CLI is installed
rustc --version --verbose
cargo --version
node --version && npm --version   # or pnpm/yarn/bun

# development and correctness
npm run tauri dev          # manual smoke only
cargo check --manifest-path src-tauri/Cargo.toml
cargo test  --manifest-path src-tauri/Cargo.toml
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings

# frontend
npm test -- --run          # or the project's unit command
npm run build

# packaging evidence, when in scope
npm run tauri build
```

Complete when:

- the Tauri major, Rust toolchain, frontend stack and WebView target are recorded with evidence;
- the task is classified and the selected child (or fallback) is justified;
- the change is bounded and does not widen capabilities without a named reason;
- the relevant Rust, frontend and Tauri checks ran and their results are reported;
- the real platform artifact was built when packaging is in scope, or the missing platform is named;
- untested platforms, unverified assumptions and residual risk are listed;
- no unrun check is reported as passed.

## Related first-party skills

Load on demand; none is mandatory. The family links are advisory, not transitive dependencies.

- `tauri-architecture`, `tauri-security`, `tauri-release` — selectable children, chosen with the table above.
- `rust`, `rust-language`, `rust-async`, `rust-tooling` — the Rust core, its async runtime, macros, Cargo and MSRV.
- `frontend` and `frontend-*` — the web layer: architecture, components, state, accessibility, performance, security and testing.
- `devops`, `devops-ci-cd`, `devops-deployment`, `devops-release` — build runners, pipelines and distribution.
- `security`, `security-secrets`, `security-supply-chain`, `security-web-security` — threat modelling, key custody, dependency trust and WebView content.
- `testing`, `testing-unit`, `testing-integration`, `testing-end-to-end` — test strategy beyond Tauri's mock runtime and WebDriver harness.

## External recommendations

None. `catalog/external-skills.yaml` lists no Tauri-specific external recommendation as of 2026-12-08. Do not install, copy or bundle external guidance; use the official Tauri documentation and this family's children instead.

## Sources

- Tauri, *Tauri Core Releases* (tauri, @tauri-apps/api and CLI 2.13.0 on 2026-11-28; 2.12.x line before it): https://tauri.app/release/core/. Accessed 2026-12-08.
- Tauri, *Ecosystem Releases* (tauri-cli 2.13.0, tauri-bundler 2.11.0, wry 0.58.2, tao 0.38.0): https://tauri.app/release. Accessed 2026-12-08.
- Tauri, *Prerequisites* (system libraries, Rust, WebView per OS): https://tauri.app/start/prerequisites/. Accessed 2026-12-08.
- Tauri, *Webview Versions* (WebView2, Android WebView, WKWebView, WebKitGTK): https://tauri.app/reference/webview-versions/. Accessed 2026-12-08.
- Tauri, *Project Structure* (`src-tauri`, capabilities, `gen/schemas`): https://tauri.app/start/project-structure/. Accessed 2026-12-08.
- Tauri, *Upgrade from Tauri 1.0* (allowlist to permissions, config key changes, plugin migration): https://tauri.app/start/migrate/from-tauri-1/. Accessed 2026-12-08.
- Tauri, *Frontend Configuration* (static hosting; SSR not natively supported): https://tauri.app/start/frontend/. Accessed 2026-12-08.
- Rust, *Announcing Rust 1.100.1* (2026-11-27): https://blog.rust-lang.org/2026/11/27/Rust-1.100.1/. Accessed 2026-12-08.
- The project's `src-tauri/Cargo.toml`, lockfiles and `tauri.conf.json` are authoritative for what is installed.

## Reference map

| File | Load when |
|---|---|
| [Project discovery](references/project-discovery.md) | Establishing the Tauri major, config shape, toolchain, frontend and WebView before advising |
| [Child selection](references/child-selection.md) | Mapping a mixed request to one Tauri child plus optional cross-domain skills |
| [Failure modes](references/failure-modes.md) | Diagnosing version, WebView, IPC, capability or packaging confusion |
| [Sources](references/sources.md) | Checking the exact Tauri/Rust page, version and retrieval date behind a claim |
