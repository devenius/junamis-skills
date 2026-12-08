# IPC and navigation

Two of the most exploited surfaces in Electron: messages crossing into main, and the app being steered to attacker-controlled pages.

## IPC trust model

- Any frame can, in theory, send to a channel: iframes, child windows, webviews.
- The renderer is untrusted; the handler is the enforcement point.
- Validate **who** (sender), **what** (payload), and **whether** (authorization) before acting.

## Sender validation

```js
ipcMain.handle('secrets:read', (event) => {
  const frame = event.senderFrame
  // frame may be null if it has gone away; compare origin, not URL
  if (!frame || frame.origin !== 'https://app.example') return null
  return readSecrets()
})
```

Use `senderFrame.origin`. A URL check is insufficient because `about:blank`, `blob:` and sandboxed documents can have misleading URLs. For multiple trusted windows, keep an explicit origin allowlist.

## Payload validation

```js
const schema = z.object({ id: z.string().uuid(), format: z.enum(['pdf', 'csv']) })

ipcMain.handle('report:export', async (event, raw) => {
  if (!trusted(event.senderFrame)) return { ok: false, code: 'forbidden' }
  const parsed = schema.safeParse(raw)
  if (!parsed.success) return { ok: false, code: 'invalid' }
  return { ok: true, data: await exportReport(parsed.data) }
})
```

Never interpolate renderer input into a shell command, SQL string, file path or `openExternal` call without validation.

## Preload

```js
contextBridge.exposeInMainWorld('api', {
  exportReport: (input) => ipcRenderer.invoke('report:export', input)
})
```

Do not expose `ipcRenderer`, and do not forward the event object.

## Navigation policy

```js
app.on('web-contents-created', (_e, contents) => {
  contents.on('will-navigate', (event, url) => {
    if (new URL(url).origin !== 'https://app.example') event.preventDefault()
  })
  contents.on('will-redirect', (event, url) => {
    if (new URL(url).origin !== 'https://app.example') event.preventDefault()
  })
  contents.setWindowOpenHandler(() => ({ action: 'deny' }))
})
```

- Handle `will-redirect` as well as `will-navigate`.
- Parse with the `URL` class; `startsWith` lets `https://app.example.attacker.com` through.
- Decide explicitly whether external links open in the user's browser, and only for safe schemes.

## `shell.openExternal`

```js
// Bad: any scheme, any host
shell.openExternal(userControlled)

// Good: allowlist
const u = new URL(userControlled)
if (u.protocol === 'https:' && allowlistedHosts.has(u.host)) shell.openExternal(u.href)
```

Untrusted URIs can trigger OS handlers and, on some platforms, command execution.

## Permissions

```js
session.defaultSession.setPermissionRequestHandler((wc, permission, callback) => {
  const origin = new URL(wc.getURL()).origin
  callback(permission === 'media' && origin === 'https://trusted.example')
})
```

Deny by default; allow least privilege. `session` is available after `app.whenReady()`.

## Webviews

If `<webview>` is enabled, intercept `will-attach-webview` on the host contents, delete the preload, force `nodeIntegration: false`, and verify the URL. Prefer `WebContentsView` or a separate window over `<webview>` for untrusted content.

## Protocol

Serve local content from a custom scheme with `protocol.handle`, validate the requested path against an allowlist, and register the scheme as privileged only as needed. `file://` pages can read arbitrary local files, so an XSS there is far worse.

## Verification

- Attempt privileged IPC from an iframe/child window; expect rejection.
- Attempt navigation to a foreign origin; expect prevention.
- Attempt `window.open`; expect denial or a safe route.
- Attempt an inline script under CSP; expect a violation.
