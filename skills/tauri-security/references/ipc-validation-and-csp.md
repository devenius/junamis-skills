# IPC validation and Content Security Policy

## Why validate in Rust

A capability decides *who may call*. It does not decide *what is safe*. The WebView can be compromised by XSS, a malicious remote page, or a supply-chain issue in the frontend. Every command argument is untrusted.

## Validation patterns

```rust
use std::path::{Path, PathBuf};

fn confined(root: &Path, candidate: &str) -> Result<PathBuf, String> {
    let root = root.canonicalize().map_err(|e| e.to_string())?;
    let path = root.join(candidate).canonicalize().map_err(|e| e.to_string())?;
    if !path.starts_with(&root) {
        return Err("path escapes the allowed root".into());
    }
    Ok(path)
}
```

- Canonicalize before checking, so `..` and symlinks are resolved.
- Prefer a server-chosen root plus a relative name over accepting an absolute path.
- Validate URLs by parsing and checking scheme, host and port against an allowlist.
- Bound lengths, sizes and numeric ranges.
- Never pass frontend strings to a shell. Use a fixed program and an argument vector; see the shell plugin's scope as well.
- Redact secrets and absolute paths from errors returned to the page.

## IPC request details

- Arguments are JSON; keys are camelCase by default.
- Raw requests (`tauri::ipc::Request`) include headers and a body. Treat headers as untrusted unless the transport guarantees them; validate size before reading.
- Channels stream data to the frontend; do not send more than the UI can consume.

## Content Security Policy

CSP is configured in `tauri.conf.json > app > security > csp` as a string or an object. It is **only enabled if set**. Tauri hashes local scripts and uses nonces for styles and external scripts at compile time, so you only describe what is unique to your app.

```json
{
  "app": {
    "security": {
      "csp": {
        "default-src": "'self'",
        "connect-src": "ipc: http://ipc.localhost",
        "img-src": "'self' asset: http://asset.localhost blob: data:",
        "style-src": "'self'",
        "script-src": "'self'"
      }
    }
  }
}
```

Guidance:

- Start from `default-src 'self'` and add only what the app needs.
- `connect-src` must allow the IPC transport your Tauri version uses (`ipc:` / `http://ipc.localhost`).
- WASM frontends need `'wasm-unsafe-eval'` in `script-src`.
- Avoid `'unsafe-inline'`, `'unsafe-eval'`, `*` and remote CDNs. Self-host dependencies.
- Asset images need `asset:` and the asset origin in `img-src`.
- Do not set `dangerousDisableAssetCspModification` to silence a CSP error; fix the source instead.
- `httpHeaders` can add related headers; check the Tauri HTTP headers page.

## Verification

1. Build the bundled app, not just the dev server (the origin differs).
2. Open the WebView inspector and confirm the effective CSP.
3. Attempt to load a disallowed script/style/image and confirm it is blocked.
4. Attempt to call a forbidden command and confirm rejection.
5. Attempt a traversal path and confirm the Rust validation rejects it.
6. Record what was blocked and what was not tested.
