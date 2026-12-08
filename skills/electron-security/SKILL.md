---
name: electron-security
description: "Use when hardening an Electron app or reviewing its trust boundary: sandboxing, contextIsolation, nodeIntegration, webSecurity, Content-Security-Policy, navigation and window-open restrictions, permission handlers, IPC sender and payload validation, webview/fuse configuration, and dependency vulnerability response. Activates on 'is this Electron app safe' work rather than on general IPC design or packaging."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: electron
  category: mobile-desktop
  kind: capability
---

# Electron security

Electron is not a browser. Renderer code can reach the filesystem, the shell and the OS through whatever the app exposes, and an XSS that would be a website nuisance can become remote code execution. The goal is to keep every renderer as close to a normal web page as possible and put privilege behind a small, validated main-process boundary.

## Purpose and activation

Produce a security assessment and concrete hardening changes: the current webPreferences and trust boundaries, a prioritized gap list against Electron's guidance, the IPC validation model, the navigation/permission policy, the fuse and dependency posture, and verification that the hardening actually holds.

Activate when:

- setting up a new Electron app's security defaults;
- reviewing `webPreferences`, CSP, navigation, permissions or fuses;
- an app loads remote or user-generated content in a renderer;
- IPC handlers act on renderer input without validation;
- responding to an Electron/Chromium/Node/dependency advisory;
- migrating from insecure legacy settings (`nodeIntegration: true`, `contextIsolation: false`).

Use `electron-architecture` for the shape of the IPC contract itself and `electron-release` for signing, notarization and shipping.

## When not to use

- Designing process responsibilities, IPC schemas or window lifecycle: use `electron-architecture`.
- Packaging, code signing, notarization, channels or updater feed: use `electron-release`.
- Broad unclassified Electron work: start at `electron`.
- Generic web security (authz, sessions, CSRF, secrets) outside Electron: use `security`; credentials and signing keys: `security-secrets`.
- Renderer UI or accessibility: use `frontend` / `frontend-*`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Version | Electron, Chromium, Node (`process.versions`), and whether the Electron line is still supported (latest three stable majors). |
| Renderer content | Local only, trusted remote, or arbitrary remote/user content. This decides how strict everything else must be. |
| webPreferences | `contextIsolation`, `sandbox`, `nodeIntegration`, `nodeIntegrationInWorker`, `nodeIntegrationInSubFrames`, `webSecurity`, `allowRunningInsecureContent`, `experimentalFeatures`, `enableBlinkFeatures`, `preload`, `webviewTag`. |
| Preload surface | Everything exposed through `contextBridge`, to which windows, and whether raw Electron objects or broad callbacks leak. |
| IPC | Channels, handlers, whether `event.senderFrame` is validated, whether arguments are validated, what privileged actions they perform. |
| Navigation | `will-navigate`, `will-redirect`, `setWindowOpenHandler`, `shell.openExternal` usage, `<webview>` creation and `will-attach-webview`. |
| Permissions | `setPermissionRequestHandler` / `setPermissionCheckHandler`, which sessions, which origins. |
| CSP | Header or meta, directives, inline/eval usage, remote script origins. |
| Protocol | `file://` vs a custom protocol (`protocol.handle`), privileged scheme registration. |
| Fuses | `@electron/fuses` settings in the packaged app: `RunAsNode`, `EnableNodeCliInspectArguments`, asar integrity, `OnlyLoadAppFromAsar`, cookie encryption. |
| Dependencies | `npm audit` / `pnpm audit`, lockfile, native modules, Electron version support, SBOM. |
| Acceptance | A documented configuration and a negative test proving a renderer cannot reach privilege it should not have. |

## Workflow

1. **Classify the renderer.** Local-only, trusted remote, or untrusted. Everything else follows from this.
2. **Inventory the boundary.** Map each renderer, its preload, its IPC surface and what it loads.
3. **Check defaults and overrides.** Confirm `contextIsolation`, `sandbox`, `nodeIntegration` explicitly rather than assuming.
4. **Apply the checklist in priority order.** Node integration for remote content, context isolation, sandbox, CSP, navigation, window creation, permissions, IPC validation, protocol, fuses.
5. **Reduce the preload.** One function per operation; no raw `ipcRenderer`, `shell`, `fs`, `process` or Electron objects.
6. **Validate in main.** Sender origin and payload schema for every handler; authorize and keep privileged work there.
7. **Harden dependencies and the runtime.** Supported Electron, audited packages, minimal native modules, fuses flipped, asar integrity.
8. **Test negatively.** Prove the renderer cannot do what it should not: no `require`, no Node globals, no unexpected navigation, no arbitrary `shell.openExternal`, no privileged IPC from an untrusted frame.
9. **Report.** Current state, gaps fixed, gaps remaining, evidence, and what was not tested.

## Correctness, security and operations

Defaults, verified against the Electron 45 documentation (2026-12-08):

- `nodeIntegration` is **off** by default since Electron 5.
- `contextIsolation` is **on** by default since Electron 12.
- `sandbox` is **on** by default since Electron 20.
- **Disabling `contextIsolation` also disables the sandbox**, regardless of `sandbox: true`.

Core rules:

