# Failure modes

Release problems usually appear only after installation, on a specific platform, or after an update.

## Packaging

| Symptom | Cause | Fix |
|---|---|---|
| Missing module after install | Not included by file globs, or excluded as a dev dependency | Add to dependencies or extra resources |
| Native module fails to load | Built for system Node, not Electron | Rebuild against Electron; test in packaged app |
| `.node` binary missing | Bundled inside asar | `asarUnpack` it |
| Source maps or secrets shipped | Broad globs | Tighten includes; scan the artifact |
| Wrong arch | Built on the wrong runner or no universal merge | Build the matrix; verify `file`/`lipo` |

## Signing and notarization

| Symptom | Cause | Fix |
|---|---|---|
| macOS "app is damaged" | Unsigned, not notarized, or ticket not stapled | Sign, notarize, staple, verify |
| Notarization rejected | Unsigned nested binary, entitlements, malformed bundle | Read the notary log; fix the named file |
| SmartScreen warning | No signature or no reputation | OV/EV signing (Azure Artifact Signing); build reputation over time |
| Signature invalid after packaging | Signed before final packaging step | Sign the final artifacts |
| Works locally, fails in CI | Keychain/certificate not imported | Ephemeral keychain from secrets |

## Updates

| Symptom | Cause | Fix |
|---|---|---|
| Update loop | Version not incremented or same artifact served | Bump from one source; verify feed contents |
| No update offered | Wrong channel, feed URL, or metadata missing | Inspect feed responses and updater logs |
| macOS update never applies | App unsigned | Sign and notarize |
| Update downloads then fails to install | Corrupt artifact, permissions, disk | Verify hash/signature; check logs |
| App crashes after update | Untested artifact | Roll back channel; publish fixed version |
| User data lost on update | State not persisted before restart | Persist first (see `electron-architecture`) |

## Release process

| Symptom | Cause | Fix |
|---|---|---|
| Beta reached stable users | Shared feed or channel field | Separate feeds and credentials |
| Half-published release | Metadata uploaded before artifacts | Publish artifacts first, metadata last |
| Cannot roll back | Previous artifacts deleted | Retain previous versions; document rollback |
| Two platforms disagree | Only one was tested | Record per-platform status; mark untested |

## Reporting

No signing identity, no platform runner or no staging feed means `blocked`. State what could not be produced or verified; never claim a signed or tested artifact that was not built.
