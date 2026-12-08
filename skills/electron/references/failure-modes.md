# Failure modes

Symptoms in Electron are easily misattributed because three runtimes and several processes are involved. Diagnose the layer before editing.

## Blank or broken window

| Check | Evidence |
|---|---|
| Renderer load failure | `webContents.on('did-fail-load')`, DevTools console, the URL actually loaded |
| Preload path | Must be absolute; a relative path silently fails to load |
| Preload error | `webContents.on('preload-error')`, main-process stderr |
| CSP blocking | Console CSP violations; `script-src` vs inline scripts |
| Window never shown | `show: false` without `ready-to-show`; hidden or off-screen bounds |
| Bundler target wrong | Renderer bundle contains `require`/Node built-ins, or main bundle was browser-targeted |

Fix the layer that fails. Do not add `nodeIntegration: true` to work around a preload error.

## IPC does nothing

- Channel names differ between preload and main.
- `send`/`on` mixed with `invoke`/`handle`; `invoke` needs a handler that returns a value.
- The preload exposed nothing, or exposed a raw `ipcRenderer` that the renderer never called.
- The payload is not structured-cloneable (a `WebContents`, `BrowserWindow`, class instance or DOM object).
- Errors thrown in `ipcMain.handle` reach the renderer only as a serialized message; log the original in main.

## Version and ABI

- Native module fails with `NODE_MODULE_VERSION` mismatch: rebuild against the installed Electron.
- API exists in docs but not in the installed major: check the versioned API page or `process.versions.electron`.
- Behavior changed because a default changed (`contextIsolation`, `sandbox`, `nodeIntegration`).

## Security regressions

- A dev-only shortcut (`webSecurity: false`, `nodeIntegration: true`, permissive CSP) reaches production. Re-test the packaged build with security warnings enabled.
- Disabling `contextIsolation` also disables the sandbox, even if `sandbox: true` was set.
- The preload exposes a broad API (`ipcRenderer.on`, `shell.openExternal`) that any loaded page can call.

## Packaging and updates

- Works in dev, fails when packaged: asar paths, missing `asarUnpack` for native binaries, resources not included, `__dirname` assumptions, unsigned binaries.
- Update loop: version not incremented, feed serving the same artifact, channel mismatch, or a crash on launch of the new build.
- Update never applies: unsigned macOS app (Squirrel.Mac requires signing), wrong feed URL, missing `RELEASES`/JSON metadata, or app not packaged.
- Rollback missing: keep the previous artifact and a way to point the channel back.

## Reporting blocked work

When the version, platform, signing identity or reproduction is unavailable, report `blocked`. Name the missing evidence and the smallest decision needed. Do not present a conditional guess as verified.
