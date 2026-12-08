# Sources

Opened on **2026-12-08**. Versions are as stated on that date; the project's manifests and lockfiles decide what is installed.

| Source | Fact recorded | URL |
|---|---|---|
| Tauri, *Calling Rust from the Frontend* | `#[tauri::command]`, `generate_handler!`, camelCase arguments, `rename_all`, async commands, borrowed-argument limitation, channels, events and `unlisten` | https://tauri.app/develop/calling-rust/ |
| Tauri, *State Management* | `manage`, `State<'_, T>`, `Mutex`, async mutex trade-off, `Arc` not needed, mismatched types fail at runtime | https://tauri.app/develop/state-management/ |
| Tauri, *Calling the Frontend from Rust* | Event targets, channels, emitting from Rust | https://tauri.app/develop/calling-frontend/ |
| Tauri, *Capabilities* | Window labels are the security boundary; registered commands are exposed by default unless restricted in `build.rs` | https://tauri.app/security/capabilities/ |
| Tauri, *Project Structure* | `src-tauri/` layout; `lib.rs` shared with mobile; `main.rs` desktop entry | https://tauri.app/start/project-structure/ |
| Tauri, *Upgrade from Tauri 1.0* | `Window` → `WebviewWindow`, menu and tray API changes, plugin migration | https://tauri.app/start/migrate/from-tauri-1/ |
| Tauri, *Plugin overview* | Rust plugin registration plus JS package and permissions | https://tauri.app/plugin/ |
| Tauri, *Tauri Core Releases* | tauri 2.13.0 on 2026-11-28 | https://tauri.app/release/core/ |
| Rust, *Announcing Rust 1.100.1* | stable 1.100.1 on 2026-11-27 | https://blog.rust-lang.org/2026/11/27/Rust-1.100.1/ |

## Caveats

- Command argument naming, async borrowing behaviour and event targeting are version-dependent. Confirm them against the installed `tauri` crate version, not only the current docs.
- Tauri 2.13.0 is the latest core release recorded here; a patch may appear later.
- Rust stable moves every six weeks; read `rust-version` and the crate MSRV before upgrading.
