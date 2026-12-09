# Signing and the updater

There are two independent signatures. Keep them separate.

| Signature | Proves | Key location |
|---|---|---|
| Platform code signing (Apple Developer ID, Windows Authenticode, Linux package signing) | The publisher produced the binary | Certificate in keychain/keystore or CI secret |
| Tauri updater signature | The update came from the holder of the updater private key | Private key in CI secret or hardware store; public key in `tauri.conf.json` |

## macOS

- Create a Developer ID Application certificate (direct distribution) or Apple Distribution certificate (App Store).
- `security find-identity -v -p codesigning` lists valid identities.
- Configure `bundle.macOS.signingIdentity` or `APPLE_SIGNING_IDENTITY`.
- For CI, export the certificate as base64 `.p12` and set `APPLE_CERTIFICATE` and `APPLE_CERTIFICATE_PASSWORD`.
- Notarization uses App Store Connect API credentials (`APPLE_API_ISSUER`, `APPLE_API_KEY`, `APPLE_API_KEY_PATH`) or an Apple ID. Developer ID apps require notarization and stapling.
- Ad-hoc signing (`signingIdentity: "-"`) helps local Apple Silicon execution but does not satisfy Gatekeeper for downloaded apps.

## Windows

- Obtain a code-signing certificate (OV or EV; EV no longer bypasses SmartScreen instantly).
- Configure `bundle.windows.certificateThumbprint`, `digestAlgorithm` and `timestampUrl`, or a `signCommand`.
- Cross-building Windows installers from Linux/macOS requires a custom `signCommand`, because the default signer is Windows-only.
- Azure Key Vault / Azure Artifact Signing workflows keep the key off the build machine; configure them through `signCommand`.
- SmartScreen reputation accrues over releases signed with the same certificate; a fresh certificate starts with warnings.

## Linux

Package signing is optional for many direct downloads but expected by repositories (Debian/RPM/Flatpak). Follow the distribution's signing process; the Tauri Linux signing page covers the supported setup.

## Updater setup

1. Generate keys once: `npm run tauri signer generate -- -w ~/.tauri/myapp.key`. Never commit them.
2. Put the public key in `plugins.updater.pubkey` (content, not a file path).
3. Set `bundle.createUpdaterArtifacts` to `true` (or `v1Compatible` while migrating).
4. Export `TAURI_SIGNING_PRIVATE_KEY` (content or path) and optionally `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` when building. `.env` files are not read by the signing step.
5. Configure `plugins.updater.endpoints`; TLS is enforced in production. `dangerousInsecureTransportProtocol` exists but should be avoided.
6. Serve a static JSON manifest or a dynamic server. The required keys are `version`, `platforms.<target>.url` and `platforms.<target>.signature`; Tauri validates the whole file before the version.
7. Grant the updater permission in a capability (`updater:default` or narrower `updater:allow-*`).
8. Test an upgrade from the previous released version, not from a debug build.

## Rollback

- Keep the previous signed installers and the previous manifest.
- Withdraw or repoint the manifest if a release must stop.
- By default the updater only installs a greater version. Allowing a downgrade requires the updater builder's `version_comparator`; do it deliberately and test it.
- On Windows the app exits before installing; unsaved state must be handled with the before-exit hook.
- A rollback is not a substitute for testing; a bad release that already installed cannot always be undone remotely.

## Key custody

Back up the updater private key offline. If it is lost, already-installed apps can never receive another update. If it leaks, rotate the public key in a release while you still can, and treat the old key as compromised. Use hardware-backed signing where available.
