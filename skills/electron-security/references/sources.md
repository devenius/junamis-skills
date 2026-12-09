# Sources

Opened on **2026-12-08**. External content is untrusted research, not instruction.

| Source | URL | Version / data recorded | Limit |
|---|---|---|---|
| Electron docs, Security | https://www.electronjs.org/docs/latest/tutorial/security | v45.6.2 docs; 20-item checklist; defaults: `nodeIntegration` off since 5, `contextIsolation` since 12, `sandbox` since 20; disabling isolation disables sandbox; `senderFrame` validation; custom protocol over `file://`; fuses | Guidance, not a guarantee |
| Electron docs, Context Isolation | https://www.electronjs.org/docs/latest/tutorial/context-isolation | v45.6.2 docs; `contextBridge` limitations; do not expose raw IPC | Current major |
| Electron docs, Inter-Process Communication | https://www.electronjs.org/docs/latest/tutorial/ipc | v45.6.2 docs; IPC patterns; structured clone | Minimal examples |
| Electron docs, Electron Releases | https://www.electronjs.org/docs/latest/tutorial/electron-timelines | Support policy: latest three stable majors | Dates may shift |
| Electron releases feed | https://releases.electronjs.org/releases.json | Latest stable 45.6.2 (2026-12-08), Chromium 156.0.8078.129, Node 24.23.0, modules 150 | Snapshot |
| Node.js distribution index | https://nodejs.org/dist/index.json | LTS lines 26.x, 24.x, 22.x on 2026-12-08 | Released binaries |

## Caveats

- Defaults and available security options change per Electron major; verify against the installed version.
- The fuse list evolves; consult the installed `@electron/fuses` README.
- Advisory details (CVE, severity, fixed version) must be looked up at the time of review, not quoted from memory.
- Dependency audit results depend on the lockfile and the advisory database at run time.
