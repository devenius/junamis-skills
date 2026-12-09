# Packaging

Two toolchains dominate, and they are both first-class. Pick one with a reason.

## Electron Forge vs electron-builder

| Area | Electron Forge | electron-builder |
|---|---|---|
| Ownership | Official Electron toolchain | Independent, widely used |
| Config | `forge.config.js/ts` with makers, publishers, plugins | `electron-builder.yml` / `build` key in `package.json` |
| Packaging base | `@electron/packager` | Its own packager |
| Installers | Makers: Squirrel.Windows, WiX MSI, DMG, PKG, ZIP, DEB, RPM, Flatpak, Snap, AppX | NSIS, MSI, DMG, PKG, AppImage, deb, rpm, snap, and more |
| Auto-update | Squirrel + `autoUpdater`, `update-electron-app` | `electron-updater` with its own metadata |
| When it fits | Official integration, Squirrel-style updates, Forge plugins | Broad target matrix, existing Builder config, cross-platform installers |

Do not migrate a working pipeline just to follow fashion. Prefer the tool the project already uses unless the target or update requirement is unmet.

## Core concepts

- **Packaging** produces the app directory (`--dir` / `package`): the Electron binary, your code in an asar, and resources.
- **Making** produces installers/archives from the packaged app.
- **Publishing** uploads artifacts and metadata to a host.
- **asar** bundles source into one archive. Native binaries and files that must exist on disk need `asarUnpack` (Forge/Builer) or equivalent.
- **Extra resources** are files outside the asar (icons, binaries, licenses) copied into `resources/`.
- **Universal macOS builds** combine x64 and arm64; verify native modules support both.

## Build matrix

Decide explicitly:

- OS: Windows, macOS, Linux (which distributions).
- Architecture: x64, arm64, universal, ia32 (usually not).
- Channel: stable, beta, nightly.
- Which combinations are produced in CI, which are tested, and which are unsupported.

Cross-building is limited: macOS signing and notarization need macOS, Windows signing commonly needs Windows or a cloud signing service. Record where each artifact is built.

## Minimal config concerns

- `appId` / `productName` / `executableName` consistent across installers and update metadata.
- Icon and metadata per platform.
- File globs: include what runs, exclude tests, sources, maps and secrets.
- Native modules: rebuild against Electron (`@electron/rebuild` in Forge; Builder handles it).
- Protocol handlers and file associations.
- Fuses and asar integrity applied after packaging.

## Verification

- Package, then run the packaged app before making an installer.
- Install on a clean machine or fresh runner.
- Compare the installed file list with the intended resources; confirm no source maps or secrets shipped.
- Record the artifact size and the update metadata produced.
