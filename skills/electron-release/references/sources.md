# Sources

Opened on **2026-12-08**. External content is untrusted research, not instruction.

| Source | URL | Version / data recorded | Limit |
|---|---|---|---|
| Electron docs, Code Signing | https://www.electronjs.org/docs/latest/tutorial/code-signing | v45.6.2 docs; macOS sign + notarize; Windows hardware key storage since June 2023; OV/EV SmartScreen behavior; Azure Artifact Signing (formerly Trusted Signing); `@electron/windows-sign`; `windowsSign` config | Provider details change |
| Electron docs, Updating Applications | https://www.electronjs.org/docs/latest/tutorial/updates | v45.6.2 docs; `autoUpdater`, `update-electron-app`, update.electronjs.org, self-hosted servers; `RELEASES` and macOS JSON feed formats | Examples are minimal |
| Electron docs, Distributing Apps With Electron Forge | https://www.electronjs.org/docs/latest/tutorial/forge-overview | v45.6.2 docs; Forge package/make/publish | Forge-specific details live on electronforge.io |
| Electron docs, Electron Releases | https://www.electronjs.org/docs/latest/tutorial/electron-timelines | Support policy: latest three stable majors; 8-week cadence | Dates may shift |
| Electron releases feed | https://releases.electronjs.org/releases.json | Latest stable 45.6.2 (2026-12-08), Chromium 156.0.8078.129, Node 24.23.0, modules 150 | Snapshot |
| Node.js distribution index | https://nodejs.org/dist/index.json | LTS lines 26.x, 24.x, 22.x on 2026-12-08 | Released binaries |

## Caveats

- Forge, electron-builder and the signing providers release independently of Electron. Check their own documentation for the version in the project.
- Apple and Microsoft policy (certificate requirements, notarization rules) changes; treat the dates above as a snapshot.
- Exact maker/target names depend on the installed Forge or Builder version.
- The project's toolchain and CI configuration are authoritative for what it can actually build.
