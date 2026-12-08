# Native module failure modes

## When to load this reference

Load when a native module is missing, a build fails, a permission flow dead-ends, or debug works while release crashes.

## Null or missing module

| Check | Fix |
|---|---|
| Running in Expo Go | Install `expo-dev-client`, create a development build |
| Package not autolinked/registered | Register in `MainApplication` / iOS module list, reinstall pods |
| Codegen not run | Run the Gradle/Xcode codegen task; confirm generated files exist |
| Spec name mismatch | Runtime name must match the spec's registered name |
| Wrong architecture branch | Confirm TurboModule vs legacy registration |

## Build failures

- **Duplicate classes**: `./gradlew :app:dependencies` to find both sources; align versions or exclude the duplicate artifact.
- **Missing symbol / undefined reference**: pod or Gradle dependency not linked; clean and reinstall.
- **Kotlin metadata mismatch**: align Kotlin versions across the app and libraries.
- **Java heap / OOM**: increase Gradle memory only after checking for a dependency cycle.
- **iOS linker error**: missing pod subspec, wrong deployment target, or stale derived data.

## Permission failures

| Case | Correct behavior |
|---|---|
| Not yet asked | Show rationale, request |
| Denied once | Explain, allow retry |
| Permanently denied | Offer a settings link, degrade gracefully |
| Hardware absent | Disable the feature, explain |
| Denied during background operation | Stop cleanly, notify the user |

Never loop the request or treat denial as a crash.

## Runtime crashes

- **Main-thread violation**: touching views or UI APIs off the main thread.
- **Use after teardown**: callback fires after the React context is destroyed; guard it.
- **Listener leak**: remove subscriptions on unmount/reload.
- **Unvalidated input**: oversized buffers, arbitrary paths, malformed events.
- **Thread race**: shared native state without synchronization.

## Release-only failures

Reproduce with a release variant. Check R8/ProGuard keep rules, signing/config differences, Hermes bytecode, and ABI splits. Debug success is not release evidence.

## Security failures

- Logging frames, tokens or personal data: remove and rotate if leaked.
- Arbitrary file path from JS: canonicalize and sandbox.
- Privileged module exposed to a WebView: restrict and validate.
- Secret in the JS bundle: remove, rotate, move server-side.

## Reporting

Include the exact command, build variant, architecture, React Native version, device/OS, the full error, and what was not tested. Do not claim a device result that was not observed.
