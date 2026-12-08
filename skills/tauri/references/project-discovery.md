# Project discovery for Tauri

Discovery decides everything later. A Tauri project can be v1 or v2, can use any web frontend, and runs on a different WebView engine per platform. Record what is installed, not what is newest.

## 1. Establish the Tauri major

Read in this order:

1. `src-tauri/tauri.conf.json` shape.
   - Tauri 1: a `tauri` key containing `allowlist`, `bundle`, `windows`, `updater`, `distDir`, `devPath`.
   - Tauri 2: top-level `app`, `bundle`, `identifier`, and `app.security` with `capabilities`, `csp` and `assetProtocol`.
2. `src-tauri/Cargo.toml`: the `tauri` dependency version, `tauri-build`, and `tauri-plugin-*` crates.
3. `package.json`: `@tauri-apps/api` and `@tauri-apps/cli`. In Tauri 2 the old `@tauri-apps/api/tauri` module is `@tauri-apps/api/core`; non-core modules moved to plugins.
4. `Cargo.lock` and the package lockfile for the resolved versions.
5. `tauri info`, if the CLI is installed, for a consolidated report.

A tree with both `allowlist` and `capabilities/`, or both the built-in updater and `tauri-plugin-updater`, is mid-migration. Say so; do not assume either side is authoritative.

## 2. Record versions and toolchain

| Item | Command or file |
|---|---|
| Tauri core and CLI | `Cargo.lock`, `package.json`, `tauri info` |
| Rust | `rustc --version --verbose`, `cargo --version`, `rustup show` |
| Rust channel and targets | `rust-toolchain.toml`, CI workflow |
| Edition / MSRV | `edition`, `rust-version` in `src-tauri/Cargo.toml` |
| Frontend runtime | `node --version`, package manager version, lockfile |
| Frontend framework | `package.json` dependencies and build script |
| WebView target | OS name/version; WebView2, WKWebView, WebKitGTK 4.1 or Android WebView |

At authoring time (2026-12-08): Tauri 2.13.0 is the latest core release (2026-11-28) and Rust 1.100.1 is the latest stable (2026-11-27), with edition 2024 current since Rust 1.85.0. Tauri crates carry their own MSRV; read it from the crate metadata rather than assuming the newest compiler is required or sufficient.

## 3. Map the frontend

- Framework and version, routing mode, and whether the app is SPA, SSG or MPA.
- Build output directory (`frontendDist` in v2, `distDir` in v1) and dev server URL (`devUrl` / `devPath`).
- Whether the app assumes SSR or a Node server. Tauri serves static assets; SSR is not natively supported, so the architecture must degrade to static output or a separate API.
- Assets, fonts, WASM, and any remote scripts that CSP must allow.

## 4. Map the Rust core

- `src-tauri/src/lib.rs` versus `main.rs`: the mobile entry point lives in `lib.rs`; `main.rs` calls it.
- `#[tauri::command]` functions and `invoke_handler(tauri::generate_handler![...])`.
- Managed state (`Builder::manage`), `State<'_, T>` parameters, and interior mutability (`Mutex`, async mutex).
- Event listeners/emitters, channels, and windows/menus/tray built in `setup`.
- Registered plugins and their `.plugin(...)` calls.

## 5. Map the security configuration

- `src-tauri/capabilities/` files and whether `tauri.conf.json` explicitly lists capabilities (once it does, only those are used).
- Permission identifiers, scopes, `windows`, `platforms`, and any `remote.urls`.
- `app.security.csp`, `assetProtocol.enable`/`scope`, and `dangerousDisableAssetCspModification` if present.
- Updater `pubkey`, `endpoints`, `createUpdaterArtifacts`, and where the private key is expected.
- Whether commands are restricted through `build.rs` (`AppManifest::commands`). By default all registered commands are callable by all windows.

## 6. Capture a baseline

Run the project's own commands on an unmodified tree before editing:

```bash
cargo check --manifest-path src-tauri/Cargo.toml
cargo test  --manifest-path src-tauri/Cargo.toml
npm run build
npm run tauri build      # only when packaging is in scope
```

Record which platform produced the result. A Linux pass says nothing about Windows WebView2 or macOS WKWebView.

## 7. Acceptance criteria

Write down the observable outcome and where it must be observed: a command that returns the right value in the bundled app, a window that opens with the right capability, an updater that verifies a signature, or an installer that passes platform signing. Discovery is complete when each later claim can point to one of these facts.
