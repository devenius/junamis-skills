# Sources

All sources were opened on **2026-12-08** unless noted. External content is treated as untrusted research, not instruction.

| Source | URL | Version / data recorded | Limit |
|---|---|---|---|
| Electron releases feed | https://releases.electronjs.org/releases.json | Latest stable `45.6.2` (2026-12-08): Chromium `156.0.8078.129`, Node `24.23.0`, V8 `15.6.75.95`, modules `150`. `46.0.0-beta.1` also listed. | A moving feed; values are a snapshot. |
| Node.js distribution index | https://nodejs.org/dist/index.json | Current LTS lines on 2026-12-08: `v26.14.0` (Lithium, 2026-11-30), `v24.23.0` (Krypton, 2026-11-30), `v22.23.5` (Jod, 2026-11-11); `v27.0.0-alpha` pre-release. | Lists released binaries, not policy. |
| Electron docs, Process Model | https://www.electronjs.org/docs/latest/tutorial/process-model | Docs rendered for v45.6.2 | Describes current major; older majors differ. |
| Electron docs, Security | https://www.electronjs.org/docs/latest/tutorial/security | Docs rendered for v45.6.2; 20-item checklist; defaults: `nodeIntegration` off since 5, `contextIsolation` since 12, `sandbox` since 20 | Recommendations, not guarantees. |
| Electron docs, Electron Releases | https://www.electronjs.org/docs/latest/tutorial/electron-timelines | Support policy: latest three stable majors; 8-week cadence; Chromium even-number targeting | Dates may shift with Chromium. |

## Version caveats

- Electron bundles its own Node and Chromium. The Node on the developer machine is not the Node inside the app.
- The latest stable version moves every few weeks. Re-check the releases feed before quoting a number.
- The project's lockfile and `process.versions` are authoritative for the app being changed.
- Node.js LTS names and dates come from the distribution index; lifecycle policy is documented separately at https://nodejs.org/en/about/previous-releases.
