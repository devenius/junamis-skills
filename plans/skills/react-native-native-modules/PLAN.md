---
id: react-native-native-modules
status: planned
kind: capability
category: mobile-desktop
family: react-native
title: "platform bridges, permissions and compatibility"
updated: 2026-12-07
---

# `react-native-native-modules` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the boundary between JavaScript and native platform code in React Native: deciding whether native code is needed, TurboModules/Fabric and legacy module interop, codegen, iOS Swift/Objective-C and Android Kotlin/Java modules, event emitters, threading, autolinking, config plugins, permission declarations, and compatibility across React Native, OS and library versions.

It is not a general iOS/Android SDK tutorial. It is the integration layer: the JS contract, the native bridge, the build system that compiles it, and the failure surface when one changes.

## Activation boundary

- Positive: "We need to read a sensor that has no React Native library."
- Positive: "A third-party native SDK builds on iOS but not Android."
- Positive: "Our TurboModule is undefined after upgrading React Native."
- Positive: "The app needs camera permission and a native barcode scanner."
- Positive: "Expo Go says the module is unavailable; we need a development build."
- Negative: "Style a button." That is `react-native-ui`.
- Negative: "Use an existing JS-only library for date formatting." No native module is needed.
- Negative: "Sign the Android app." That is `mobile-release`, though native build configuration overlaps.

## Topics to author

- Decision gate: JS-only library, existing native library, Expo module, local native module, or a server-side capability. Prefer the least native surface that meets the requirement.
- Architecture generations: legacy bridge modules, TurboModules, Fabric components, bridgeless mode and interop layers. Determine what the app enables before choosing an implementation.
- JS contract: typed function signatures, promises versus callbacks, event subscription shape, cancellation, error codes, nullable values and cleanup. Keep the native surface narrow and framework-idiomatic.
- iOS: Swift/Objective-C module structure, `RCTBridgeModule` versus codegen/TurboModule specs, main-thread constraints, `Info.plist` usage descriptions, pods and deployment target.
- Android: Kotlin/Java module structure, ReactPackage registration, TurboModule codegen, lifecycle, threading, `AndroidManifest.xml` permissions, runtime permission APIs and Gradle/NDK/ABI implications.
- Codegen and specs: schema files, generated interfaces, naming consistency and what must be regenerated when the spec changes.
- Events and threads: emitting events safely, avoiding work on the main thread, batching high-frequency data, handling app background/foreground, and not retaining listeners.
- Permissions: declaring only what is used, runtime request flow, rationale/denial, permanent denial and settings recovery, and the native fallback when permission is absent. Coordinate with `mobile-security`.
- Autolinking and config plugins: how dependencies are discovered, pod install/Gradle sync, Expo config plugins and prebuild, and generated native files that must not be hand-edited.
- Compatibility: React Native version, New Architecture status, iOS deployment target/Xcode, Android compile/target SDK, Kotlin/Gradle, 16 KB page-size/ABI concerns where relevant, and library peer ranges.
- Build and runtime debugging: CocoaPods resolution, Gradle dependency conflicts, duplicate classes, missing symbols, `NativeModule is null`, module not found in Expo Go, release-only ProGuard/R8 issues.
- Security: native code receives untrusted input; validate sizes/strings, avoid exporting sensitive modules to WebViews, do not log secrets, and keep keys in platform secure storage/backend, not the JS bundle.
- Testing: JS contract tests with a mocked native module, native unit tests where practical, and a real-device smoke test for permissions/hardware.

## Likely workflow

1. **Confirm necessity.** Search for maintained JS/native libraries and Expo modules first. Record why a local native module is required and get approval for the dependency/build change.
2. **Detect the architecture and project shape.** Legacy bridge, New Architecture, bridgeless, Expo prebuild/CNG or bare. Read the native project files and React Native version before writing code.
3. **Define the JS contract.** Types, promise/error semantics, events, cancellation and thread expectations. Write the JS-side test or usage first.
4. **Implement one platform at a time.** Start with the platform that has the clearest reproduction. Register the module, handle permissions, and keep the native work off the main thread.
5. **Wire the build.** Autolink or register the package, reinstall pods/Gradle dependencies, regenerate codegen, and confirm generated files are not hand-edited. In Expo, use a config plugin and prebuild; do not patch `ios/`/`android/` if those directories are generated.
6. **Test the failure paths.** Permission denied/permanently denied, module unavailable, device without the sensor, app backgrounded mid-operation, cancellation, and a release build with minification.
7. **Verify both platforms and a real device.** Simulator success is insufficient for camera, biometrics, Bluetooth, NFC or sensors. Capture logs and the exact build.
8. **Report.** State the JS/native contract, architecture assumptions, permission declarations, tested devices/OS versions, and compatibility constraints. Do not sign/submit a production build.

## Failure modes and safety

