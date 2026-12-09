---
name: tauri-architecture
description: "Use for the structure of a Tauri app: the Rust core versus the WebView, commands and IPC types, managed state and interior mutability, events and channels, plugins, and window/menu/tray setup. Establishes the Tauri major and project layout first, then applies the smallest architectural change and verifies it on a real platform."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: tauri
  category: mobile-desktop
  kind: capability
---

# Tauri architecture

## Purpose and activation

Shape the inside of a Tauri application: what runs in the Rust core, what runs in the WebView, and how the two communicate. Tauri is a Rust binary that owns windows and privileged work, plus a web frontend rendered by the system WebView. The page cannot call Rust directly; it sends an IPC request, and a registered command decides whether to answer. Getting this boundary right is the difference between a small trusted core and a web page with accidental system access.

The outcome is a bounded architectural change: a command with typed arguments and errors, state that is owned and synchronized deliberately, events or channels used for the right direction of flow, a plugin wired on both sides, or a window/menu built in the right place.

Activate when:

- adding or reviewing a `#[tauri::command]`, its arguments, return type, error type or async form;
- choosing between managed state, a channel, an event, or a direct command;
- a plugin must be registered in Rust and consumed from the frontend;
- windows, menus or tray icons are created in `setup` or from a command;
- the frontend/backend split is unclear ("should this be Rust or JavaScript?").

Deactivate when the task is purely web UI (`frontend*`), purely Rust language semantics (`rust*`), or purely permissions/CSP (`tauri-security`).

## When not to use

- **Capability files, permission identifiers, CSP, asset protocol, updater trust:** use `tauri-security`.
- **Bundling, signing, CI, platform artifacts:** use `tauri-release`.
- **Rust ownership, lifetimes, traits, async runtime details:** use `rust-language`, `rust-async`.
- **Cargo features, clippy, MSRV:** use `rust-tooling`.
- **React/Vue/Svelte components, routing, forms, accessibility:** use the matching `frontend*` skill.
- **Broad Tauri triage across all concerns:** start with `tauri`, then come here.

## Project discovery

Establish these before changing the architecture. Record the evidence.

| Area | Evidence to collect |
|---|---|
| Tauri major | `src-tauri/Cargo.toml`, `Cargo.lock`, `package.json`, `tauri.conf.json` shape. v2 uses `app`/`bundle`, `@tauri-apps/api/core` and capabilities; v1 uses `tauri`/`allowlist` and `@tauri-apps/api/tauri`. Current core line on 2026-12-08: 2.13.0. |
| Entry point | `src-tauri/src/main.rs` calling `app_lib::run()`; `src-tauri/src/lib.rs` with `#[cfg_attr(mobile, tauri::mobile_entry_point)]`. Put logic in `lib.rs`, not `main.rs`. |
| Command surface | Every `#[tauri::command]`, its module, the single `invoke_handler(tauri::generate_handler![...])`, argument names and `rename_all`, return and error types, and whether it is `async`. |
| State | `Builder::manage` calls, the exact managed types (`Mutex<T>`, `RwLock<T>`, async mutex, plain `T`), and every `State<'_, T>` or `app.state::<T>()` use. |
| Events and channels | `emit`/`emit_to`/`listen`/`once`/`unlisten` on both sides; `tauri::ipc::Channel` uses; who is the producer and who is the consumer. |
| Plugins | `tauri-plugin-*` crates, `.plugin(...)` registrations, `@tauri-apps/plugin-*` packages, and the permission identifiers each one needs. |
| Windows and menus | `WebviewWindowBuilder`, `WindowBuilder`, labels, `setup`, `MenuBuilder`, `MenuItemBuilder`, `TrayIconBuilder`, and any multiwindow routing. |
| Build script | `build.rs` with `tauri_build::build()` or `try_build(Attributes...)`; any `AppManifest::commands` restriction. |
| Config | `app.windows`, `app.security`, plugin config, and the frontend build output. |
| Checks | `cargo check`, `cargo test`, `cargo clippy`, frontend tests, and a real `tauri build` or `dev` run. |
| Acceptance | The observable IPC behaviour and the platform where it must be observed. |

