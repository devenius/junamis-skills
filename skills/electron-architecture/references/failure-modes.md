# Failure modes

Architecture failures show up as symptoms in the wrong place. Use the table to locate the boundary.

## Boundary leaks

| Symptom | Likely cause | Fix |
|---|---|---|
| Renderer imports `fs`, `path` or a native module | Bundler targeted Node for renderer, or `nodeIntegration` was enabled | Target the renderer for the browser, move the work to main, expose an IPC function |
| Preload exposes `ipcRenderer` or `require` | Convenience shortcut | Narrow function-per-operation API; validate in main |
| Any loaded page can call a privileged API | Shared preload across windows of different trust | Per-window preloads; validate sender origin |
| Secrets appear in renderer bundle | Main-only config imported into renderer code | Keep secrets in main; pass only non-sensitive results |

## IPC failures

| Symptom | Likely cause | Fix |
|---|---|---|
| Handler never runs | Channel typo; `send` vs `invoke` mismatch | Compare names and pattern on both sides |
| Promise rejects with vague message | Error thrown in `ipcMain.handle` is serialized | Catch in main, log the original, return a typed error |
| Data missing fields | Payload was not structured-cloneable or was over-serialized | Pass plain objects; validate with a schema |
| Duplicate handling after reload | Handler registered per window creation | Register once at startup, or remove on teardown |
| Race between responses | Multiple in-flight requests share a channel with no id | Use `invoke` per request or include a request id |

## State failures

| Symptom | Likely cause | Fix |
|---|---|---|
| Renderer and main disagree | Two independent copies written by both | Choose the durable owner, push updates, delete the copy |
| Settings lost on restart | State only in renderer memory | Persist in main to `app.getPath('userData')` |
| Stale UI after update | Main changed data without notifying windows | Broadcast a state-change event |
| Cross-window inconsistency | Each window owns a private copy | Centralize in main, subscribe in windows |

## Lifecycle failures

| Symptom | Likely cause | Fix |
|---|---|---|
| White flash on open | Window shown before content ready | `show: false` + `ready-to-show` |
| App stays alive after close | Tray, hidden window or listener holds it | Decide close semantics; destroy on quit |
| macOS reopen shows nothing | No `activate` handler | Recreate the window when none exist |
| Memory grows per window | Listeners/timers not removed | Clean up on `closed` |
| Second launch opens a second app | No single-instance lock | `requestSingleInstanceLock` + `second-instance` |

## Updater failures

| Symptom | Likely cause | Fix |
|---|---|---|
| Update loop | Version not bumped or feed serves same artifact | Verify version and feed contents per channel |
| Update never downloads | Unsigned macOS app, wrong URL, missing metadata | Sign/notarize; verify `RELEASES`/JSON; check logs |
| New build crashes at startup | No rollback, untested artifact | Stage releases, keep previous artifact, add kill switch |
| Restart loses work | State not persisted before `quitAndInstall` | Persist first, then restart |
| Two windows both restart | Restart decision not centralized | One owner in main |

## Reporting

If the version, platform, signing identity or reproduction is unavailable, report `blocked` with the missing evidence and the smallest decision needed. Never present a conditional guess as verified.
