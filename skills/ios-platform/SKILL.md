---
name: ios-platform
description: "Use when an iOS app must integrate with Apple system capabilities: local and remote notifications, background tasks, Keychain and secure storage, files and app containers, deep links and universal links, permission prompts and privacy manifests, widgets and app extensions, or URLSession networking with ATS and retries. Covers SwiftUI and UIKit entry points; not screen design, app architecture in general, signing or App Store submission."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ios
  category: mobile-desktop
  kind: capability
---

# iOS platform integration

## Purpose and activation

Platform work is where an app meets the operating system: permissions, background execution, secure storage, shared containers, push, deep links and networking. These APIs are entitlement- and process-sensitive. Code that works in the simulator can fail on device because a capability is missing, a privacy string is absent, or an extension runs in a different process with a different container.

The outcome is a capability wired end to end: entitlement and `Info.plist` declarations, privacy manifest entries, permission request with a correct purpose string, a graceful denied state, and verification on a signed device build where the capability requires one.

Activate when:

- notifications, background refresh/processing, Keychain, file storage, deep links, universal links, widgets, extensions or URLSession are central;
- a capability works in the simulator but not on device, or only in one target;
- permissions, privacy manifests or App Store privacy answers must match new API usage;
- an app extension or widget needs shared data;
- networking behavior (ATS, caching, retries, background sessions) is being designed or debugged.

Deactivate when the task is only UI (`ios-ui`), only app structure (`ios-architecture`), or only signing/submission (`ios-release`).

## When not to use

- View layout, navigation or accessibility: use `ios-ui`.
- State ownership, concurrency isolation or module structure: use `ios-architecture`.
- Signing, provisioning, TestFlight or App Store review: use `ios-release`.
- Cross-platform offline/permission policy: use `mobile-data` or `mobile-security`.
- Server API design or authentication semantics: use `api-design` or `authentication`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Toolchain/target | Xcode version, iOS SDK, deployment target, Swift mode (`xcodebuild -version`, `xcodebuild -showBuildSettings`). |
| Capabilities | `.entitlements` files, `UIBackgroundModes`, `aps-environment`, associated domains, app groups, Keychain access groups. |
| Privacy | `Info.plist` usage strings present/absent, `PrivacyInfo.xcprivacy`, App Store Connect privacy answers, ATT usage. |
| Targets | App, notification service/content extension, widget extension, intents extension, watch app; which target owns which capability. |
| Containers | App group identifiers, Keychain access groups, shared file paths, database location. |
| Networking | Base URLs, ATS exceptions, `URLSession` configuration, certificate pinning, caching, auth interceptor, reachability usage. |
| Deep links | URL schemes, universal-link domains, `apple-app-site-association` ownership, routing table. |
| Tests | Unit tests with `URLProtocol`, Keychain tests, UI tests, device coverage. |
| Acceptance | The capability observed on a signed device, not only a simulator. |

If entitlements or privacy declarations cannot be inspected, say so; do not guess them.

## Workflow

1. **Name the capability and the observable behavior.** "A reminder notification fires at the chosen time", "the widget shows the saved streak".
2. **Establish the target and container.** Which target asks for permission, which writes the data, which reads it. Extensions are separate processes.
3. **Declare before coding.** Entitlement, capability in the developer account, `Info.plist` usage string, background mode, URL type, associated domain, privacy-manifest reason. Missing declarations produce silent failures.
4. **Design the permission flow.** Request in context, handle granted/denied/limited/provisional, and give a path to Settings. Never block the app on a permission.
5. **Design for denial and failure.** Cached state, retry, error surface, no data loss.
6. **Implement the smallest adapter.** Wrap system APIs behind a protocol so features stay testable.
7. **Handle concurrency and lifecycle.** Callbacks, delegate methods, async wrappers, `@MainActor` hops.
8. **Verify on device.** Push, Keychain sharing, background tasks, universal links and widgets require signed builds; record what was tested where.
9. **Reconcile privacy.** Usage strings, manifest, App Store answers and actual SDK behavior must agree.
10. **Report.** Declarations changed, device evidence, untested paths, residual risk.

### Capability map

| Capability | Core APIs | Declarations |
|---|---|---|
| Local notifications | `UserNotifications` | None beyond runtime authorization. |
| Remote push | APNs, `registerForRemoteNotifications` | Push capability, `aps-environment`, notification extension for rich content. |
| Background refresh | `BackgroundTasks` | `UIBackgroundModes` (`fetch`, `processing`), permitted task identifiers. |
| Keychain | `Security` (`SecItem*`) | Keychain sharing entitlement if shared. |
| Files | `FileManager`, `UIDocument` | None; set file protection. |
| Deep links | URL scheme | `CFBundleURLTypes`. |
| Universal links | Associated domains | `applinks:` entitlement plus server AASA file. |
| Widgets | WidgetKit, App Intents | Widget extension target, app group for shared data. |
| Networking | `URLSession` | ATS only if an exception is justified. |
| Camera/location/etc. | Framework | `Info.plist` purpose string, sometimes entitlement. |
| Tracking | AppTrackingTransparency | `NSUserTrackingUsageDescription`, privacy-manifest tracking entry. |

## Correctness, security and operations

**Entitlements are part of the build.** A capability enabled in code but not in the App ID, profile and entitlements fails at runtime or upload. Check `codesign -d --entitlements :- <app>` on the built product.

**Privacy is a contract.** Purpose strings must be specific and truthful. Required-reason APIs need entries in `PrivacyInfo.xcprivacy` with the correct reason codes. Third-party SDK manifests count too. Declarations that disagree with behavior are a rejection risk and a user-trust problem.

