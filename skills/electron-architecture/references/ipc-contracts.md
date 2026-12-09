# IPC contracts

Treat every IPC channel as a public API between a privileged process and an untrusted one.

## Channel shapes

| Pattern | APIs | Use |
|---|---|---|
| Renderer → main, one-way | `ipcRenderer.send` / `ipcMain.on` | Fire-and-forget notifications where loss is acceptable |
| Renderer → main, request/response | `ipcRenderer.invoke` / `ipcMain.handle` | Almost everything: returns a Promise, supports errors |
| Main → renderer | `webContents.send` / `ipcRenderer.on` | Pushing events (menu actions, update progress, state changes) |
| Renderer ↔ renderer | `MessagePort` passed by main | High-frequency or direct streams; main brokers the port |

Prefer `invoke`/`handle`. `sendSync` blocks the renderer and should be avoided.

## Contract template

For each channel record:

- **Name** and namespace (`reports:export`, not `export`).
- **Direction** and pattern.
- **Request** schema: plain, structured-cloneable fields; no class instances, functions, DOM nodes or Electron objects.
- **Response** schema: a discriminated result such as `{ ok: true, data } | { ok: false, code, message }` rather than throwing raw errors across the boundary.
- **Authorization**: which sender origins/frames may call it.
- **Side effects**: files written, network calls, native dialogs, state changed.
- **Idempotency and cancellation**: what happens on retry or when the window closes mid-call.

## Main-process handler

```js
ipcMain.handle('reports:export', async (event, request) => {
  if (!isTrustedFrame(event.senderFrame)) return { ok: false, code: 'forbidden' }
  const parsed = ExportRequest.safeParse(request)
  if (!parsed.success) return { ok: false, code: 'invalid', message: 'bad request' }
  try {
    const result = await exportReport(parsed.data) // all privileged work here
    return { ok: true, data: result }
  } catch (err) {
    log.error(err)
    return { ok: false, code: 'export-failed', message: 'Export failed' }
  }
})
```

Validate the sender, validate the payload, keep the privileged work in main, and do not leak internal error details to the renderer.

## Preload

```js
contextBridge.exposeInMainWorld('reports', {
  export: (request) => ipcRenderer.invoke('reports:export', request)
})
```

One function per operation. Do not expose `ipcRenderer`, and do not pass callbacks straight to `ipcRenderer.on` (the event object leaks the sender).

## Review checklist

- Every channel has one owner and one documented purpose.
- Every handler validates sender and arguments.
- No channel returns more data than the renderer needs.
- Errors are typed and logged in main.
- No listener outlives its window.
- Payloads are structured-cloneable.
