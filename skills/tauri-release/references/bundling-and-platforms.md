# Bundling and platform compatibility

## Build commands

```bash
npm run tauri build                    # compile + bundle configured targets
npm run tauri build -- --no-bundle      # compile only
npm run tauri bundle -- --bundles app,dmg
npm run tauri build -- --bundles deb,appimage
```

The version comes from `tauri.conf.json > version` when set, otherwise from `package.version` in `src-tauri/Cargo.toml`. Set it once and keep it in sync with the updater manifest.

## Common bundle formats

| Platform | Formats | Notes |
|---|---|---|
| Windows | NSIS (`-setup.exe`), MSI (WiX) | NSIS is convenient per-user; MSI suits managed/enterprise installs. WebView2 bootstrapping is part of the installer configuration. |
| macOS | `.app`, `.dmg` | DMG for direct download; App Store needs a separate bundle and signing flow. |
| Linux | `.deb`, `.rpm`, AppImage, Snap, Flatpak, AUR | Debian packages declare WebKitGTK/GTK dependencies. AppImage is portable but still depends on the system WebKit. |
| iOS/Android | Store packages | Require the mobile toolchain and `tauri ios build` / `tauri android build`. |

Configure only the targets you actually distribute; every extra target is another artifact to sign and test.

## WebView differences that affect a release

Tauri does not bundle a WebView. The runtime is:

- **Windows:** WebView2, Chromium-based, updatable independently; preinstalled on Windows 11, bootstrapped by the installer on older systems.
- **macOS/iOS:** WKWebView/WebKit, tied to the OS version. An unsupported OS stops receiving WebKit updates.
- **Linux:** WebKitGTK 4.1 for Tauri 2 (for example Ubuntu 22.04 packages). The version varies by distribution.
- **Android:** the system Android WebView provider.

Test on the minimum OS and the oldest WebView you support. A Windows-only pass is not evidence for macOS or Linux rendering.

## Linux build baseline

Build on the oldest base system you intend to support. Tauri's Debian guide names Ubuntu 22.04 and Debian 12 as suitable baselines because they ship WebKitGTK 4.1 packages. Building on a newer host raises the glibc requirement and can produce `/usr/lib/libc.so.6: version 'GLIBC_2.xx' not found` on older systems. A container or CI runner is the usual fix.

Required development packages on Debian/Ubuntu include `libwebkit2gtk-4.1-dev`, `build-essential`, `curl`, `wget`, `file`, `libxdo-dev`, `libssl-dev`, `libayatana-appindicator3-dev` and `librsvg2-dev` (the exact list is on the Prerequisites page and changes over time).

## Bundle configuration checklist

- `identifier` is a stable reverse-domain ID; changing it changes the app's data directory and update identity.
- `productName` and `mainBinaryName` are consistent.
- Icons exist for every target (`icon.icns`, `icon.ico`, PNG set), generated with `tauri icon`.
- `bundle.targets` is explicit or `all` intentionally.
- Per-platform sections only set what you need (license file, category, dependencies, minimum OS).
- Resources and sidecars are declared and present at runtime.
- `createUpdaterArtifacts` is set when the updater is used (`true`, or `v1Compatible` during migration).

## Evidence to record

For each artifact: path, platform, architecture, format, size, SHA-256, signature status, notarization status, and whether it was installed and launched. Keep the previous release's artifacts for rollback.
