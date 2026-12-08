# Updater architecture

Auto-update is a privileged, irreversible, supply-chain-shaped feature. Decide its place in the app before writing code.

## Components

| Piece | Owner | Decision |
|---|---|---|
| Update check | Main | When (startup, interval, manual), which channel, network policy |
| Download | Main | Automatic vs prompt, progress reporting to renderers |
| Apply/restart | Main | Who decides, how state is saved, how the user is prompted |
| UI | Renderer (via preload) | Progress, "restart to update", release notes |
| Feed and artifacts | Release pipeline | `electron-release` owns publishing, signing and channels |
| Rollback | Release pipeline + main | How a bad release is withdrawn and how clients recover |

## Built-in options

- **`autoUpdater`** (Electron core): Squirrel.Windows and Squirrel.Mac. Requires a Squirrel-compatible feed and, on macOS, a signed app. `setFeedURL({ url })`, `checkForUpdates()`, `quitAndInstall()`, and events such as `update-downloaded` and `error`.
- **`update-electron-app`**: a wrapper for `update.electronjs.org` or static storage. Convenient for public GitHub Releases apps.
- **`electron-updater`** (electron-builder ecosystem): more targets and channels, but it is a separate dependency with its own metadata format.
- **Self-hosted**: Hazel, Nuts, electron-release-server, Nucleus, or your own server implementing the Squirrel protocol.

Choose based on the packaging tool and where artifacts are published, then document it.

## Squirrel feed basics

- Windows: the feed path returns a `RELEASES` file pointing at `.nupkg` artifacts.
- macOS: the feed endpoint returns JSON with a mandatory `url` to a ZIP of the app (plus optional `name`, `notes`, `pub_date`), or `204 No Content` when there is no update.
- The app compares versions, so version numbers must increase and be unique per channel.

## Rules

- Only check when `app.isPackaged`; never run the updater in development.
- Initialize after `app.whenReady()` and after the window state that must survive restart is persisted.
- Keep a single owner of the restart decision. Broadcast progress; do not let two windows both call `quitAndInstall`.
- Serve over HTTPS. Protect signing keys and feed credentials (`security-secrets`).
- Keep the previous artifact available and document how to roll back (repoint the channel, publish a fixed version).
- Test against a staged feed and a staged build, never production users.
- Handle errors: offline, server error, signature failure, disk space. Log them and surface a safe message.
- Consider staged rollout and a kill switch in the feed.

## Verification

Build two versions, publish the older then the newer to a staging feed, install the older, and confirm: check → download → prompt → restart → new version. Then publish a deliberately broken build and confirm rollback. Record what was tested on which platform; macOS behavior depends on signing and notarization.
