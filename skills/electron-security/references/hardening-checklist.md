# Hardening checklist

Ordered by impact, derived from Electron's security guidance (checked 2026-12-08). Work top to bottom; early items dominate.

## 1. Renderer classification

- Local bundled content only?
- Trusted remote content?
- Arbitrary remote or user-generated content?

The stricter the content, the stricter everything below. Never load remote content with Node integration.

## 2. webPreferences

| Setting | Safe value | Note |
|---|---|---|
| `nodeIntegration` | `false` | Default since Electron 5 |
| `contextIsolation` | `true` | Default since 12; disabling also disables sandbox |
| `sandbox` | `true` | Default since 20 |
| `webSecurity` | `true` | Disabling also allows insecure content |
| `allowRunningInsecureContent` | `false` | Default |
| `experimentalFeatures` | `false` | Default |
| `enableBlinkFeatures` | unset | Do not enable speculatively |
| `nodeIntegrationInWorker` | `false` | |
| `nodeIntegrationInSubFrames` | `false` | |
| `webviewTag` | `false` unless truly needed | `<webview>` adds a privileged surface |
| `preload` | absolute path, per window | Scoped to the window's trust level |

## 3. Preload exposure

- One function per operation; no `ipcRenderer`, `require`, `process`, `shell`, `fs` or Electron object.
- No callback passed directly to `ipcRenderer.on` (the event leaks the sender).
- Types declared for the exposed API.
- Different preloads for windows of different trust.

## 4. Content Security Policy

```
default-src 'self';
script-src 'self';
style-src 'self' 'unsafe-inline';   # only if the UI needs it
img-src 'self' data:;
connect-src 'self' https://api.example.com;
```

- Prefer an HTTP header via `session.defaultSession.webRequest.onHeadersReceived` over a meta tag.
- No `'unsafe-eval'`; remove `'unsafe-inline'` for scripts.
- Remote script origins must be justified and pinned.

## 5. Navigation and windows

- `will-navigate` and `will-redirect`: parse the URL and compare the origin.
- `setWindowOpenHandler`: return `{ action: 'deny' }` unless a specific window is intended.
- `shell.openExternal`: only allowlisted schemes and exact origins.
- `<webview>`: verify with `will-attach-webview`, strip preload, force `nodeIntegration: false`.
- `app.on('web-contents-created')` to apply policy to every contents instance.

## 6. Permissions

```js
session.defaultSession.setPermissionRequestHandler((wc, permission, callback) => {
  const url = new URL(wc.getURL())
  if (permission === 'notifications' && url.origin === 'https://trusted.example') return callback(true)
  callback(false)
})
```

Deny by default. Also set a permission check handler where supported.

## 7. IPC

- Validate `event.senderFrame` origin.
- Validate the payload with a schema.
- Keep privileged work in main.
- Return typed errors, not stack traces.

## 8. Protocol and files

- Prefer a custom protocol over `file://` (`protocol.handle`).
- Do not serve arbitrary filesystem paths from a handler.
- Restrict which origins can use the protocol.

## 9. Fuses and packaging

Using `@electron/fuses` on the packaged app:

- Disable `RunAsNode`.
- Disable `EnableNodeCliInspectArguments` and `EnableNodeOptionsEnvironmentVariable` if not needed.
- Enable `EnableEmbeddedAsarIntegrityValidation` and `OnlyLoadAppFromAsar` where compatible.
- Enable cookie encryption if the platform supports it.
- Check the current fuse list in the installed `@electron/fuses` README; names evolve.

## 10. Version and dependencies

- Electron within the latest three stable majors.
- Audited npm dependencies; minimal native modules.
- No secrets in the renderer bundle.
- SBOM and provenance where the project requires them.

## 11. Negative tests

- Renderer cannot access `require`, `process`, `Buffer`, `module`.
- Untrusted frame cannot call privileged IPC.
- Foreign navigation and `window.open` are blocked.
- Permission requests are denied.
- CSP blocks an injected inline script.
