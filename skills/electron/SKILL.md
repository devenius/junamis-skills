---
name: electron
description: "Use for broad or mixed Electron desktop-app work that spans more than one concern: planning a feature across main, preload and renderer; reviewing an app end to end; deciding whether a problem belongs to architecture, security or release; or choosing an upgrade path across Electron majors. Acts as the electron family entry point: it discovers the installed Electron, bundled Chromium and Node versions plus the process layout first, then selects the smallest useful set of children instead of loading all of them."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: electron
  category: mobile-desktop
  kind: framework
---

# Electron

Electron is one product built from three programs that share a single bundle: a Node.js-powered main process, Chromium renderers, and preload scripts that bridge the two. It also ships a browser engine and a Node runtime, so a bug can come from your code, from Chromium, from Node, from a native dependency or from the packaging layer. The family exists to keep those layers distinct: identify which process owns the behavior and which version supplies it before changing anything.

## Purpose and activation

Plan and review Electron work at the level where process boundaries, security posture, window lifecycle, packaging and verification meet. The outcome is a scoped change or review with a named process owner, an explicit trust boundary, the minimum set of capabilities, and a verification path that runs the packaged app, not just the dev server.

Activate when:

- a request names Electron but not a specific concern ("make our desktop app faster", "our window is blank");
- several concerns interact (IPC contract, preload API, sandbox, auto-update);
- you must choose between Squirrel/Forge, electron-builder or a custom pipeline before doing narrow work;
- you are reviewing an Electron app before release or an upgrade;
- the same symptom could belong to a renderer, a preload script, the main process or a native module.

Deactivate once the task resolves to one capability and load that child directly. Do not carry the family for a one-line `webPreferences` fix.

## When not to use

- Main/renderer/preload responsibilities or the IPC contract are the subject: use `electron-architecture`.
- Sandbox, `contextIsolation`, CSP, navigation, permission or IPC validation hardening is the subject: use `electron-security`.
- Packaging, signing, notarization, auto-update or smoke tests are the subject: use `electron-release`.
- The UI itself (layout, components, accessibility, styling) belongs to `frontend` and `frontend-*`; Electron only provides the shell.
- Pure Node.js server or CLI behavior belongs to `nodejs`; language mechanics belong to `javascript`.
- Installers, CI/CD, hosting or distribution infrastructure belongs to `devops-*`; generic secret handling belongs to `security-secrets`.
- Mobile or web deployment of the same codebase belongs to the matching mobile/web skill.

## Project discovery

Record evidence before giving version-specific advice. Do not assume "current Electron".

| Area | Evidence to collect |
|---|---|
| Electron version | `electron` in `devDependencies`, the lockfile entry, and at runtime `process.versions.electron`; note beta/nightly or multiple copies. |
| Bundled runtimes | `process.versions.chrome`, `process.versions.node` and `process.versions.v8` from the running app or the `electron` npm metadata. These move with every Electron major. |
| Package manager and scripts | `package.json` scripts, lockfile, workspace layout, and the exact `start`, `package`, `make`, `publish` and `test` commands. |
| Process layout | Main entry, preload scripts, renderer entry points, any `UtilityProcess`, `WebContentsView` or `<webview>`. |
| Security posture | `contextIsolation`, `sandbox`, `nodeIntegration`, `webSecurity`, CSP, navigation and window-open handlers, permission handler, enabled fuses. |
| Window lifecycle | Window creation, show/ready-to-show, close/hide, single-instance lock, macOS `activate` and `window-all-closed` behavior, tray/menus. |
| IPC surface | Channels, direction, payload shapes, sender validation, and which are exposed through `contextBridge`. |
| Packaging and update | Electron Forge or electron-builder, makers/targets, `autoUpdater`/`electron-updater`/`update-electron-app`, feed URL, channels, rollback. |
| Signing | Windows signing method, macOS certificate and notarization, Linux packaging identity. |
| Tests | Unit, end-to-end (Playwright or WebdriverIO Electron support), smoke test of the packaged artifact, CI jobs. |
| Acceptance | The observable outcome: a packaged build that performs an action, a passing test, a recorded IPC exchange. |

