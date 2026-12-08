# React Native failure modes

## When to load this reference

Load when a React Native build is red, the app crashes at runtime, behavior differs between debug and release, or one platform works while the other fails.

## Build and dependency failures

| Symptom | Likely cause | Recovery |
|---|---|---|
| Pod install fails or resolves conflicting versions | React Native/iOS deployment target mismatch, duplicate pods, stale lockfile | Read the full CocoaPods error, align deployment target, delete derived data only as a last step, re-run `bundle exec pod install` |
| Gradle fails with duplicate classes | Two libraries bundle the same SDK | `./gradlew :app:dependencies` to find the source; align versions or exclude the duplicate artifact, not the class |
| Gradle fails with a Java/Kotlin version error | JDK or Kotlin mismatch | Align JDK and Kotlin with the Gradle/AGP requirement |
| `UnsatisfiedLinkError` / missing `.so` | ABI mismatch or native artifact not packaged | Check `abiFilters`, the library's supported architectures and the packaged libs |
| Codegen task missing | Spec not declared in `codegenConfig` or package not wired | Add the config and run the generated Gradle/Xcode task |
| Metro cannot resolve a module | Stale cache, monorepo paths, missing alias | `--reset-cache`, inspect `metro.config.js` resolver, check hoisting |

## Runtime failures

| Symptom | Likely cause | Recovery |
|---|---|---|
| Native module is null | Not registered/autolinked, Expo Go, or spec missing | Check build mode and registration before changing app code |
| Red screen only in release | Minification, mismatched bundle, or native config difference | Build a release variant, read Logcat/Xcode console, check keep rules |
| Crash on one platform | Platform-specific API used unconditionally | Split `.ios`/`.android`, guard the call, test both |
| Fast Refresh leaves stale state | Module-level state or uncleaned effects | Fix cleanup, reload fully, verify |
| White screen / bundle load failure | Metro not reachable, bundle mismatch, Hermes bytecode issue | Check the dev server, rebuild, inspect native logs |

## Upgrade failures

- Peer dependency warnings are not cosmetic; they predict native build or runtime failures.
- A library may compile but crash under the New Architecture. Check support, not only compilation.
- A React version mismatch produces hook errors that look like application bugs.
- Reverting only `package.json` while leaving pods or Gradle artifacts can leave a half-upgraded tree; reinstall after reverting.

## Platform-specific leakage

- Unconditional `import { ... } from 'react-native'` of platform-only APIs.
- Missing `.ios.tsx` / `.android.tsx` variants.
- APIs that silently no-op on the other platform.
- Permissions declared on one platform only.

## Debugging order

1. Reproduce with the exact command and build mode.
2. Read the first error, not the last line of the stack.
3. Separate JavaScript (Metro/React) from native (Gradle/Xcode) from dependency resolution.
4. Confirm the architecture and versions.
5. Change one thing, rebuild, record the result.

## Reporting blocked work

State the command, the build mode, the architecture, the versions, the exact error, and what was not attempted or not verified. Never report a device or release result that was not observed.
