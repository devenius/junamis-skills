---
name: react-native-native-modules
description: "Use when React Native must cross the JavaScript/native boundary: deciding whether native code is needed, writing TurboModules or Fabric components with Codegen, defining the JS/native contract, emitting events, implementing Kotlin/Java and Swift/Objective-C code, declaring and requesting permissions, wiring autolinking or config plugins, or diagnosing a null module, duplicate class or release-only crash after a React Native upgrade."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: react-native
  category: mobile-desktop
  kind: capability
---

# React Native native modules

## Purpose and activation

Own the integration layer between JavaScript and native platform code: the JS contract, the generated interface, the native implementation, the build system that compiles it, and the failure surface when any one changes. This is not a general iOS or Android SDK tutorial; deep platform API detail belongs to the `ios`/`android` skills.

The outcome is a narrow, typed native surface that works in a release build on a real device, degrades safely when a module, permission or piece of hardware is unavailable, and is documented for the next upgrade.

Activate for:

- a capability with no maintained JS library ("we need NFC reading");
- a third-party native SDK that builds on one platform only;
- a TurboModule that is undefined after a React Native upgrade;
- camera, sensor, Bluetooth, biometrics or filesystem work with a permission flow;
- "Expo Go says the module is unavailable" - a development build is required;
- autolinking, codegen, Gradle/CocoaPods resolution or config-plugin work for native code.

Do not activate for a pure style fix, a JS-only library, or production signing/submission.

## When not to use

- Styling, layout, gestures or accessibility only: `react-native-ui`.
- Navigation topology, deep links or back behavior: `react-native-navigation`.
- Startup or thread profiling without a native change: `react-native-performance`.
- Test strategy or device matrix only: `react-native-testing` with `testing`.
- Permission policy, privacy declarations or secure storage design beyond the integration: `mobile-security`.
- Signing, build profiles or store submission: `mobile-release` / `expo-deployment`; this skill stops at a local/internal build.
- Expo config-plugin authoring at the SDK level: `expo-native` / `expo-architecture`.
- Deep iOS/Android API questions (CoreBluetooth internals, Android foreground-service rules): the `ios`/`android` platform skills.

## Project discovery

Establish before writing code:

| Area | Evidence |
|---|---|
| React Native / React | Lockfile versions; architecture flags (`newArchEnabled`, `RCT_NEW_ARCH_ENABLED`); whether bridgeless is active |
| Build mode | Bare, Expo managed, Expo prebuild/CNG; is `ios/`/`android/` generated? Is `expo-dev-client` present? |
| Existing solutions | Maintained JS library, Expo module, third-party native library; record why each was rejected |
| JS contract | Existing spec or module API, TypeScript config, error conventions, event patterns |
| iOS | Xcode/Swift version, deployment target, `Podfile`, `Info.plist`, existing pods |
| Android | Kotlin/Java, Gradle/AGP, `compileSdk`/`targetSdk`/`minSdk`, NDK/ABI, `AndroidManifest.xml`, version catalog |
| Permissions | What is already declared, runtime request helper, rationale/denial handling |
| Build commands | Exact pod install, Gradle task, codegen task, run and test commands |
| Devices | Which simulator/emulator and physical devices are available for hardware paths |
| Acceptance | The behavior on each platform, including denial and unavailable-hardware paths |

If the architecture or build mode cannot be determined, stop and report it.

## Workflow

1. **Confirm necessity.** Search for a maintained JS/native library or Expo module first. Record why a local native module is required and get approval for the dependency/build change.
2. **Detect architecture and shape.** Legacy bridge, TurboModules/Fabric, bridgeless, Expo prebuild/CNG or bare. Read native project files and the React Native version.
3. **Define the JS contract first.** Types, promise versus callback, error codes, nullable results, events, cancellation and cleanup. Keep the surface narrow and idiomatic.
4. **Write a failing JS-side test or usage** against a mock, so the contract is fixed before native work.
5. **Implement one platform at a time.** Start with the clearest reproduction. Register the module, handle permissions, keep work off the main thread.
6. **Wire the build.** Autolink or register the package, reinstall pods/sync Gradle, run Codegen, and confirm generated files are not hand-edited. In Expo, use a config plugin and prebuild rather than patching generated folders.
7. **Test failure paths.** Permission denied and permanently denied, module unavailable, missing hardware, app backgrounded mid-operation, cancellation, and a release build with minification.
8. **Verify both platforms and a real device** for hardware, camera, biometrics, Bluetooth, NFC or sensors. Simulator success is insufficient.
9. **Report.** State the contract, architecture assumptions, permission declarations, tested devices/OS versions and compatibility constraints. Do not sign or submit a production build.

## Correctness, security and operations

**Architecture (version-dependent).** On the New Architecture, define a typed spec with a `Native` prefix, configure `codegenConfig` (`name`, `type`, `jsSrcsDir`, `android.javaPackageName`), and implement the generated interface. On Android, package registration goes through a `BaseReactPackage` with `getModule` and `getReactModuleInfoProvider`. On iOS, implement the generated spec protocol rather than the legacy `RCTBridgeModule` macros. For libraries that must support both generations, follow the official backwards-compatibility guidance instead of branching blindly.

**Threading.** Never block the UI thread with sensor, crypto, file or network work. Respect platform affinity: UIKit and Android views on the main thread; heavy work on a background queue/executor, with results marshalled back safely. Document which thread each method uses.

**Events.** Emit through the module's event emitter, keep payloads small and serializable, batch high-frequency data, and remove listeners on unmount and on reload. Test Fast Refresh and a full reload for listener leaks.

