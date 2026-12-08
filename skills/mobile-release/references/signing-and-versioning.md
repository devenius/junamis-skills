# Signing and versioning

## When to load this reference

Load for app identity, build/version numbers, signing models, key custody, expiry or rotation.

## 1. Identity

| Item | iOS | Android |
|---|---|---|
| Primary ID | Bundle identifier | Application ID |
| Display name | Info.plist / store listing | Manifest / store listing |
| Deep links | Associated domains, URL schemes | App links (intent filters), schemes |
| Extra identity | App groups, team ID | Signing certificate, Play app ID |

Changing the primary ID publishes a different app: no upgrade path, no shared data, a new install base. Treat it as a product decision, not a build setting.

## 2. Versioning

Two numbers, different purposes:

- **Marketing version** (iOS `CFBundleShortVersionString`, Android `versionName`): what users see, e.g. `4.2.0`.
- **Build/version code** (iOS `CFBundleVersion`, Android `versionCode`): must strictly increase for every upload. Android `versionCode` is an integer and cannot be lowered; iOS build numbers are compared per marketing version.

Rules:

- Never reuse or lower a build number. A rejected upload still consumes it on Android.
- Increment in one place. In CI, prefer the tool's documented auto-increment; in Expo, `eas.json` `autoIncrement` and `cli.appVersionSource` control it.
- Tag the commit that produced the binary. Store the mapping binary-to-commit in the release record.
- iOS and Android numbers can differ; track them separately.

## 3. iOS signing

- A distribution certificate and a provisioning profile, or Xcode-managed automatic signing with an Apple Developer team.
- The profile encodes the bundle ID, the certificate, entitlements and devices (for ad-hoc/development).
- Expiry matters: an expired certificate or profile blocks uploads and can break installed testing builds.
- Store the `.p12`/key and profile in a controlled secret store, not in the repository.

## 4. Android signing

- **Upload key**: signs the AAB you upload. Held by you/your CI.
- **App-signing key**: Play App Signing re-signs the app for distribution; Google holds it when enrolled.
- **Keystore**: a file plus alias and passwords. Losing the upload key can block updates unless you can request a reset through Play (eligibility depends on enrollment). Losing the app-signing key outside Play App Signing is catastrophic for updates.
- Play may offer upload-key rotation. Confirm current eligibility in the Play Console rather than assuming.

## 5. Custody and rotation

- Named owner, backup location, access list, and documented recovery.
- Rotation plan: how a new key is generated, uploaded and verified, and how old binaries remain updateable.
- Never paste a keystore/password/profile into chat, a ticket, a log or the repository. If exposed, rotate and treat the old one as compromised.

## 6. Verification

- Inspect the built artifact's signing identity (iOS: `codesign`/profile; Android: `apksigner verify --print-certs` on the APK/AAB if available).
- Confirm the version numbers in the artifact, not just in source.
- Confirm the artifact's bundle/application ID.
- Record checksums and the signing identity fingerprint (public), never the secret.

Do not claim signing succeeded; report the artifact's verified identity.