**Secrets.** Keychain with the narrowest accessibility that still works (for example `kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly` for background tokens, `WhenUnlockedThisDeviceOnly` for foreground secrets). Never `UserDefaults` or a plist for tokens. Clear on logout. Decide reinstall behavior explicitly.

**Background work is opportunistic.** The system decides when it runs; budgets are limited. Never assume it ran. Persist intent and reconcile on foreground.

**Networking.** Respect ATS; justify any exception. Use ephemeral configurations for sensitive requests, set timeouts, handle cancellation, retry with backoff only for idempotent or safe requests. Do not implement your own TLS. Certificate pinning has an operational rotation cost; decide deliberately.

**Extensions.** Different process, different memory limit, shared container only. Keep them small and never run a migration there.

Version-dependent advice: privacy manifests and required-reason APIs have been enforced since 2024; App Store uploads currently require iOS 13+ targets and the iOS 26 SDK+ (checked 2026-12-08). Verify the current requirements page.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Permission prompt never appears | Missing purpose string or capability; check `Info.plist` and entitlements, then reinstall (permission state persists per bundle). |
| Push works in dev, not TestFlight | `aps-environment` and APNs environment differ; configure both, use the right device token. |
| Background task never runs | Identifier not permitted, capability missing, or system budget; debug with the LLDB `_simulateLaunchForTaskWithIdentifier` trick on device, not by assuming. |
| Widget shows stale data | Widget and app use different containers or timelines are not reloaded; fix app group and call `WidgetCenter.reloadTimelines`. |
| Keychain item missing in extension | Access group mismatch; align entitlements and `kSecAttrAccessGroup`. |
| Universal link opens Safari | AASA not reachable/misconfigured, entitlement missing, or the association has not been fetched; test with the Apple CDN and reinstall. |
| ATS blocks a request | Plain HTTP or weak TLS; fix the server rather than broadening exceptions. |
| Privacy rejection | Reconcile usage strings, manifest, SDK manifests and App Store answers. |
| Duplicate notification permission logic | Centralize in one adapter; extensions do not all need the same prompt. |

## Verification and completion criteria

```bash
xcodebuild -showBuildSettings -scheme <scheme> | rg 'PRODUCT_BUNDLE_IDENTIFIER|CODE_SIGN_ENTITLEMENTS|IPHONEOS_DEPLOYMENT_TARGET'
codesign -d --entitlements :- <path-to-app>
plutil -p <path-to-app>/Info.plist | rg 'UsageDescription|UIBackgroundModes|CFBundleURLTypes'
xcodebuild test -scheme <scheme> -destination 'platform=iOS Simulator,name=<device>'
```

Device checks by capability: push to a TestFlight/development build, background task forced through the debugger, Keychain shared between app and extension, universal link from Messages/Notes, widget refresh.

Complete when:

- every required declaration is present and matches the code;
- permission granted/denied/limited states are handled;
- secrets are in the Keychain with a stated accessibility class;
- shared data uses an app group and a deliberate schema;
- networking has timeouts, cancellation and a stated retry policy;
- privacy declarations are reconciled;
- device verification is reported, including what could not be tested;
- signing and submission remain owner actions.

## Related first-party skills

- `ios` — family entry and toolchain discovery.
- `ios-ui` — the interface that presents permission and capability state.
- `ios-architecture` — adapters, isolation and persistence boundaries.
- `ios-release` — entitlements, signing, TestFlight and store declarations.
- `mobile-data`, `mobile-security` — cross-platform offline and permission policy.
- `authentication` / `authentication-sessions` / `authentication-credentials` — token and session semantics stored by this skill.
- `security-secrets` — secret custody and leakage response.
- `api-design` / `api-design-rest` — the server contract consumed by URLSession.
- `testing`, `testing-integration` — test strategy and real-adapter tests.

## External recommendations

None. `catalog/external-skills.yaml` lists no iOS- or Swift-specific external recommendation as of 2026-12-08. Do not install, copy or bundle external guidance; use Apple's documentation and the first-party skills above.

## Sources

- Apple, *User Notifications*: https://developer.apple.com/documentation/usernotifications. Accessed 2026-12-08.
- Apple, *Background Tasks*: https://developer.apple.com/documentation/backgroundtasks. Accessed 2026-12-08.
- Apple, *Keychain services*: https://developer.apple.com/documentation/security/keychain-services. Accessed 2026-12-08.
- Apple, *URLSession*: https://developer.apple.com/documentation/foundation/urlsession. Accessed 2026-12-08.
- Apple, *WidgetKit*: https://developer.apple.com/documentation/widgetkit. Accessed 2026-12-08.
- Apple, *Local Authentication*: https://developer.apple.com/documentation/localauthentication. Accessed 2026-12-08.
- Apple, *Privacy manifest files*: https://developer.apple.com/documentation/bundleresources/privacy_manifest_files. Accessed 2026-12-08.
- Apple, *Upcoming requirements*: https://developer.apple.com/news/upcoming-requirements/. Accessed 2026-12-08.
- Apple, *SDK and system requirements* (Xcode 27.2, iOS 27.2 SDK): https://developer.apple.com/support/xcode. Accessed 2026-12-08.

## Reference map

| File | Load when |
|---|---|
| [Capabilities](references/capabilities.md) | Wiring notifications, background tasks, widgets, extensions, deep links or universal links |
| [Data and security](references/data-and-security.md) | Choosing Keychain, files, shared containers, permission flows and privacy-manifest entries |
| [Networking](references/networking.md) | Designing URLSession requests, ATS policy, caching, retries, cancellation and background transfers |
| [Failure modes](references/failure-modes.md) | Debugging capability-works-in-simulator-only, stale widgets, broken links or privacy rejections |
| [Sources](references/sources.md) | Checking the exact Apple page, version and retrieval date behind a claim |