**Permissions.** Declare only what is used. iOS needs an accurate usage description in `Info.plist`; Android needs the manifest permission and a runtime request on modern API levels. Handle granted, denied, permanently denied (settings recovery), and hardware absent. Never treat denial as a generic error.

**Security.** Native code receives untrusted input: validate sizes, strings, file paths and URLs; sandbox file access; never log frames, tokens or personal data. Do not expose a privileged module to WebViews or untrusted content. Keys belong server-side or in platform secure storage, never the JS bundle.

**Build and compatibility.** Pin and document React Native, OS, Xcode, Kotlin, Gradle, SDK and ABI compatibility. Resolve duplicate native classes by version alignment or exclusion of the duplicate artifact, not by masking the symptom. Test a release build with R8/ProGuard.

**Operations.** Record exact commands, device models, OS versions and build variants. A working debug build is not evidence for release. Production signing and store submission remain owner actions.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Native module is null | Check registration/autolinking, Expo Go versus development build, and whether Codegen ran. Fix the cause before touching app code. |
| Missing usage description | iOS crashes or is rejected on the permission request. Add an accurate string and test the prompt. |
| Permission dead end | Provide rationale, degraded behavior and a settings path; do not loop the request. |
| Main-thread work | Move to a background queue/executor and marshal results correctly. |
| Thread-affinity violation | Touch views only on the main thread; document each API's thread. |
| Event leak | Remove subscriptions on unmount/reload and verify with a reload test. |
| Generated-file edits | Move the change into a config plugin or an owned native project; regenerate and diff. |
| Version/ABI mismatch | Build fails or crashes at runtime. Pin versions, check ABI filters, and record the matrix. |
| Duplicate classes | Find the source with the dependency tree, align versions or exclude the duplicate. |
| Release-only failure | Reproduce with a release variant; inspect R8 keep rules and signing/config differences. |
| Secret in JS | Remove, rotate, move server-side or to secure storage, and explain the bundle is public. |
| WebView bridge exposure | Restrict the bridge, validate messages, and expose the minimum surface. |

Report blocked work with the exact error, build mode, architecture, device and what was not verified.

## Verification and completion criteria

Typical evidence, adjusted to the project:

```bash
npx tsc --noEmit
npx jest
cd android && ./gradlew generateCodegenArtifactsFromSchema :app:assembleRelease
cd ios && bundle exec pod install && xcodebuild -workspace YourApp.xcworkspace -scheme YourApp -configuration Release -sdk iphoneos build
```

Then on a physical device: the happy path, permission granted, denied, permanently denied, hardware unavailable, background/foreground, cancellation, and a reload for listener leaks.

Complete when:

- the need for native code and the rejected alternatives are recorded;
- the architecture and build mode are identified;
- the JS/native contract and permission model are documented;
- both platforms and their build systems are addressed;
- denial, unavailable and release-build paths recover;
- device and OS evidence is stated, and unverified paths are listed;
- the dependency/build change was approved and production signing remains an owner action.

## Related first-party skills

- `react-native` - parent framework, architecture and upgrade context.
- `mobile-security` - permission policy, secure storage, untrusted input and privacy.
- `mobile-release` - signing, build profiles and submission boundaries.
- `expo-native`, `expo-architecture` - development builds, config plugins, Expo module APIs and prebuild/CNG when Expo is detected.
- `react-native-performance` - when native work affects threads, startup or memory.
- `react-native-testing` - contract mocks and device/build tests.
- `ios`, `android` - deep platform API detail for the specific SDK, not the RN bridge.
- `typescript` - the spec and JS contract types.

## External recommendations

None. No verified external recommendation applies to this skill's own entry in `catalog/external-skills.yaml`. The parent family lists optional `vercel-native` and `expo-official` recommendations, but neither is a native-module authority; official React Native and platform documentation is the first-party fallback.

## Sources

- React Native, *Native Modules* (Turbo Native Modules, 0.88 docs, last updated 2026-10-27): typed spec, `codegenConfig`, `TurboModuleRegistry.get/getEnforcing`, generated native interfaces. Accessed 2026-12-08.
- React Native, *Legacy Architecture: Native Modules* (0.88 docs): `RCTBridgeModule` and legacy registration for comparison. Accessed 2026-12-08.
- React Native, *About the New Architecture* (last updated 2026-11-25): Fabric, TurboModules, JSI and bridgeless mode. Accessed 2026-12-08.
- React Native releases: 0.88 line current; 0.88.1 released 2026-10-27. Accessed 2026-12-08.
- Expo, *Expo SDK reference* (v58.0.0): SDK 58 pairs React Native 0.88; development builds are required for custom native code. Accessed 2026-12-08.
- The project's `package.json`, lockfile, `Podfile`, Gradle files and manifest are authoritative.

## Reference map

| File | Load when |
|---|---|
| [Native contract](references/native-contract.md) | Designing the spec, promise/error semantics, events, cancellation and cleanup |
| [Platform setup](references/platform-setup.md) | Wiring iOS pods/`Info.plist` and Android Gradle/manifest/package registration |
| [Compatibility](references/compatibility.md) | Building the RN/OS/toolchain/library/ABI compatibility matrix and planning upgrades |
| [Failure modes](references/failure-modes.md) | Diagnosing null modules, duplicate classes, permission dead ends and release-only crashes |
| [Sources](references/sources.md) | Checking the exact source, version and retrieval date behind a claim |
