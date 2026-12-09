# Sources

Opened on **2026-12-08**. Versions are as reported on that date; the project's config and lockfiles are authoritative.

| Source | Fact recorded | URL |
|---|---|---|
| Tauri, *Distribute* | `tauri build`; `--no-bundle`; `tauri bundle --bundles app,dmg`; version precedence; per-platform bundles and signing | https://tauri.app/distribute/ |
| Tauri, *macOS Code Signing* | Developer ID vs Apple Distribution; `APPLE_SIGNING_IDENTITY`; `APPLE_CERTIFICATE`/password; notarization via App Store Connect API or Apple ID; ad-hoc `"-"` | https://tauri.app/distribute/sign/macos/ |
| Tauri, *Windows Code Signing* | `certificateThumbprint`, `digestAlgorithm`, `timestampUrl`; Azure Key Vault; `signCommand` required for cross-platform signing; SmartScreen reputation | https://tauri.app/distribute/sign/windows/ |
| Tauri, *Updater* | Signature mandatory; `createUpdaterArtifacts`; `pubkey`; `endpoints`; TLS in production; `installMode`; static JSON and dynamic server shapes; downgrade comparator; `updater:default` permission | https://tauri.app/plugin/updater/ |
| Tauri, *Debian* | WebKitGTK 4.1 and GTK dependencies; build on the oldest supported base system to avoid glibc breakage | https://tauri.app/distribute/debian/ |
| Tauri, *Tests* | Mock runtime for unit/integration; WebDriver for E2E; `tauri-action` | https://tauri.app/develop/tests/ |
| Tauri, *Prerequisites* | Linux packages; Windows MSVC tools + WebView2; macOS Xcode CLI tools | https://tauri.app/start/prerequisites/ |
| Tauri, *Upgrade from Tauri 1.0* | Updater became a plugin; `createUpdaterArtifacts`; signing environment variable rename | https://tauri.app/start/migrate/from-tauri-1/ |
| Tauri, *Tauri Core Releases* | tauri/CLI 2.13.0 on 2026-11-28; tauri-bundler 2.11.0 | https://tauri.app/release/core/ |
| Tauri, *Application Lifecycle Threats* | Build-time and distribution trust; reproducible-build limits | https://tauri.app/security/lifecycle/ |
| Rust, *Announcing Rust 1.100.1* | stable 1.100.1 on 2026-11-27 | https://blog.rust-lang.org/2026/11/27/Rust-1.100.1/ |

## Caveats

- Signing and updater configuration changes between Tauri minors. Check the installed CLI/crate version and `tauri.conf.json` schema, not only the current docs.
- Runner images, WebKitGTK packages and certificate requirements change independently of Tauri. Recheck them at release time.
- The updater plugin has its own Rust MSRV; read crate metadata rather than assuming the latest stable compiler is required.
