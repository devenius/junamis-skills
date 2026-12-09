# Window lifecycle

Windows are the app's visible state machine. Pin it down explicitly rather than inheriting accidental behavior.

## States

`created → loading → ready (shown) → hidden/minimized → closing → closed`

Decide for each transition:

- **Created**: who creates the window, with which preload, URL/file and `webPreferences`.
- **Loading**: what is loaded; `loadURL` vs `loadFile`; custom protocol vs `file://`.
- **Ready**: show on `ready-to-show` (avoid white flash with `show: false`), restore bounds, focus behavior.
- **Hidden/closing**: does close mean quit, hide to tray, or close this window only?
- **Closed**: destroy references, remove listeners and timers, release native resources.

## Platform conventions

| Platform | Convention |
|---|---|
| macOS | `window-all-closed` does not quit; reopen on `activate` when no windows remain; menu bar persists; app stays in dock unless hidden. |
| Windows | Closing the last window usually quits; single-instance focus behavior; taskbar grouping. |
| Linux | Similar to Windows, but desktop environment differences (tray, global menu) matter. |

```js
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow()
})
```

## Single instance and deep links

```js
if (!app.requestSingleInstanceLock()) app.quit()
app.on('second-instance', (_e, argv) => {
  const win = BrowserWindow.getAllWindows()[0]
  if (win) { if (win.isMinimized()) win.restore(); win.focus() }
  handleDeepLink(argv)
})
```

Register protocol handlers for the packaged app, validate incoming URLs as untrusted input, and route them to the right window.

## Multi-window designs

- Give each window type its own preload and its own privilege level. Do not reuse a privileged preload in a window that shows remote content.
- Keep a registry (`Map<id, BrowserWindow>`) and remove entries on `closed`.
- Decide which window owns global state and how other windows observe it (main broadcasts).
- Modals: prefer `parent` + `modal` on the same platform semantics rather than custom overlays for OS-level dialogs.

## Cleanup checklist

- `ipcRenderer` and `webContents` listeners removed.
- Intervals, timeouts and streams cancelled.
- Native handles and tray icons destroyed.
- No closure retains a destroyed `BrowserWindow`.
- Saved bounds and state persisted on close.

## Verification

Open, interact, close, reopen; on macOS close all windows and reactivate; launch a second instance; send a deep link while running and while stopped. Capture the behavior per platform, and mark platforms you could not run as not checked.