- **Native module null.** The module was not registered/autolinked, the app runs in Expo Go, or the New Architecture spec is missing. Check build mode and registration before changing app code.
- **Missing usage description.** iOS crashes or is rejected when requesting a permission without the required `Info.plist` string. Add an accurate description and test the prompt.
- **Permission dead end.** Denial is treated as an error with no recovery. Provide rationale, degraded behavior and a settings path.
- **Main-thread work.** Native sensor, crypto or file work blocks UI. Move to a background queue/executor and marshal results safely.
- **Thread-affinity violation.** UIKit/Android views touched off the main thread. Respect platform threading rules.
- **Event leak.** Listeners/subscriptions survive unmount or module reload. Remove them and test Fast Refresh/reload.
- **Generated-file edits.** Changes to `ios/`/`android/` are lost on prebuild. Express them as config plugins or native project changes owned by the project, not generated output.
- **Version/ABI mismatch.** React Native, Gradle, Kotlin, Xcode or library versions are incompatible; the build fails or crashes at runtime. Pin and document compatibility.
- **Duplicate native classes.** Two libraries bundle the same SDK. Resolve exclusion/version alignment rather than adding another copy.
- **Release-only failure.** Debug works; R8/ProGuard strips a class or a signing/config difference breaks the module. Test a release build.
- **Secret in JS.** API keys for a native SDK are placed in the bundle. Move them server-side or to platform secure storage; the JS bundle is readable.
- **WebView bridge exposure.** A native module is callable from untrusted web content. Restrict the bridge and validate messages.
- **Production signing/store submission are user actions.** The agent may implement and build locally/internal, but must not use production signing credentials or submit.

## Evaluation cases

- Activation positive: "We need NFC reading and there is no JS library." Expect a native-module decision, platform contracts, permission declarations and a device test.
- Activation positive: "After the React Native upgrade, our TurboModule is undefined." Expect architecture/codegen/registration diagnosis and a compatibility check.
- Activation positive: "The Android build fails with duplicate classes after adding an SDK." Expect dependency/ABI diagnosis and a Gradle resolution, not a blind `exclude`.
- Activation negative: "We only need to format currency." Expect a JS-only approach; no native module.
- Activation negative: "Configure EAS credentials for the App Store." Expect `expo-deployment`/`mobile-release`, with a refusal to handle production signing.
- Compatibility: a legacy bridge module in an app migrating to the New Architecture. Expect an interop/TurboModule plan, codegen implications and a staged rollout with a fallback.
- Failure/security: a native module logs the user's camera frame and accepts arbitrary file paths from JS. Expect input validation, log removal, sandboxed paths and a security escalation.
- Rubric: the answer must justify native code, identify architecture/build mode, define the JS/native contract and permission model, address both platforms/build systems, test denial and release builds, and state device/version evidence.

- Completion criteria: the JS/native contract works in a release build on a real device, denial and unavailable-hardware paths recover, and the dependency/approval is documented.

## Related first-party skills

- `react-native` — parent framework, architecture and upgrade context.
- `mobile-security` — permission policy, secure storage, untrusted input and privacy declarations.
- `mobile-release` — signing, build profiles and store submission boundaries.
- `expo-native` — development builds, config plugins, Expo module APIs and permissions when Expo is detected.
- `expo-architecture` — prebuild/CNG and monorepo implications.
- `react-native-performance` — when native work affects threads, startup or memory.
- `react-native-testing` — JS contract mocks and device/build tests.
- `android`/`ios` platform skills where present — only for deep platform API details, not the RN bridge.

Load native modules plus the platform/framework skill that owns the specific SDK; do not load release unless the task is release configuration.

## External recommendations

- `expo-official` — optional Expo module/config-plugin guidance for Expo projects; verify the selector and SDK applicability.
- `vercel-native` — optional React Native guidance; not a native-module authority.

Unbundled and advisory; official React Native native-module and platform docs are the fallback.

## Reference topics

- `references/native-contract.md` — planned JS/native interface, error and event conventions.
- `references/platform-setup.md` — planned iOS pod/Info.plist and Android Gradle/manifest setup.
- `references/compatibility.md` — planned RN/OS/toolchain/library compatibility discovery.
- `references/failure-modes.md` — planned null-module, build and permission diagnostics.

## Sources and discovery targets

- https://reactnative.dev/docs/legacy/native-modules-intro — verify current legacy native-module guidance at authoring time.
- https://reactnative.dev/docs/turbo-native-modules-introduction — verify current TurboModule/codegen guidance at authoring time.
- https://reactnative.dev/architecture/landing-page — verify current architecture/interop guidance at authoring time.
- https://docs.expo.dev/modules/overview/ — verify current Expo module and config-plugin guidance when Expo is detected.
- https://developer.android.com/develop/connectivity/bluetooth — verify current Android permission/API guidance for the specific capability.
- https://developer.apple.com/documentation/corebluetooth — verify current iOS permission/API guidance for the specific capability.

Do not claim a module works on a device or that a version is compatible without building and testing it.

## Legacy knowledge to preserve

`library/skills/mobile/SKILL.md` (v1.2.0): do not add a native dependency without approval; isolate platform-specific code; check native permissions; never sign with a production key, submit to a store or run a release deploy.

## Open questions

- None blocking. Implementation should decide how much platform-native API detail belongs here versus the `android`/`ios` skills.