If the Electron major cannot be established, stop before recommending APIs. The same code can behave differently across majors because Chromium, Node and Electron defaults all change.

## Workflow

1. **State the outcome.** One or two sentences: what the user must observe, in which process, and how it will be proven.
2. **Discover.** Fill the table above. Capture a baseline from the unmodified tree: launch the app, run the existing tests, package once if the pipeline is available.
3. **Classify.** Greenfield feature, change, review, upgrade, performance investigation or incident. Name the single thing that defines done.
4. **Map the processes and trust boundaries.** For the behavior in question, name which process executes it, what data crosses into the renderer, and who is trusted. A renderer that loads any remote content is untrusted.
5. **Select minimally.** Use the child table below. Record why each child is loaded and why each adjacent child is not.
6. **Plan one vertical slice.** Include the main-process action, the preload contract, the renderer consumer, the error/empty path, and the packaged-app check.
7. **Decide under version constraints.** Prefer the project's existing pattern. For a newer API or default, state the minimum Electron version, the migration cost and the fallback.
8. **Implement or review, then verify.** Keep the change scoped. Run type, lint, unit, end-to-end and one packaged smoke check. Report passed, failed and not run separately.

### Child selection

All three children are independently selectable. Never require all of them.

| Child | Load when | Do not load when | Use instead |
|---|---|---|---|
| `electron-architecture` | Process responsibilities, IPC contracts, context isolation design, window lifecycle or updater architecture shape the task. | The task is a pure security setting or a packaging detail. | `electron-security`, `electron-release` |
| `electron-security` | Sandboxing, `contextIsolation`, `nodeIntegration`, CSP, navigation/permission restriction, IPC validation or dependency hardening is central. | No trust boundary or attacker-controlled input is involved. | `electron-architecture` for the contract itself |
| `electron-release` | Packaging, makers/targets, code signing, notarization, channels, auto-update or packaged smoke tests are the subject. | The app cannot yet run correctly in development. | Fix architecture/security first |

### Cross-domain composition

Add a skill only for a concern the task actually has:

- `frontend` / `frontend-*` for renderer UI structure, accessibility, forms, feedback and design systems. Electron owns the shell, not shared UI method.
- `nodejs` for main-process runtime semantics: streams, workers, filesystem, child processes, module resolution.
- `javascript` or `typescript` for language and typing mechanics, including preload type declarations.
- `security` for threat modeling, authorization or untrusted-input policy beyond Electron's own checklist; `security-secrets` for credentials and signing secrets.
- `devops-deployment`, `devops-ci-cd`, `github-actions-workflows` for build matrices, artifact storage and release automation.
- `testing`, `testing-end-to-end` for test strategy and harness design; `performance` for measurement method.

A narrow task loads one child and at most one adjacent skill. Loading the whole frontend, Node and DevOps catalogs produces contradictory advice.

## Correctness, security and operations

