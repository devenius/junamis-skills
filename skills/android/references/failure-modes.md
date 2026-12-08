# Android failure modes

Failures below are grouped by cause, with the evidence that distinguishes them
and the safe recovery. None of these replaces reading the actual error.

## Version skew

**Symptom:** a library API is unresolved, or a Gradle task fails after adding a
dependency.

**Distinguish:** read the version catalog and the full Gradle error. Common
mismatches:

- Compose BOM newer than the Kotlin/`compileSdk` it requires. The November 2026
  BOM requires Kotlin 2.2+ and `compileSdk 37.1`.
- AGP older than the Gradle version it needs, or Gradle older than AGP. AGP 9.5
  requires Gradle 9.6.0, JDK 17 and Build Tools 36.0.0.
- AndroidX library built against a higher `compileSdk` than the app.
- Hilt/KSP/Kotlin plugin versions that do not match the Kotlin compiler.
- A Kotlin 2.x Compose compiler plugin left over from the old
  `composeOptions.kotlinCompilerExtensionVersion` approach.

**Recover:** align the whole set, not one artifact. Change the catalog, run the
narrowest failing task, and read the compatibility table for the exact versions.
Do not downgrade an unrelated library to silence a mismatch.

## SDK-level migration

**Symptom:** `targetSdk` raised and behavior changed at runtime: background
restrictions, notification permission, foreground-service types, storage access,
exported receivers, edge-to-edge enforcement.

**Distinguish:** the behavior change applies at the `targetSdk` level, not at the
device level. Test on a device running the new API level with the new
`targetSdk`.

**Recover:** treat the bump as a migration. Enumerate behavior changes for each
API level crossed, fix each, add a test, and keep a rollback. Never set
`targetSdk` above `compileSdk`.

## Mixed UI toolkits

**Symptom:** duplicate state, stale UI, two navigation systems, or a crash in
`AndroidView`/`ComposeView`.

**Distinguish:** which toolkit owns the screen, the state and the back stack.
Interop is one-directional per boundary; a View inside Compose should not also
own the source of truth.

**Recover:** choose an owner per screen, hoist state to one holder, and migrate
one screen at a time. Keep Fragment navigation while converting screens to
Compose, then migrate navigation last.

## Release-only failures

**Symptom:** debug works, release crashes. Missing classes, stripped
serialization, wrong API host, signature mismatch.

**Distinguish:** build the release variant locally, read the R8 mapping and the
stack trace, and compare BuildConfig/resources across variants.

**Recover:** add the narrowest keep rule, move the affected code, or fix the
variant config. Test the release build, not only debug.

## Secret and data handling

**Symptom:** an API key in `BuildConfig`, a token in logs, exported components
that leak data, or world-readable files.

**Recover:** stop. Remove the value, rotate it, and move the privileged call to a
server you control. Use the Android Keystore for local key material and scoped
storage for files. Enable backup rules only for data that is safe to back up.

## Unverified claims

**Symptom:** "it works" without a build, test or device run.

**Recover:** report exactly what ran, on which variant and API level, and what
did not. A compile is not a behavior check. Absence of a device is a stated
limitation, not a reason to claim success.

## Blocked work

Stop and report when: the SDK/Gradle files are unavailable, the required
dependency cannot be resolved, no device or emulator exists for a behavior that
needs one, or a change would touch production signing or a live rollout. State
the missing input and the safest next step.