If the Tauri major or the command/state surface cannot be established, stop and report the gap.

## Workflow

1. **State the outcome.** "The settings window can read and write the config through one command, and a failed write returns a typed error" is an outcome.
2. **Discover.** Complete the table. Capture a baseline `cargo check` and test result before editing.
3. **Draw the boundary.** Decide what must be in Rust (filesystem, process, secrets, network, platform APIs) and what belongs in the WebView (rendering, interaction). The frontend is untrusted; the Rust core validates.
4. **Choose the mechanism.** Use the table below.
5. **Design the type boundary.** Arguments implement `serde::Deserialize`; returns and errors implement `serde::Serialize`. Prefer a typed error enum over `String`. Remember that argument keys are camelCase by default in JavaScript.
6. **Implement the smallest change.** Keep the command focused; move unrelated logic out. Do not widen capabilities as part of an architecture change.
7. **Verify.** Compile, test, exercise the command in the bundled app or on the real platform, and check the state is managed with the exact type.
8. **Report.** Name the boundary, the mechanism, the changed files, the evidence and the untested platforms.

### Mechanism selection

| Need | Use | Avoid |
|---|---|---|
| Request/response, typed result | `#[tauri::command]` + `invoke` | An event for something that needs a return value |
| Streaming or progress | `tauri::ipc::Channel` | Many rapid events when order matters |
| Broadcast to all windows | `emit` + `listen` | A command polled in a loop |
| Message to one window | `emit_to(label, ...)` + targeted listener | Assuming a global listener receives it |
| Shared application data | `Builder::manage` + `State<'_, T>` | A global `static mut` |
| Mutable shared state | `Mutex<T>` or async mutex inside managed state | Locking across `.await` with a std `Mutex` |
| Reusable native functionality | A Tauri plugin registered in Rust | Duplicating plugin code per command |
| Window-specific capability | Separate window labels and narrow permissions | One `"*"` capability for every window |

## Correctness, security and operations

- **Commands are an untrusted API.** Validate paths (canonicalize, confine to an allowed root), reject unexpected arguments, and never build a shell command from frontend strings. Capabilities decide who may call; the command decides what is safe.
- **State type must match exactly.** `State<'_, AppState>` and `State<'_, Mutex<AppState>>` are different types. A mismatch is a runtime rejection (`state not managed for field ...`), not a compile error. Use a type alias to prevent the mistake.
- **Do not hold a std `Mutex` guard across `.await`.** Use an async mutex when the guard must live across await points; otherwise keep the critical section short.
- **Async commands and borrowed arguments.** `&str` and `State<'_, T>` are borrowed; an async command with them must return a `Result`. Prefer owned arguments or return `Result<T, E>`.
- **Events are not type-safe.** They are async, cannot return values, carry JSON payloads, and listeners fire in registration order but async handlers may interleave. Use a channel for ordered, high-throughput data.
- **Always unlisten.** `listen` returns a promise of the unlisten function; await it and call it on unmount, or listeners leak and duplicate.
- **One `invoke_handler`.** Calling it twice keeps only the last registration. Put every command in one `generate_handler!`.
- **Window labels are the security boundary.** Capabilities target labels, not titles. Do not expose window creation to a low-privilege window.
- **Plugins are two-sided.** Register the Rust plugin, install the JS package, and grant the permission. One side alone fails at runtime.
- **Menus and tray are core APIs in v2.** Use `tauri::menu::*` and `tauri::tray::*`; do not copy v1 `SystemTray` examples.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Command not found | `invoke` rejects at runtime | Check it is in the single `generate_handler!` and the name matches. |
| State not managed | Runtime rejection, not a compile error | Match the exact managed type, including the mutex wrapper. |
| Borrowed argument in async command | Compile error about lifetime | Use an owned type or return `Result`. |
| Deadlock | UI or command hangs while holding a lock | Shorten the critical section; do not await while holding a std mutex. |
| Event missed | Listener registered after emit, or wrong target | Register before the producer runs; use `emit_to` and a matching listener; consider a channel. |
| Duplicate listeners | Handler fires twice | Await and call `unlisten`; check for double registration in dev (StrictMode, HMR). |
| Plugin command denied | Permission error at invoke | Add the specific plugin permission through `tauri-security`. |
| Works in dev, fails bundled | Origin/CSP difference | Check `connect-src` and the capability window; test the bundle. |
| Frontend does privileged work | Secrets or filesystem calls in JS | Move them to Rust; the WebView is untrusted. |

