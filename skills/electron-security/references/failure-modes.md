# Failure modes

Security failures in Electron are usually configuration regressions hidden by a working dev build.

## Isolation failures

| Symptom | Cause | Fix |
|---|---|---|
| Renderer can `require` | `nodeIntegration: true`, or bundler targeted Node | Disable it; move work to main; fix the bundler target |
| Renderer can see preload globals directly | `contextIsolation: false` | Re-enable and use `contextBridge` |
| Sandbox unexpectedly off | `contextIsolation` disabled (it overrides `sandbox`) | Re-enable isolation; verify in the app |
| `process`/`Buffer` present in renderer | Node integration, or a leaked preload object | Remove the leak; validate the expose list |

## Exposure failures

| Symptom | Cause | Fix |
|---|---|---|
| Any page can call privileged API | Shared preload, raw `ipcRenderer`, no sender check | Per-window preload; validate `senderFrame.origin` |
| XSS becomes RCE | Node integration plus untrusted content | Isolation + narrow IPC + CSP |
| Untrusted link opens arbitrary handler | `shell.openExternal` on user input | Scheme/host allowlist |
| Camera/mic granted silently | No permission handler (default approves) | Deny-by-default handler |
| New window with attacker URL | No `setWindowOpenHandler` | Deny unless intended |
| Navigation to attacker origin | No `will-navigate`/`will-redirect` guard | Parse and allowlist origins |
| `file://` XSS reads local files | `file://` content | Custom protocol with path allowlist |

## CSP failures

| Symptom | Cause | Fix |
|---|---|---|
| CSP ignored | Meta tag typo, or header overridden | Deliver via header; check DevTools |
| Inline scripts blocked after hardening | Inline handlers/styles | Move to external files |
| `'unsafe-eval'` required by a lib | Dependency evaluates strings | Replace the dependency or isolate it |

## Version and dependency failures

| Symptom | Cause | Fix |
|---|---|---|
| Known Chromium CVE unpatched | Electron line out of support | Upgrade within supported majors |
| Native module crash | ABI mismatch | Rebuild against Electron |
| Dev-only package shipped | Broad globs | Tighten packaging; scan the artifact |
| Secret in bundle | Env var imported into renderer | Keep in main; rotate the secret |

## Fuses and packaging

| Symptom | Cause | Fix |
|---|---|---|
| App runs as plain Node | `RunAsNode` fuse enabled | Flip with `@electron/fuses` |
| Debugger attachable | `EnableNodeCliInspectArguments` enabled | Disable the fuse |
| Asar can be swapped | Integrity validation off | Enable asar integrity and `OnlyLoadAppFromAsar` if compatible |

## Reporting

If a platform cannot be tested, a version is unknown, or a security claim depends on unavailable evidence, report `blocked` or `not verified`. Never assert an app is secure because a checklist was skimmed. State exactly which items were checked, how, and which remain.
