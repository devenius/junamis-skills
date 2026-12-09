# Auto-update and channels

The update feed is a supply-chain boundary: controlling it controls every installed client. Design it with the same care as signing.

## Mechanism

| Option | Used with | Notes |
|---|---|---|
| `autoUpdater` (Electron core) | Squirrel.Windows / Squirrel.Mac | Built in; feed must follow the Squirrel protocol |
| `update-electron-app` | `update.electronjs.org` or static storage | Convenience wrapper; good for public GitHub Releases |
| `electron-updater` | electron-builder | Own metadata format; supports more providers and channels |
| Hazel / Nuts / electron-release-server / Nucleus | Self-hosted | Own deployment and auth |

In-app placement, prompting and restart ownership belong to `electron-architecture`.

## Squirrel feed formats

Windows: the feed path serves a `RELEASES` file listing `.nupkg` artifacts with hashes and sizes.

macOS: the feed endpoint returns JSON with a mandatory `url` to a ZIP of the app, plus optional `name`, `notes`, `pub_date`; return `204 No Content` when there is no update.

Version comparison is done by the client, so versions must be strictly increasing per channel.

## Channels

- Separate feeds (or metadata paths) per channel: `stable`, `beta`, `nightly`.
- Credentials and signing keys per channel; a beta build must not be publishable to stable by accident.
- Record which channel each artifact belongs to in CI.
- Consider staged rollout (percentage) and a server-side kill switch so a bad release can be stopped without a new build.

## Publishing order

1. Build and sign artifacts.
2. Smoke-test the packaged artifact.
3. Upload artifacts (immutable, content-addressed where possible).
4. Publish metadata last, atomically.
5. Verify the client sees the new version on a staging install.

A client must never see metadata pointing at a missing or unsigned binary.

## Rollback

- Withdraw or unpublish the bad metadata.
- Repoint the channel to the previous good version.
- Publish a fixed version with a higher number (clients generally do not downgrade automatically).
- Keep the previous artifacts available.
- Communicate to users; document who can act and how quickly.

## Verification

On a staging feed: install the previous version, trigger the check, observe download and prompt, restart, confirm the new version and that user data survived. Then test the rollback path. Record platform coverage; macOS depends on signing and notarization.
