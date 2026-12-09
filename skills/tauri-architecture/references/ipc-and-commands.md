# IPC and commands

Tauri's IPC is a request from the WebView to a registered command in the Rust core. The frontend is untrusted; the command is the trust boundary.

## Defining a command

```rust
// src-tauri/src/lib.rs
#[tauri::command]
fn greet(name: String) -> String {
    format!("Hello, {name}!")
}
```

Register every command in one call:

```rust
tauri::Builder::default()
    .invoke_handler(tauri::generate_handler![greet])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
```

Calling it twice keeps only the last registration. Command names must be unique across modules.

From the frontend:

```ts
import { invoke } from '@tauri-apps/api/core';
const message = await invoke<string>('greet', { name: 'Ada' });
```

## Arguments

- JavaScript keys are camelCase by default; Rust parameters are snake_case. `invoke_message` is passed as `invokeMessage`.
- Use `#[tauri::command(rename_all = "snake_case")]` to change the convention.
- Arguments must implement `serde::Deserialize`; returns must implement `serde::Serialize`.
- Commands defined in `lib.rs` cannot be `pub`; commands in a separate module should be `pub` and registered with their module path (`commands::greet`). The invoke name still omits the module prefix.

## Returns and errors

```rust
#[derive(Debug, thiserror::Error)]
enum Error {
    #[error(transparent)]
    Io(#[from] std::io::Error),
}

impl serde::Serialize for Error {
    fn serialize<S: serde::Serializer>(&self, s: S) -> Result<S::Ok, S::Error> {
        s.serialize_str(&self.to_string())
    }
}

#[tauri::command]
fn read_config(path: String) -> Result<String, Error> {
    std::fs::read_to_string(path).map_err(Error::from)
}
```

A `Result::Err` rejects the JavaScript promise. Do not leak secrets or absolute paths in error strings. A typed error that serializes to a stable shape (for example `{ kind, message }`) is easier for the frontend to handle than a free-form string.

## Async commands

```rust
#[tauri::command]
async fn fetch(url: String) -> Result<String, String> {
    // do async work
    Ok(url)
}
```

- Async commands run on Tauri's async runtime, not the main thread.
- Borrowed arguments (`&str`, `State<'_, T>`) cannot be used in an async command unless the return type is a `Result`.
- Non-async commands run on the main thread unless declared `#[tauri::command(async)]`. Keep blocking work off the main thread.
- Never hold a `std::sync::MutexGuard` across `.await`.

## Channels for streaming

```rust
use tauri::ipc::Channel;

#[tauri::command]
async fn stream(channel: Channel<String>) {
    for chunk in ["a", "b", "c"] {
        let _ = channel.send(chunk.to_string());
    }
}
```

Channels are the recommended mechanism for streamed data and progress. Events are simpler but unordered under async handlers.

## Raw payloads

Returning `tauri::ipc::Response` avoids JSON serialization for large byte buffers. A command can also accept `tauri::ipc::Request` to read raw bodies and headers, for example an upload with an `Authorization` header. Validate the header and the body size in Rust.

## Validation checklist

- Arguments are typed and bounded (length, range, path root).
- Paths are canonicalized and checked against an allowed directory.
- No shell string is built from frontend input.
- Errors are typed, redacted and do not include secrets.
- The command is registered exactly once.
- State parameters match the managed type exactly.
- The IPC path was invoked in the bundled app, not only the dev server.
