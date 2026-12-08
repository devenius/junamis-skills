# Sources

All pages below were opened on **2026-12-08**. Versions are what the pages stated on that date; the project's lockfiles and manifests are authoritative for what is installed.

| Source | Version / fact recorded | URL |
|---|---|---|
| Tauri, *Tauri Core Releases* | tauri, `@tauri-apps/api`, CLI 2.13.0 released 2026-11-28; 2.12.x line before it | https://tauri.app/release/core/ |
| Tauri, *Ecosystem Releases* | tauri-cli 2.13.0, tauri-bundler 2.11.0, wry 0.58.2, tao 0.38.0 (all November 2026) | https://tauri.app/release |
| Tauri, *tauri release page* | latest core version 2.13.0; version list includes 2.12.7 (2026-11-18) | https://tauri.app/release/tauri |
| Tauri, *Prerequisites* | Linux WebKitGTK/GTK packages, macOS Xcode CLI tools, Windows MSVC build tools and WebView2 | https://tauri.app/start/prerequisites/ |
| Tauri, *Webview Versions* | Windows WebView2; Android system WebView; macOS/iOS WKWebView; Linux WebKitGTK; WebView2 supported on Windows 7+ and preinstalled on Windows 11 | https://tauri.app/reference/webview-versions/ |
| Tauri, *Project Structure* | `src-tauri/` layout, capabilities directory, generated `gen/schemas` | https://tauri.app/start/project-structure/ |
| Tauri, *Upgrade from Tauri 1.0* | allowlist → permissions/capabilities, config key moves, plugin migration, `@tauri-apps/api/core` | https://tauri.app/start/migrate/from-tauri-1/ |
| Tauri, *Frontend Configuration* | Tauri acts as a static host; SSR is not natively supported; Vite recommended for SPA frameworks | https://tauri.app/start/frontend/ |
| Tauri, *Capabilities* | capability files, permissions, platforms, remote URLs, window-label boundaries | https://tauri.app/security/capabilities/ |
| Tauri, *Permissions* | permission identifiers `<name>:default` and `<name>:<command>`, scopes and sets | https://tauri.app/security/permissions/ |
| Tauri, *Asset protocol scope* | `assetProtocol.enable`/`scope`, allow/deny, `requireLiteralLeadingDot` default true on Unix | https://tauri.app/security/asset-protocol/ |
| Tauri, *Content Security Policy* | CSP only active when configured; compile-time nonces/hashes; `'wasm-unsafe-eval'` for WASM | https://tauri.app/security/csp/ |
| Tauri, *Updater* | signature required and cannot be disabled; `createUpdaterArtifacts`, `pubkey`, `endpoints`, TLS in production, `installMode` on Windows, downgrade comparator | https://tauri.app/plugin/updater/ |
| Tauri, *Calling Rust from the Frontend* | commands, arguments, errors, async commands, channels, events | https://tauri.app/develop/calling-rust/ |
| Tauri, *State Management* | `manage`, `State<'_, T>`, interior mutability, async mutex trade-offs | https://tauri.app/develop/state-management/ |
| Tauri, *Distribute* | `tauri build`, `--no-bundle`, `tauri bundle`; per-platform bundles; signing required on most platforms | https://tauri.app/distribute/ |
| Tauri, *macOS Code Signing* | signing identity, `APPLE_CERTIFICATE`, notarization variables, ad-hoc signing | https://tauri.app/distribute/sign/macos/ |
| Tauri, *Windows Code Signing* | `certificateThumbprint`, `digestAlgorithm`, `timestampUrl`, Azure Key Vault, `signCommand` | https://tauri.app/distribute/sign/windows/ |
| Tauri, *Tests* | mock runtime for unit/integration; WebDriver/tauri-driver for E2E; tauri-action for CI | https://tauri.app/develop/tests/ |
| Tauri, *Application Lifecycle Threats* | development-server exposure, build-time trust, distribution and runtime threats | https://tauri.app/security/lifecycle/ |
| Tauri, *Debian distribution* | build on the oldest supported base system (Ubuntu 22.04 / Debian 12 examples) to avoid glibc breaks | https://tauri.app/distribute/debian/ |
| Rust, *Announcing Rust 1.100.1* | stable 1.100.1 on 2026-11-27 | https://blog.rust-lang.org/2026/11/27/Rust-1.100.1/ |
| Rust, *Announcing Rust 1.100.0* | stable 1.100.0 on 2026-11-12; edition 2024 is the current edition | https://blog.rust-lang.org/2026/11/12/Rust-1.100.0/ |
| Rust, *releases.rs* | stable 1.100.1, beta 1.101.0, nightly 1.102.0 as of 2026-12-07 | https://releases.rs/ |

## Version caveats

- Tauri releases often. A 2.13.x patch may exist after 2026-12-08; check the release page and the lockfile.
- The updater plugin page states a minimum Rust version for that plugin. Tauri and each plugin declare their own MSRV; read `Cargo.toml`/crate metadata instead of assuming one number for the whole stack.
- WebView versions are controlled by the operating system or browser runtime, not by Tauri. The Linux WebKitGTK table on the Tauri site is explicitly incomplete; check the distribution's package versions.
- Rust stable moves every six weeks. Edition 2024 requires Rust 1.85.0 or newer, but Tauri crates may require a newer compiler.
