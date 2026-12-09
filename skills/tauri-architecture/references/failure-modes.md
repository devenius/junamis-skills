# Architecture failure modes

## Command and IPC

| Symptom | Cause | Fix |
|---|---|---|
| `invoke` rejects with "command not found" | Not registered, or name mismatch | Register in the single `generate_handler!`; the name is the function name without the module prefix. |
| Only the last `invoke_handler` works | `invoke_handler` called twice | Merge into one `generate_handler!`. |
| Argument is `undefined` in Rust | camelCase/snake_case mismatch | Pass `invokeMessage` for `invoke_message`, or set `rename_all = "snake_case"`. |
| Compile error on `&str` in `async fn` | Borrowed argument in an async command | Use `String`, or return `Result<T, E>`. |
| Command blocks the UI | Synchronous command on the main thread | Make it `async` or `#[tauri::command(async)]`; move blocking work to `spawn_blocking`. |
| Error is unreadable in JS | `Err(String)` or a non-serializable error type | Use a typed error that implements `Serialize`; keep the message redacted. |
| Large binary response is slow | JSON serialization of a big vector | Return `tauri::ipc::Response` with raw bytes. |

## State

| Symptom | Cause | Fix |
|---|---|---|
| "state not managed for field ..." | `State<'_, T>` does not match the managed type | Match exactly, including `Mutex<...>`; a type alias helps. |
| Panic when calling `Manager::state()` | Type is not managed at all | Call `manage` in `setup`/builder before use. |
| Deadlock | Lock held across an await or re-locked in the same task | Shorten the guard scope; use an async mutex if awaiting while holding it. |
| Data race avoided but throughput poor | One global mutex for everything | Split state by concern or use `RwLock` where reads dominate. |

## Events

| Symptom | Cause | Fix |
|---|---|---|
| Listener never fires | Registered after the event, or wrong target | Register before the producer; use `emit_to` with a matching listener. |
| `unlisten is not a function` | The promise was not awaited | `const unlisten = await listen(...)`. |
| Handler fires twice | Duplicate registration on reconnect/HMR | Clean up in the effect teardown; verify one registration. |
| Events arrive out of order | Async listeners plus rapid emits | Use a channel for ordered streams. |
| Global listener misses a targeted event | Targeted events do not reach global listeners | Listen on the specific webview or opt into an `Any` target. |

## Plugins, windows and menus

| Symptom | Cause | Fix |
|---|---|---|
| JS plugin import fails | Rust plugin registered but JS package missing (or vice versa) | Wire both halves. |
| Plugin invoke denied | No permission in the capability | Add the narrow plugin permission via `tauri-security`. |
| New window has no API access | Capability targets only `main` | Add the new label to the intended capability, or create a separate one. |
| Every window can do everything | `"windows": ["*"]` with broad permissions | Split capabilities by window label. |
| Menu/tray code does not compile | Tauri 1 API copied into Tauri 2 | Use `tauri::menu::*` and `tauri::tray::*` with a `Manager`. |
| Works in `tauri dev`, fails in bundle | CSP or production origin | Inspect `connect-src` and the bundled origin; retest the bundle. |

## Reporting

State the exact command attempted, the output, the Tauri major, the platform, and what was not verified. Do not call a runtime rejection a compile-time guarantee, and do not claim an IPC path works on a platform you did not run.
