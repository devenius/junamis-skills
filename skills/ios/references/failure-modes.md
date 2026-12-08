# Failure modes

Load when a build, test, device run or version decision is going wrong and you need a diagnostic path rather than a guess.

## Toolchain and project

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| `xcodebuild: error: SDK "iphonesimulator" cannot be located` | Active developer directory is Command Line Tools, or a broken Xcode install | `xcode-select -p`, `xcodebuild -showsdks` | Select the Xcode app (`sudo xcode-select -s /Applications/Xcode.app`), then retry. |
| Build succeeds in Xcode but not in CI | Different Xcode, scheme, configuration or destination | Print `xcodebuild -version` and the exact command in CI logs | Pin the toolchain and destination; use a shared scheme and test plan. |
| Cannot find a symbol that exists in the docs | Deployment target below the API's availability, or SDK older than the docs | `IPHONEOS_DEPLOYMENT_TARGET`, `#available` guards, `xcodebuild -showsdks` | Add availability handling; raise the target only with explicit product approval. |
| Project edits vanish after generation | XcodeGen/Tuist/Bazel regenerate the project | Look for `project.yml`, `Project.swift`, Bazel files | Move the change into the generator spec and regenerate. |
| Duplicate symbols after adding a package | Same code via pod and package, or two versions resolved | Inspect `Package.resolved`, `Podfile.lock`, linked libraries | Remove one source deliberately; clean derived data; rebuild. |
| `Package.resolved` conflict | Two tools or team members resolved different versions | `git diff Package.resolved` | Regenerate once, review the diff, commit it. |

## Swift and concurrency

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| "Sending value of non-Sendable type" | Value crosses an isolation boundary | Read the full diagnostic: type, isolation domains, line | Make the type `Sendable` honestly, keep the value on one actor, or redesign the boundary. |
| "Main actor-isolated property cannot be referenced from a nonisolated context" | UI state touched from a background task | Trace where the value is read | Move the read to `@MainActor` code or return a value across the boundary. |
| Data race warnings only in Swift 6 mode | Language mode differs between targets | `SWIFT_VERSION`, `SWIFT_STRICT_CONCURRENCY` per target | Migrate target-by-target; record which targets remain in Swift 5 mode. |
| `@unchecked Sendable` "fixed" the error | The check was silenced, not satisfied | Search for `@unchecked Sendable` in the diff | Replace with a real isolation design or document the invariant and add a test. |
| Deadlock with `DispatchQueue.main.sync` | Blocking the main queue from the main queue | Stack trace | Remove the sync hop; use async or `MainActor.run` without blocking. |
| `Task` outlives the view | Unstructured task not tied to lifecycle | Search for bare `Task { }` in views | Use `.task`, store and cancel tasks, or tie work to an actor/model lifetime. |

## UI and runtime

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| View does not update | Model is not observable, or state is copied | Check `@Observable`/`ObservableObject`, `@State`, identity | Fix ownership; avoid recreating the model on every render. |
| List jumps or loses state | Unstable `ForEach` IDs | Inspect `id:` values | Use stable, unique identifiers. |
| Navigation resets | Path state recreated, or `NavigationStack` nested incorrectly | Inspect path bindings and view identity | Hoist path state; one stack per flow. |
| Layout breaks at large text sizes | Fixed frames, non-scaling fonts | Dynamic Type environment, `@ScaledMetric` | Remove fixed heights, allow wrapping, test the largest accessibility sizes. |
| Crash only on device | Simulator lacks hardware capability, entitlement or architecture | Device console, crash log symbolication | Reproduce with a signed device build; check entitlements and availability. |

## Signing and capabilities

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| "No profiles for … were found" | Missing profile, wrong team/bundle ID, capability not enabled | `xcodebuild -showBuildSettings`, developer portal state | Fix bundle ID/team and capability; regenerate profiles. |
| Entitlement mismatch on upload | Entitlements in the binary differ from the profile or App Store Connect capabilities | `codesign -d --entitlements :- <app>` | Enable the capability in the identifier, regenerate the profile, re-sign. |
| Keychain item missing in an extension | Different access group or no app group | Entitlements, `kSecAttrAccessGroup` | Share the access group deliberately; do not fall back to UserDefaults for secrets. |
| Push works in development only | Different APNs environment or entitlement | Entitlement `aps-environment`, device token environment | Configure both environments; test a TestFlight build. |

## Privacy and App Store

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| Rejection for missing purpose string | `Info.plist` usage description absent when the API is called | Search for the framework call and the key | Add a specific description; do not use generic boilerplate. |
| Rejection for required-reason API | `PrivacyInfo.xcprivacy` missing an accessed-API reason | `NSPrivacyAccessedAPITypes` in the manifest | Add the correct reason code and category; verify third-party SDK manifests. |
| Tracking mismatch | ATT prompt, privacy answers and SDK behavior disagree | `NSPrivacyTracking`, App Store Connect answers, SDK docs | Make declarations match reality; remove tracking or obtain consent. |
| Account deletion rejected | App creates accounts but cannot delete them in-app | Review flow | Implement in-app deletion per guideline 5.1.1. |
| Guideline 4.2 "minimum functionality" | App is a thin wrapper or website clone | Reviewer notes | Add native value or argue the case; do not game review. |

## Reporting blocked or unverified work

Use this shape:

```
Status: blocked | partial | complete
Verified: <exact commands and outputs>
Not verified: <device, OS, store, signing, performance>
Reason: <missing toolchain, credentials, device, dependency>
Next action: <what the owner must provide or run>
```

Never claim a simulator run proves device behavior, and never claim an evaluation, TestFlight upload or App Store submission happened when it did not.
