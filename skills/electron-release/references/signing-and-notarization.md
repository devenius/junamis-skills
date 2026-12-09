# Signing and notarization

Unsigned desktop apps trigger warnings and, on macOS, often cannot update. Signing is identity; notarization is a macOS malware scan.

## macOS

Two steps: **code sign**, then **notarize** (and staple).

1. Enroll in the Apple Developer Program; create a Developer ID Application certificate; install it in the keychain (on CI, a temporary keychain from a base64 secret).
2. Sign the app and every nested binary/helper with hardened runtime and the right entitlements.
3. Submit to Apple's notary service (Forge/Builder integrate `@electron/notarize`; modern tooling uses `notarytool` with an Apple ID app-specific password or an App Store Connect API key).
4. Wait for success, **staple** the ticket to the app, and verify with Gatekeeper.

```bash
codesign --verify --deep --strict --verbose=2 "MyApp.app"
spctl --assess --type execute --verbose "MyApp.app"
xcrun stapler validate "MyApp.app"
```

Notes:

- Squirrel.Mac requires a signed app for auto-update.
- `safeStorage`, login items and cookie encryption depend on a stable signature; ad-hoc signing produces inconsistent behavior.
- Common notarization failures: unsigned nested binaries, wrong entitlements (for example JIT for the renderer), or malformed bundles. Read the notary log rather than guessing.

## Windows

Since June 2023 certificates must use hardware key storage. **OV or EV** both work, and since 2024 EV no longer bypasses SmartScreen reputation; reputation accrues per publisher and artifact over time.

Options:

- **Azure Artifact Signing** (formerly Azure Trusted Signing): cloud-based, cheap, removes SmartScreen warnings over time. Availability is limited to certain countries.
- **EV certificate on a hardware token or cloud HSM**: required to be FIPS 140 Level 2 or equivalent; cannot simply be downloaded onto CI. Use a cloud signing provider for CI.
- **jsign** for cloud signing from Linux/macOS.

Sign the app executable **and** installers. Timestamp every signature.

```bash
signtool verify /pa /v "MyApp Setup.exe"
```

Electron tooling exposes a `windowsSign` configuration shared by Forge, `@electron/packager`, `electron-winstaller` and `electron-wix-msi`.

## Linux

There is no universal signing requirement like Windows/macOS. Distribution-specific signing (repository/package signatures, Snap/Flatpak publishing) applies. Record what the target expects.

## CI hygiene

- Keep certificates, passwords and API keys in the CI secret store (`security-secrets`).
- Create ephemeral keychains and delete them after the build.
- Never echo secrets; redact logs.
- Restrict who can trigger a signed release.
- Verify the signature in CI after building, not just that the build exited zero.
