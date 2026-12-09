---
name: electron-architecture
description: "Use when designing or reviewing how an Electron app is divided between main, preload and renderer: deciding where a feature lives, shaping IPC contracts, designing the contextBridge API, managing window lifecycle and state ownership, or laying out the updater architecture. Activates when the question is 'where should this code run and how does it cross the boundary', not when the task is a pure security setting or a packaging detail."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: electron
  category: mobile-desktop
  kind: capability
---

# Electron architecture

Electron gives you three places to put code with very different powers: the main process (full Node and OS access), preload scripts (privileged but isolated), and renderers (web pages). Most long-term Electron problems are placement problems: business logic in a renderer that cannot be trusted, filesystem access in a preload that any page can call, or state duplicated between main and renderer. This skill designs and reviews those boundaries.

## Purpose and activation

Produce an explicit architecture: a process ownership map, a typed IPC contract, a minimal contextBridge surface, a window lifecycle, a state-ownership decision and an updater design. The outcome is a plan or review in which every piece of behavior has one owner and every crossing of a boundary is named.

Activate when:

- a new feature spans main and renderer;
- the existing preload exposes too much, too little, or the wrong shape;
- state is duplicated or out of sync between processes;
- windows, trays or multiple window types need a lifecycle;
- the updater interacts with app startup, windows or user data;
- you are reviewing an app's structure before a change or an upgrade.

When the task is really about sandbox, CSP, navigation or IPC validation, use `electron-security`. When it is about makers, signing or the update feed itself, use `electron-release`.

## When not to use

- Hardening the trust boundary (sandbox, `contextIsolation`, CSP, navigation, permissions, sender validation): use `electron-security`.
- Packaging, code signing, notarization, channels or the update server: use `electron-release`.
- Broad, still-unclassified Electron work: start at `electron`.
- Renderer UI structure, components, accessibility or styling: use `frontend` / `frontend-*`.
- Pure Node.js runtime questions in main (streams, workers, filesystem): use `nodejs`.
- The web app deployed outside the desktop shell: use the matching web framework skill.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Version | Installed Electron, Chromium and Node (`process.versions`), lockfile, and whether multiple Electron copies exist. |
| Process layout | Main entry, preload(s), renderer entries, utility processes, `WebContentsView`/`<webview>`, multiple window types. |
| IPC surface | Every channel: direction, `send`/`on` vs `invoke`/`handle`, payload and return types, sender checks, error handling. |
| Preload API | What `contextBridge.exposeInMainWorld` exposes, to which windows, and whether raw Electron objects leak. |
| State owners | Which process holds the source of truth for settings, documents, session, selection and caches; what is persisted and where. |
| Window lifecycle | Creation, `ready-to-show`, close vs hide, single-instance lock, macOS `activate`/`window-all-closed`, tray, deep links. |
| Updater | `autoUpdater`/`electron-updater`/`update-electron-app`, feed URL, channel, when it checks, what UI it drives, rollback. |
| Security defaults | `contextIsolation`, `sandbox`, `nodeIntegration`, CSP, navigation handlers (for context, owned by `electron-security`). |
| Build and test | Bundler targets per process, TypeScript setup, unit and end-to-end runner, CI commands. |
| Acceptance | The observable behavior: a packaged app action, an IPC round trip, a window transition, an update applied on a staged build. |

## Workflow

1. **State the outcome.** What the user observes, in which window, and how it is proven.
2. **Discover** the table above. Draw the current process diagram before proposing changes.
3. **Assign ownership.** For each responsibility choose exactly one owner: main, preload, renderer or utility. Prefer main for anything needing OS, filesystem, secrets, privileged network or native modules; renderer for presentation and ephemeral UI state.
4. **Design the contract.** For each crossing, define channel name, direction, payload schema, return/error shape, and who may call it.
5. **Design the preload.** Expose one narrow function per operation. Return plain, structured-cloneable data. Never expose `ipcRenderer`, `require`, `process` or an Electron object.
6. **Design state.** Name one source of truth per value. Decide what is persisted, where, and how renderers are notified of changes.
7. **Design lifecycle.** Specify window creation, show timing, close/hide/quit semantics, single-instance behavior and cleanup of listeners.
8. **Design the updater path.** Where updates are checked, who decides to download, how the user is notified, how the app restarts, and how a bad release is rolled back.
9. **Plan one vertical slice.** Main handler + preload function + renderer consumer + error/empty path + a test.
10. **Verify and report.** Type-check, unit test, end-to-end test, and a packaged smoke run. Report what was not checked.

## Boundaries and sequencing

| Concern | This skill decides | Detailed owner |
|---|---|---|
| Process placement | Which process owns a responsibility | This skill |
| IPC contract | Channel shape, payload, error model | `ipc-contracts.md` |
| Preload capability | What each window may call | This skill |
| State ownership | Durable vs ephemeral, who writes | This skill |
| Window lifecycle | Create, show, close, quit, reopen | `window-lifecycle.md` |
| Updater placement | Who checks, downloads, restarts, rolls back | `updater-architecture.md` |
| Hardening | Sandbox, CSP, sender validation | `electron-security` |
| Artifact and feed | Packaging, signing, channels | `electron-release` |

### Ownership map

For the feature in front of you, fill this in before writing code:

| Responsibility | Owner | Crosses a boundary? | Contract |
|---|---|---|---|
| Read/write files, call native APIs, hold secrets | Main | Renderer → main | `invoke`/`handle` |
| Expose a capability to the page | Preload | Preload → renderer | `contextBridge` function |
| Present data, capture intent | Renderer | — | UI events |
| Long or crash-prone work | Utility process | Main → utility | `UtilityProcess` + `MessagePort` |
| Persist settings and documents | Main | Main → disk | `app.getPath('userData')` |
| Push state changes | Main | Main → renderer | `webContents.send` |

Sequence one change: choose the process, define the contract, expose it narrowly, consume it in one renderer, prove the error path, then package and smoke-test. A change that edits main, preload and renderer at once without a contract is harder to review and harder to roll back.

## Correctness and design rules

- **Privilege follows the process.** Renderer code is untrusted whenever it can display attacker-influenced content. Keep privileged operations in main (or a utility process) behind a validated IPC handler.
- **The preload is a capability list.** Every exposed function is a permission granted to every page that loads that preload. Scope preloads per window and keep the list short.
- **IPC is an API, not a pipe.** Treat it like a network boundary: validate arguments, authorize the sender, return typed results, and never trust the renderer to enforce a rule.
- **Async by default.** Prefer `invoke`/`handle`. Avoid `sendSync`; it blocks the renderer.
- **One source of truth per value.** Do not mirror main-process state into a renderer store and write back independently. Either the renderer owns UI state or main owns durable state and pushes updates.
- **Windows have a lifecycle.** Create, show after `ready-to-show`, handle close intent, clean up listeners and timers, and decide whether closing quits or hides. Respect platform conventions.
- **The updater is part of architecture.** It touches startup timing, window state, user data and the release channel. Design it with the app, not after it.
- **Version-dependent.** Defaults and APIs move with Electron majors. Confirm the installed version before relying on a default.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Privileged logic in a renderer | Move it to main, expose one validated IPC call, and remove the renderer's direct access. |
| Over-broad preload (`ipcRenderer`, `shell`, `fs`) | Replace with narrow functions; keep validation in main. |
| Fire-and-forget IPC with no error path | Switch to `invoke`/`handle` and return a typed error; log the original in main. |
| State duplicated across processes | Pick the durable owner, delete the copy, push updates from the owner. |
| Listener leaks on window close | Remove `ipcRenderer`/`webContents` listeners and timers in the window's teardown. |
| Window shown before content is ready (flash) | Use `show: false` plus `ready-to-show`. |
| Update checked before the app is ready or applied at a bad moment | Gate on `app.isPackaged` and `whenReady`; prompt before `quitAndInstall`. |
| Updater and windows fight over restart | Define one owner of the restart decision and persist state before restarting. |
| Blocked by unknown version or missing reproduction | Report `blocked`, name the evidence gap, do not guess. |

## Verification and completion criteria

```bash
# project-native commands, adapt to the discovered toolchain
pnpm exec tsc --noEmit
pnpm test
pnpm package && pnpm make   # Forge; electron-builder equivalent otherwise
```

Task-specific evidence: a test that exercises the IPC round trip including the error path; a test that a renderer without the preload cannot reach the API; a window lifecycle test (open, close, reopen on macOS); a packaged smoke run; an updater dry run against a staged feed.

Complete when the ownership map is explicit, every IPC crossing has a schema and an error shape, the preload surface is minimal and typed, state has one owner per value, the lifecycle and updater paths are specified, checks ran with reported results, and residual risk is listed.

## Related first-party skills

- `electron` — the family entry point for broad or unclassified work.
- `electron-security` — sandbox, context isolation, CSP, navigation, permissions and IPC validation.
- `electron-release` — packaging, signing, channels, update feed and smoke tests.
- `frontend`, `frontend-architecture`, `frontend-components` — renderer UI structure and components.
- `nodejs` — main-process runtime semantics.
- `javascript`, `typescript` — language and typing, including preload declarations.
- `security` — threat modeling and authorization beyond Electron's checklist.
- `testing`, `testing-end-to-end` — test strategy and Electron end-to-end harnesses.

Load only what the task needs; related links are advisory, not transitive.

## External recommendations

None. No Electron-specific recommendation exists in `catalog/external-skills.yaml`. Use the official Electron documentation and this family. Recommendations are optional, disabled by default and never bundled.

## Sources

- Electron documentation, *Process Model* (v45.6.2), checked 2026-12-08: https://www.electronjs.org/docs/latest/tutorial/process-model
- Electron documentation, *Inter-Process Communication* (v45.6.2), checked 2026-12-08: https://www.electronjs.org/docs/latest/tutorial/ipc
- Electron documentation, *Context Isolation* (v45.6.2), checked 2026-12-08: https://www.electronjs.org/docs/latest/tutorial/context-isolation
- Electron documentation, *Security* (v45.6.2), checked 2026-12-08: https://www.electronjs.org/docs/latest/tutorial/security
- Electron releases feed, checked 2026-12-08: https://releases.electronjs.org/releases.json

The dated register is in [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [IPC contracts](references/ipc-contracts.md) | Designing channels, payload schemas, error shapes and sender validation. |
| [Window lifecycle](references/window-lifecycle.md) | Creating windows, show timing, close/quit semantics, multi-window and macOS behavior. |
| [Updater architecture](references/updater-architecture.md) | Placing update checks, download, restart and rollback in the app. |
| [Failure modes](references/failure-modes.md) | Diagnosing boundary leaks, dead IPC, duplicated state or lifecycle leaks. |
| [Sources](references/sources.md) | Verifying a version, URL or claim. |