Report blocked work with the exact command, output, platform and what remains unverified.

## Verification and completion criteria

```bash
cargo check --manifest-path src-tauri/Cargo.toml
cargo test  --manifest-path src-tauri/Cargo.toml
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
npm run build
npm run tauri dev      # manual IPC smoke
npm run tauri build    # when packaging is in scope
```

Add a task-specific check: invoke the command from the frontend and assert the result and the error path; open the window and confirm its capability; stream through a channel and confirm order; trigger the event and confirm one handler runs.

Complete when:

- the Tauri major, entry point, command surface and managed state types are recorded;
- the Rust/WebView boundary and the mechanism are justified;
- arguments, returns and errors are typed and validated;
- the compile, test and clippy results are reported;
- the IPC path was exercised on a named platform, or the gap is stated;
- listener cleanup and lock scope are reviewed;
- no unrun check is reported as passed.

## Related first-party skills

- `tauri` — family entry point and broad triage.
- `tauri-security` — permissions, capabilities, CSP and updater trust for the commands and plugins you add.
- `tauri-release` — bundling and platform testing of the resulting app.
- `rust`, `rust-language`, `rust-async`, `rust-tooling` — the Rust half.
- `frontend`, `frontend-state`, `frontend-components` — the WebView half.
- `testing`, `testing-unit`, `testing-integration` — test strategy around the mock runtime.

## External recommendations

None. `catalog/external-skills.yaml` has no Tauri-specific entry as of 2026-12-08. Use the official Tauri documentation and first-party guidance; do not install or bundle external skills.

## Sources

- Tauri, *Calling Rust from the Frontend* (commands, arguments, errors, async commands, channels, events): https://tauri.app/develop/calling-rust/. Accessed 2026-12-08.
- Tauri, *State Management* (`manage`, `State`, mutability, async mutex, type mismatch): https://tauri.app/develop/state-management/. Accessed 2026-12-08.
- Tauri, *Capabilities* (window labels as boundaries; default command exposure): https://tauri.app/security/capabilities/. Accessed 2026-12-08.
- Tauri, *Project Structure* (`lib.rs` versus `main.rs`): https://tauri.app/start/project-structure/. Accessed 2026-12-08.
- Tauri, *Upgrade from Tauri 1.0* (menu/tray/window API changes): https://tauri.app/start/migrate/from-tauri-1/. Accessed 2026-12-08.
- Tauri, *Tauri Core Releases* (2.13.0, 2026-11-28): https://tauri.app/release/core/. Accessed 2026-12-08.

## Reference map

| File | Load when |
|---|---|
| [IPC and commands](references/ipc-and-commands.md) | Designing command signatures, error types, async commands or channels |
| [State, events and windows](references/state-events-windows.md) | Choosing state synchronization, event targets, plugin wiring, windows, menus or tray |
| [Failure modes](references/failure-modes.md) | Debugging a rejected invoke, deadlock, leaked listener or plugin mismatch |
| [Sources](references/sources.md) | Checking the exact Tauri page, version and date behind a claim |
