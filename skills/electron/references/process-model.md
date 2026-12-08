# Process model and project discovery

Electron inherits Chromium's multi-process design. Understanding which process runs a piece of code is the first diagnostic step and the first security decision.

## The four process types

| Process | Runtime | Privilege | Owns |
|---|---|---|---|
| Main | Node.js | Full OS/Node access | App lifecycle, windows, menus, tray, dialogs, native modules, auto-update, IPC handlers |
| Renderer | Chromium (web page) | Untrusted when it can show remote or user content | DOM, UI, web APIs; one process per `BrowserWindow`, `WebContentsView` or `<webview>` |
| Preload | Renderer context, isolated world | Privileged but isolated | The narrow bridge between a renderer and the main process via `contextBridge` |
| Utility | Node.js | Full Node access, separate lifetime | Crash-prone, CPU-heavy or untrusted services; can talk to renderers with `MessagePort` |

The main process creates windows with `BrowserWindow`. Each window hosts a renderer. Preload scripts run before the page loads and are the only sanctioned place to expose main-process capability to the page.

## Discovery commands and evidence

Collect these from the project rather than from memory:

```bash
# Declared and resolved Electron version
node -p "require('./package.json').devDependencies.electron"
node -p "require('electron/package.json').version"

# Runtime versions (inside the app, main or renderer)
node -e "console.log(process.versions)"   # under Electron: electron, chrome, node, v8, modules

# Layout
ls -1 main preload src 2>/dev/null
rg -n "webPreferences|preload|contextIsolation|sandbox|nodeIntegration" .
rg -n "contextBridge|ipcMain|ipcRenderer|webContents.send" .
rg -n "forge|electron-builder|autoUpdater|electron-updater|update-electron-app" package.json
```

Record: Electron major, bundled Chromium and Node versions, module ABI (`process.versions.modules`), package manager, build tool, test runner, and the exact CI commands.

## Version anchors (checked 2026-12-08)

- Latest stable Electron at authoring time: **45.6.2**, bundling **Chromium 156.0.8078.129**, **Node.js 24.23.0** and V8 15.6.75.95. Electron 46 was in beta.
- Electron supports the **latest three stable majors**, releases a major every 8 weeks, and follows Chromium's even-number cadence.
- Node.js current LTS lines were **26.x** ("Lithium"), **24.x** ("Krypton") and **22.x** ("Jod"). Electron's bundled Node is independent of the Node on the developer machine.

Always confirm with the project's lockfile. A project may be several majors behind, and the supported window closes quickly.

## Reading the layout

- **Two-package apps** (Forge/Builder templates) keep main, preload and renderer in separate build graphs. Check each graph's target (Node vs browser) and externalization.
- **Single-bundle apps** may run main and preload through the same bundler. Verify that Node built-ins are externalized for main/preload and not bundled into the renderer.
- **Multiple preloads** are legitimate when windows have different privileges. Map each preload to its window and its exposed API; do not reuse a privileged preload in an untrusted window.
- **Multiple Electron copies** in a monorepo cause ABI and behavior mismatches. Deduplicate resolution before debugging anything else.

## What to establish before advising

1. Electron major and bundled Chromium/Node.
2. Which process executes the behavior in question.
3. What content each renderer loads (local only, trusted remote, or arbitrary remote).
4. The current security defaults and any explicit overrides.
5. The packaging tool, targets, update mechanism and signing status.
6. The acceptance check and whether it runs against a packaged artifact.
