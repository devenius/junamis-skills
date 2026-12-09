# Tauri family failure modes

Diagnose by evidence, then choose the owning child. Each row names what to inspect before changing anything.

## Version and configuration

| Symptom | Evidence | Recovery |
|---|---|---|
| `allowlist` is present but docs describe capabilities | `tauri.conf.json` has a `tauri` key | It is a v1 tree (or a partial migration). Follow the official v1→v2 migration guide; do not hand-mix shapes. |
| `tauri.conf.json` has `app`/`bundle` but code imports `@tauri-apps/api/tauri` | package.json and imports | v2 renamed the module to `@tauri-apps/api/core`; non-core modules moved to plugins. |
| CLI and crate versions diverge | `package.json` CLI vs `Cargo.lock` tauri | Align the CLI with the crate line; mismatches produce confusing schema and build errors. |
| `frontendDist`/`devUrl` wrong | Build output path, dev server port | Fix the path/URL; `strictPort` in the dev server prevents a silent port change. |
| Capability file exists but has no effect | `tauri.conf.json` `app.security.capabilities` | Once capabilities are explicitly listed, only those are used. Check the identifier is included. |

## Platform and WebView

| Symptom | Evidence | Recovery |
|---|---|---|
| UI works on Windows, breaks on Linux/macOS | CSS/JS feature, WebKitGTK or WKWebView version | Identify the engine and version; add a fallback or drop the feature. Do not generalize one platform's result. |
| Linux build fails to link | `webkit2gtk`, GTK, `librsvg`, `libssl` errors | Install the Tauri 2 prerequisites for the distribution, including `libwebkit2gtk-4.1-dev`. |
| Windows build fails | Missing MSVC build tools or WebView2 | Install the C++ build tools and the WebView2 runtime; check the Rust target is `*-pc-windows-msvc`. |
| macOS app is "damaged" after download | Gatekeeper / quarantine | It is unsigned or unnotarized; see `tauri-release`. |
| Mobile target missing | No `gen/android` or `gen/apple` | Initialise the mobile project and toolchain; the desktop build proves nothing about mobile. |

## IPC and state

| Symptom | Evidence | Recovery |
|---|---|---|
| `invoke` rejects with "command not found" | `generate_handler!` list, command name | Register the command in the single `invoke_handler` call; names must be unique. |
| `invoke` rejects with "state not managed" | `State<'_, T>` type vs `manage` type | The types must match exactly, including `Mutex<...>`. A mismatch is a runtime error, not a compile error. |
| Async command fails to compile with a borrowed argument | `&str` or `State<'_, T>` in an `async fn` | Use an owned type, or return `Result<T, E>`; see `tauri-architecture`. |
| Event listener leaks or duplicates | `listen` promise not awaited, no `unlisten` | Await the unlisten handle and clean up on unmount; use channels for ordered streams. |
| Frontend works in dev, command fails in bundle | Production origin, CSP, capability windows | Check `connect-src`, the capability's `windows` list and the bundled origin. |

## Security and release

| Symptom | Evidence | Recovery |
|---|---|---|
| A plugin command is denied | Permission identifier in `capabilities/` | Add the specific `<plugin>:<command>` permission, not a broad default set. |
| Asset fails with "asset protocol not configured" | `assetProtocol.enable`, `scope` | Enable the protocol and add an allow pattern matching the resolved absolute path; `deny` overrides `allow`. |
| Updater rejects the bundle | `.sig` missing or public key mismatch | Build with the private key available and the matching public key configured; signatures cannot be disabled. |
| Installer is blocked by SmartScreen/Gatekeeper | No signature or no reputation | Sign and notarize; see `tauri-release`. |
| Release differs from local build | Toolchain, lockfiles, bundler | Pin the toolchain and lockfiles; compare artifact hashes and record what differed. |

## Reporting

When a platform, signing identity, WebView or device is unavailable, stop and report:

- the exact command attempted and its output;
- what was verified and on which platform;
- what remains unverified;
- the smallest next step that would produce evidence.

Never claim a build, bundle, signature, test or updater run passed when it was not executed.