- **Version before API.** Electron defaults changed repeatedly: `nodeIntegration` is off by default since 5, `contextIsolation` since 12, and `sandbox` since 20. Code written for an older default may now be insecure or broken. Check the installed major and the [breaking changes](https://www.electronjs.org/docs/latest/breaking-changes) before relying on a flag.
- **Three trust levels, not two.** The main process is fully privileged; preload scripts are privileged but isolated; renderers are web pages and must be treated as untrusted whenever they can display attacker-influenced content. Never move privileged work into a renderer for convenience.
- **The preload is a contract, not a leak.** Expose one narrow function per operation through `contextBridge`; never expose `ipcRenderer`, `require`, `process` or the raw Electron API object.
- **Dev is not packaged.** `app.isPackaged`, the asar layout, code signing and the update feed differ between `electron .` and an installed build. Verify the artifact you will ship.
- **Auto-update is a supply-chain path.** Whoever controls the feed or signing key controls every installed client. Protect keys, serve over HTTPS, keep a rollback path, and never test against production users.
- **Native modules follow the Electron ABI.** Rebuild them against the installed Electron headers; a module that works under system Node may fail under Electron.
- **Measure before optimizing.** Startup, memory and render cost come from different places (main-process work, bundle size, number of windows, GPU). Capture a profile before changing anything.
- **Keep the dependency and fuse surface small.** Remove unused Electron APIs from the renderer, disable unnecessary fuses, and update Electron to stay inside the supported window.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Wrong process blamed (renderer bug hunted in main or vice versa) | Reproduce with DevTools and main-process logs; identify the executing process before editing. |
| Version fiction (API or default from memory) | Read `process.versions` and the API docs for that major; downgrade the claim or state the upgrade prerequisite. |
| Security regression hidden by a dev-only convenience | Re-test with the packaged build and security warnings enabled; restore `contextIsolation`/`sandbox`. |
| Blank window | Check renderer load errors, CSP, preload path (must be absolute), and whether the window is shown before `ready-to-show`. |
| IPC silently does nothing | Verify the channel name on both sides, whether it is `send`/`on` or `invoke`/`handle`, and that the preload actually exposed it. |
| Update loops or ships a broken build | Stage the release, test the packaged artifact, keep the previous version available, and roll back the channel. |
| Native module ABI mismatch | Rebuild for the installed Electron version; confirm the `.node` binary loads in the packaged app. |
| Blocked by an unknown version, unavailable platform or missing signing identity | Report `blocked`, name the missing evidence, and do not present a conditional guess as verified. |

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**.

```bash
pnpm start                 # or the project's dev command
pnpm test                  # unit/end-to-end runner as configured
pnpm package && pnpm make  # Forge; or the electron-builder equivalent
```

Add task-specific evidence: a launch of the packaged artifact exercising the changed path; a recorded IPC exchange; `process.versions` printed from the app; a security-warning-free console; a smoke test that opens the window, performs the action and closes cleanly.

Complete when:

- the Electron, Chromium and Node versions are recorded with evidence;
- the owning process and trust boundary are explicit;
- selected and deliberately rejected children are justified;
- error, empty and unauthorized paths are covered where they exist;
- packaging, signing and update impact is addressed or explicitly out of scope;
- the relevant checks ran and their results are reported;
- unverified assumptions and residual risk are listed with a next check.

## Related first-party skills

- `electron-architecture`, `electron-security`, `electron-release` — the three children. Select with the table above.
- `frontend` and `frontend-*` — renderer UI, accessibility, layout and design systems.
- `javascript`, `typescript` and `nodejs` — language, typing and main-process runtime semantics.
- `security` and `security-secrets` — threat modeling, authorization, credentials and signing secrets.
- `devops-deployment`, `devops-ci-cd`, `github-actions-workflows` — release automation and distribution.
- `testing`, `testing-end-to-end`, `performance` — test strategy, Electron end-to-end harnesses and measurement.

Load only what the task needs; related links are advisory, not transitive.

## External recommendations

None. No Electron-specific recommendation exists in `catalog/external-skills.yaml`. Use the official Electron documentation and this family. Recommendations are optional, disabled by default and never bundled.

## Sources

- Electron releases feed, checked 2026-12-08: https://releases.electronjs.org/releases.json
- Node.js distribution index (current LTS lines), checked 2026-12-08: https://nodejs.org/dist/index.json
- Electron documentation, *Process Model* (v45.6.2), checked 2026-12-08: https://www.electronjs.org/docs/latest/tutorial/process-model
- Electron documentation, *Security* (v45.6.2), checked 2026-12-08: https://www.electronjs.org/docs/latest/tutorial/security
- Electron documentation, *Electron Releases* (support policy), checked 2026-12-08: https://www.electronjs.org/docs/latest/tutorial/electron-timelines

The dated register with versions is in [sources](references/sources.md). The installed version in the project's lockfile is authoritative for what applies.

## Reference map

| File | Load when |
|---|---|
| [Process model and discovery](references/process-model.md) | Mapping main, preload, renderer and utility processes, and collecting version evidence. |
| [Family selection](references/family-selection.md) | Choosing between architecture, security and release, and composing with frontend, nodejs and devops skills. |
| [Failure modes](references/failure-modes.md) | A blank window, dead IPC, update loop, ABI mismatch or security regression needs a cause and recovery path. |
| [Sources](references/sources.md) | Verifying which Electron version, URL or claim supports a statement. |
