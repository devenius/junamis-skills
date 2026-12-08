# Signing and artifacts

## Two keys, two jobs

| Key | Held by | Signs | Purpose |
|---|---|---|---|
| Upload key | You / CI | The AAB you send to Play | Authenticates the upload |
| App signing key | Google (Play App Signing) | APKs delivered to devices | Continuity of the installed app |

New apps using AAB must enroll in Play App Signing. The upload key can be reset
if lost; the app signing key is protected by Google and can only be upgraded
through a documented process.

## Local/CI signing config

```kotlin
android {
    signingConfigs {
        create("release") {
            storeFile = file(System.getenv("KEYSTORE_PATH") ?: "missing.jks")
            storePassword = System.getenv("KEYSTORE_PASSWORD")
            keyAlias = System.getenv("KEY_ALIAS")
            keyPassword = System.getenv("KEY_PASSWORD")
        }
    }
    buildTypes {
        getByName("release") { signingConfig = signingConfigs.getByName("release") }
    }
}
```

Rules:

- Never commit a keystore or plaintext password. Use CI secrets or a secret manager.
- Fail the build loudly when signing inputs are missing, rather than shipping an unsigned or debug-signed artifact.
- Restrict who can read the secrets; log no values.
- Keep a recovery copy of the upload key in an access-controlled vault.
- Verify the certificate fingerprint after configuring.

## Building the AAB

```bash
./gradlew :app:bundleProdRelease
ls app/build/outputs/bundle/prodRelease/
```

The output is `app-prod-release.aab`. Record its SHA-256.

## Inspecting the artifact

```bash
# universal APK set for local testing
bundletool build-apks \
  --bundle=app-prod-release.aab \
  --output=app.apks \
  --mode=universal

bundletool dump manifest --bundle=app-prod-release.aab
bundletool dump resources --bundle=app-prod-release.aab | head
bundletool get-size total --bundle=app-prod-release.aab

jarsigner -verify -strict app-prod-release.aab   # AAB is JAR-signed; apksigner is APK-only
```

Check inside the bundle, not only in Gradle:

- package name and `versionCode`/`versionName`;
- `minSdk`/`targetSdk`;
- permissions (the merged set);
- native ABIs included;
- size by module and by device config.

Install the universal APK on a device to test a release-like build:

```bash
adb install -r app.apks   # if bundletool produced an apks, use its extract-apks flow
```

Use `bundletool install-apks --apks=app.apks` for the correct device split.

## Artifact hygiene

- Keep the mapping file (`app/build/outputs/mapping/.../mapping.txt`) and native symbols with the release record.
- Archive the AAB and its hash per version.
- Do not re-sign or modify an artifact after testing; rebuild if anything changes.
- Confirm the artifact is the intended variant (debug suffix absent, prod base URL present).

## Common signing failures

| Error | Cause | Fix |
|---|---|---|
| "App Bundle was signed with the wrong key" | Upload key does not match the registered one | Use the correct upload key or request a reset |
| "Version code already used" | Reused `versionCode` | Increment |
| "APK signature is invalid" | Tampered or re-signed artifact | Rebuild from source |
| Install fails over the old app | Different signing certificate | Match the previous key (Play App Signing continuity) |
| Release crashes but debug works | R8 removed needed classes | Keep rules, mapping file, retest release |

## Verification checklist

- [ ] Keystore not in the repo or logs.
- [ ] Certificate fingerprint recorded.
- [ ] AAB built from the named production variant.
- [ ] Manifest and version inspected inside the bundle.
- [ ] Universal APK or internal track installed and tested with data from the previous version.
- [ ] Mapping file archived.