- **Never enable Node.js integration in a renderer that loads remote content.** XSS then becomes RCE.
- **Keep `webSecurity` enabled.** Disabling it also enables insecure content.
- **Content is untrusted unless it is bundled.** Treat user-generated HTML/Markdown, remote pages, iframes and `<webview>` as hostile.
- **Use a restrictive CSP.** `default-src 'self'` and `script-src 'self'`; avoid `'unsafe-inline'` and `'unsafe-eval'`; prefer an HTTP header via `webRequest.onHeadersReceived` over a meta tag where possible.
- **Restrict navigation and window creation.** Compare parsed origins with the `URL` parser, not `startsWith`. Deny unexpected `window.open`.
- **Handle permissions explicitly.** By default Electron approves permission requests unless a handler is set; set one that denies by default and allows only what a trusted origin needs.
- **Validate the IPC sender.** Use `event.senderFrame` origin, not a URL that may be `about:blank` or `blob:`.
- **Avoid `file://`.** Serve local content from a custom protocol so it cannot read arbitrary files.
- **Never pass untrusted data to `shell.openExternal`.** It can launch arbitrary handlers.
- **Flip fuses in the packaged app.** Remove `RunAsNode`, `EnableNodeCliInspectArguments` and other unneeded capabilities; enable asar integrity and `OnlyLoadAppFromAsar` where compatible.
- **Stay supported.** The Electron team supports the latest three stable majors; Chromium and Node vulnerabilities are fixed by upgrading.
- **Version-dependent.** Every default and API above must be re-checked against the installed major.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| `nodeIntegration: true` with remote content | Set false, keep `contextIsolation`, move privileged work to main, expose narrow IPC. |
| `contextIsolation: false` "to make the preload work" | Rewrite the preload with `contextBridge`; do not trade isolation for convenience. |
| Sandbox believed on but off (because isolation was disabled) | Re-enable `contextIsolation`; verify `process.sandboxed`/behavior in the renderer. |
| Broad preload API | Replace with function-per-operation; validate in main. |
| No sender validation | Check `event.senderFrame` origin for every handler. |
| Permissive CSP or inline scripts | Move to external scripts, tighten directives, deliver via header. |
| Navigation to attacker origin | `will-navigate` + `setWindowOpenHandler` with parsed-origin allowlists. |
| `shell.openExternal` on user input | Allowlist schemes and exact origins; open in the browser only for safe URLs. |
| Unsupported Electron with known Chromium CVEs | Upgrade one major at a time using breaking-change notes. |
| Vulnerable dependency | Audit, update or replace, and verify the packaged artifact again. |
| Blocked by unavailable platform or unknown version | Report `blocked`, name the missing evidence, do not assert safety. |

## Verification and completion criteria

```bash
# Environment and dependency posture
node -e "console.log(process.versions)"     # run inside the app
pnpm audit                                 # or npm audit / yarn audit
rg -n "nodeIntegration|contextIsolation|sandbox|webSecurity|webviewTag" .
rg -n "will-navigate|setWindowOpenHandler|setPermissionRequestHandler|senderFrame" .
rg -n "openExternal|nodeIntegrationInWorker|enableBlinkFeatures" .

# Fuses (after packaging)
npx @electron/fuses read --app path/to/packaged-app
```

Negative tests: a renderer probe asserting `require`, `module`, `process` and `Buffer` are unavailable; an iframe or child window attempting a privileged IPC channel and being rejected; a navigation attempt to a foreign origin being blocked; a permission request being denied; a `window.open` being denied or routed safely. Run the checks against the packaged app, not only the dev server.

Complete when the renderer classification is recorded, each checklist item is fixed or explicitly accepted with a reason, IPC senders and payloads are validated, CSP and navigation policy are in place, fuses and dependency posture are checked, negative tests ran with reported results, and remaining risk is listed.

## Related first-party skills

- `electron` — family entry point.
- `electron-architecture` — process ownership, IPC contract shape, window lifecycle.
- `electron-release` — signing, notarization, channels, fuses at release time.
- `security` and `security-secrets` — threat modeling, authorization policy, secret handling.
- `frontend` / `frontend-*` — safe renderer UI and untrusted content rendering.
- `nodejs` and `javascript` — main-process runtime and language semantics.
- `testing` and `testing-end-to-end` — negative-test harness design.

Load only what the task needs; related links are advisory, not transitive.

## External recommendations

None. No Electron-specific recommendation exists in `catalog/external-skills.yaml`. Use the official Electron security documentation and this family. Recommendations are optional, disabled by default and never bundled.

## Sources

- Electron documentation, *Security* (v45.6.2), checked 2026-12-08: https://www.electronjs.org/docs/latest/tutorial/security
- Electron documentation, *Context Isolation* (v45.6.2), checked 2026-12-08: https://www.electronjs.org/docs/latest/tutorial/context-isolation
- Electron documentation, *Inter-Process Communication* (v45.6.2), checked 2026-12-08: https://www.electronjs.org/docs/latest/tutorial/ipc
- Electron documentation, *Electron Releases* (support policy), checked 2026-12-08: https://www.electronjs.org/docs/latest/tutorial/electron-timelines
- Electron releases feed, checked 2026-12-08: https://releases.electronjs.org/releases.json

The dated register is in [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Hardening checklist](references/hardening-checklist.md) | Auditing webPreferences, CSP, fuses and protocol choices item by item. |
| [IPC and navigation](references/ipc-and-navigation.md) | Designing sender validation, payload checks, navigation and permission policy. |
| [Dependency hardening](references/dependency-hardening.md) | Handling Electron/Chromium/Node advisories and npm dependency risk. |
| [Failure modes](references/failure-modes.md) | A suspected isolation bypass, XSS escalation or unsafe exposure needs a cause and fix. |
| [Sources](references/sources.md) | Verifying a version, URL or claim. |
