# Signing and builds

Load when a build cannot be signed, archived or exported.

## Objects in the chain

| Object | What it is | Where it lives |
|---|---|---|
| Team ID | Apple Developer team | App Store Connect / developer account |
| Bundle ID | Unique app identifier | Developer portal, project, App Store Connect record |
| Capability | Feature the bundle ID allows (push, app groups, …) | Developer portal + entitlements |
| Certificate | Identity used to sign (`Apple Development`, `Apple Distribution`) | Local keychain, CI keychain |
| Provisioning profile | Binds certificate, bundle ID, capabilities and devices | Local `~/Library/MobileDevice/Provisioning Profiles`, Xcode-managed |
| Entitlements | What the signed binary requests | `.entitlements` file in the project |
| Archive / IPA | The signed product that is uploaded | `build/*.xcarchive`, exported IPA |

All must agree. The most common failure is an entitlement in the binary that the profile does not authorize.

## Signing modes

- **Automatic** (`CODE_SIGN_STYLE = Automatic`): Xcode creates and updates profiles from the team and capabilities. Good for individuals and small teams.
- **Manual** (`CODE_SIGN_STYLE = Manual`): `PROVISIONING_PROFILE_SPECIFIER` and `CODE_SIGN_IDENTITY` are set explicitly. Common in CI, enterprises and multiple teams.

Pick one per target and be consistent. Mixed modes across extensions cause confusing failures.

## Diagnostics

```bash
xcodebuild -showBuildSettings -scheme <scheme> -configuration Release |
  rg 'DEVELOPMENT_TEAM|CODE_SIGN_STYLE|PRODUCT_BUNDLE_IDENTIFIER|PROVISIONING_PROFILE|CODE_SIGN_IDENTITY|CODE_SIGN_ENTITLEMENTS|MARKETING_VERSION|CURRENT_PROJECT_VERSION'

security find-identity -v -p codesigning
ls ~/Library/MobileDevice/Provisioning\ Profiles/

# Inspect a built product
codesign -dvvv <path-to-app>
codesign -d --entitlements :- <path-to-app>
plutil -p <path-to-app>/Info.plist | rg 'CFBundleIdentifier|CFBundleShortVersionString|CFBundleVersion'
```

Compare the app's entitlements with those in the profile (decode the `.mobileprovision` with `security cms -D -i <profile>` and inspect the Entitlements dictionary).

## Archive and export

```bash
xcodebuild archive \
  -scheme <scheme> \
  -configuration Release \
  -destination 'generic/platform=iOS' \
  -archivePath build/App.xcarchive

xcodebuild -exportArchive \
  -archivePath build/App.xcarchive \
  -exportPath build/export \
  -exportOptionsPlist ExportOptions.plist
```

`ExportOptions.plist` must name a real `method` (for example `app-store-connect`, `release-testing`, `debugging`, `enterprise`; the exact values change between Xcode versions) matching the certificate and profile. Read the current `xcodebuild -help` for the installed Xcode rather than copying an old plist. Common keys: `teamID`, `signingStyle`, `signingCertificate`, `provisioningProfiles`, `uploadSymbols`, `manageAppVersionAndBuildNumber`.

## Version and build numbers

- `CFBundleShortVersionString` (`MARKETING_VERSION`): user-facing, for example `3.4.0`.
- `CFBundleVersion` (`CURRENT_PROJECT_VERSION`): monotonically increasing integer or dotted string; must be unique per upload for a given app.
- App Store Connect compares build numbers within a version train. Reusing one is rejected.
- Extensions must be versioned consistently with the containing app.
- Set values per target; do not leave a hard-coded number in one extension.
- In CI, derive from git metadata or an incrementing counter, and never let two jobs produce the same number.

## Upload paths

- Xcode Organizer ("Distribute App").
- Transporter app.
- `xcodebuild -exportArchive` with upload options, or App Store Connect API-key based automation.
- `xcrun altool` is legacy and may be removed; check the installed Xcode before relying on it.

Always record which path produced the build and where the IPA/log is stored.

## Reproducibility checklist

- [ ] Commit SHA recorded.
- [ ] Xcode version recorded.
- [ ] Scheme and configuration recorded.
- [ ] Team, bundle IDs and capabilities match the app record.
- [ ] Version/build pair recorded and unique.
- [ ] Dependencies resolved from committed lockfiles.
- [ ] Archive and IPA stored (or regenerable).
- [ ] Signing assets are in a secret manager, not the repo.
