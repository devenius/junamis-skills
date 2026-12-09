# Sources

Opened on **2026-12-08**. Versions are as reported on that date; the project's config and lockfiles are authoritative.

| Source | Fact recorded | URL |
|---|---|---|
| Tauri, *Capabilities* | Capability files in `src-tauri/capabilities`; permissions per window/webview; merge semantics; platform targeting; `remote.urls`; window labels are boundaries; all registered commands exposed by default | https://tauri.app/security/capabilities/ |
| Tauri, *Permissions* | Permission and set identifiers; `<name>:default` and `<name>:<command>`; scope allow/deny; app-defined permissions in TOML | https://tauri.app/security/permissions/ |
| Tauri, *Content Security Policy* | CSP only enabled when set; compile-time nonces/hashes; `'wasm-unsafe-eval'` for WASM | https://tauri.app/security/csp/ |
| Tauri, *Asset protocol scope* | `assetProtocol.enable`; array/object scope; `deny` precedence; `requireLiteralLeadingDot` defaults true on Unix; `**/*` guidance; persisted scope | https://tauri.app/security/asset-protocol/ |
| Tauri, *Updater* | Signature mandatory and non-disableable; `pubkey`; `endpoints`; TLS enforced in production; `dangerousInsecureTransportProtocol`; `installMode`; downgrade comparator; `updater:default` permission | https://tauri.app/plugin/updater/ |
| Tauri, *Upgrade from Tauri 1.0* | `allowlist` removed; migration to capabilities; asset scope moved; updater became a plugin | https://tauri.app/start/migrate/from-tauri-1/ |
| Tauri, *Application Lifecycle Threats* | Dev-server exposure; build-time trust; reproducible-build limits; runtime protections | https://tauri.app/security/lifecycle/ |
| Tauri, *Calling Rust from the Frontend* | Command arguments, camelCase default, raw requests, channels | https://tauri.app/develop/calling-rust/ |
| Tauri, *HTTP Headers* | Related security headers | https://tauri.app/security/http-headers/ |
| Tauri, *Tauri Core Releases* | tauri 2.13.0 on 2026-11-28 | https://tauri.app/release/core/ |
| Rust, *Announcing Rust 1.100.1* | stable 1.100.1 on 2026-11-27 | https://blog.rust-lang.org/2026/11/27/Rust-1.100.1/ |

## Caveats

- Permission identifiers and default permission sets change with Tauri and plugin releases. Check the generated schema under `src-tauri/gen/schemas` and the installed plugin version.
- CSP requirements for IPC differ between Tauri versions and platforms. Confirm against the installed version and the bundled app.
- WebView security updates come from the OS/browser runtime, not from Tauri. Record the runtime version when assessing a WebView vulnerability.
- The updater plugin declares its own Rust MSRV; read crate metadata instead of assuming one number.
