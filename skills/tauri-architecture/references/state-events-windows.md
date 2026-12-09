# State, events, plugins, windows and menus

## Managed state

```rust
use std::sync::Mutex;
use tauri::{Builder, Manager, State};

#[derive(Default)]
struct AppState { counter: u32 }

#[tauri::command]
fn increment(state: State<'_, Mutex<AppState>>) -> u32 {
    let mut state = state.lock().unwrap();
    state.counter += 1;
    state.counter
}

Builder::default()
    .manage(Mutex::new(AppState::default()))
    .invoke_handler(tauri::generate_handler![increment])
    .run(tauri::generate_context!())
    .unwrap();
```

- The managed type is the key. `State<'_, AppState>` will not find `Mutex<AppState>`; the failure is at runtime (`state not managed for field ...`), not compile time.
- Tauri already wraps managed state in `Arc`; do not add another `Arc` just for sharing.
- Use `app.state::<T>()` or `AppHandle::state::<T>()` outside commands.
- Prefer a short critical section. Use an async mutex only when the guard must live across an await point.

## Events

```rust
// Rust: emit to everyone
app.emit("download-started", &payload)?;
// Rust: emit to one window label
app.emit_to("settings", "settings-update-requested", &payload)?;
```

```ts
import { listen } from '@tauri-apps/api/event';
const unlisten = await listen<Payload>('download-started', (event) => {
  console.log(event.payload);
});
// later
unlisten();
```

- Events are async, untyped, JSON-only and cannot return a value.
- Global events reach all listeners; targeted events do not reach ordinary global listeners unless the listener opts into `{ target: { kind: 'Any' } }`.
- Always await the unlisten promise and call it on unmount. A listener that is not cleaned up leaks and duplicates handlers, especially under HMR or React StrictMode.
- For ordered, high-throughput or progress data, use `tauri::ipc::Channel` instead.

## Plugins

A plugin is two halves plus a permission:

1. Rust crate `tauri-plugin-<name>` and `.plugin(tauri_plugin_<name>::init())` (or a `Builder`).
2. JavaScript package `@tauri-apps/plugin-<name>`.
3. A permission identifier such as `<name>:default` in a capability file.

Registering only the Rust side leaves the JS import broken; installing only the JS side fails at invoke. Plugin commands are denied by default until the capability grants them.

## Windows and multiwindow

```rust
use tauri::{Manager, WebviewWindowBuilder, WebviewUrl};

app.get_webview_window("main");
WebviewWindowBuilder::new(app, "settings", WebviewUrl::App("settings.html".into()))
    .title("Settings")
    .inner_size(600.0, 400.0)
    .build()?;
```

- In Tauri 2 the Rust type is `WebviewWindow`; `Window` was the v1 name.
- Capabilities target window **labels**, not titles. Give each window the narrowest capability set it needs, and expose window creation only to privileged windows.
- Mobile builds use the entry point in `lib.rs`; desktop `main.rs` only calls it.

## Menus and tray

Tauri 2 exposes `tauri::menu::{MenuBuilder, MenuItemBuilder, SubmenuBuilder, PredefinedMenuItem}` and `tauri::tray::{TrayIconBuilder, TrayIconEvent}`. Menus are built with a `Manager` instance, typically in `setup`, then attached with `app.set_menu(menu)`. Menu events are handled with `app.on_menu_event(...)` or per item; tray menu and tray icon events are separate callbacks.

Do not copy Tauri 1 `SystemTray` or `MenuItem` examples into a Tauri 2 tree; the APIs were renamed and restructured.

## Configuration versus code

Prefer `tauri.conf.json` for static windows, bundle settings and plugin config. Create windows, menus and tray in Rust when they depend on runtime state or need tight capability separation. Keep `app.security.capabilities` explicit once you split capabilities across windows.
