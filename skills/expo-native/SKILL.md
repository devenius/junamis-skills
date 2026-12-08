---
name: expo-native
description: "Own the native edge of an Expo app: decide when Expo Go is insufficient, set up development builds, install and adapt native modules and config plugins, declare and request permissions, wire notifications, background tasks, filesystem and secure storage, and route deep and universal links. Use when a native SDK is missing, a permission never prompts, a notification tap loses its destination, or a config change needs a new binary. Does not own UI, API data flow or store submission."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: expo
  category: mobile-desktop
  kind: capability
---

# Expo native

Expo Go is a fixed shell. The moment an app needs custom native code, a new permission, an associated domain or a plugin-generated manifest entry, the app's real runtime becomes a development build that the team compiles. This skill keeps that boundary explicit: put native intent in config and plugins, keep the JavaScript contract typed and defensive, and prove behaviour on the binary that will ship rather than on a reload.

## Purpose and activation

Activate when the task is to:

- explain why Expo Go cannot load a module and plan the move to a development build;
- add or upgrade a native library, Expo module or config plugin;
- declare, request and recover from camera, photo, microphone, location, Bluetooth, tracking or notification permissions;
- register push tokens, handle foreground/background notification events and map a tap to a route;
- add background tasks, filesystem access, secure storage or another platform API;
- configure custom schemes, universal/app links, associated domains, intent filters or app intents;
- diagnose a build that succeeds in Expo Go but crashes, misses a module or ignores new config in a development build.

Outcome: a documented native surface, the exact config/plugin changes, the rebuild requirement, permission and denial behaviour, link/notification cold-start behaviour, and device evidence owned by the user.

## When not to use

- The task is SDK alignment, project structure, monorepo root or upgrade sequencing: use `expo-architecture`; this skill handles the native build consequences.
- The task is styling, lists, forms, animation or accessibility: use `expo-frontend`.
- The task is fetch, auth refresh, caching, offline policy or API hosts: use `expo-networking`.
- The task is EAS credentials, signing, channels, store metadata or submission: use `expo-deployment`; production builds and submissions are user actions.
- The task is permission or privacy policy, secure-storage threat modelling or untrusted-link policy: use `mobile-security` (planned) and `security-secrets`; this skill implements the declared behaviour.
- The task is the JS/native contract for a bare React Native app outside Expo: use `react-native-native-modules` (planned).
- The device is unavailable and the request is to certify a native path by inspection alone: mark it unverified; config review is not device evidence.

## Project discovery

Record before proposing a native change:

1. **Runtime mode.** Managed, prebuild/CNG, bare or brownfield; whether `android/` and `ios/` exist and are committed; whether the team uses Expo Go, development builds or both.
2. **Versions.** Expo SDK and patch (`npx expo --version`, `npx expo-doctor`), React Native, React, Expo CLI, `expo-dev-client`, and the target native library's declared SDK range. SDK 58.1.1 is the reference anchor; SDK 58 targets React Native 0.88 and React 19.3.0, but read the project rather than assuming.
3. **Native surface.** Existing modules, plugins, permissions, entitlements, schemes, associated domains, notification handlers and background tasks. Find the least native surface that meets the requirement.
4. **App config.** `app.json` versus `app.config.*`, `plugins` order, `ios.infoPlist`, `ios.entitlements`, `ios.associatedDomains`, `android.permissions`, `android.intentFilters`, `scheme` and any generated native diff.
5. **Build path.** Local `npx expo run:*`, EAS Build profile, simulator versus device, signing ownership and who can install a build.
6. **Acceptance.** Which claims need a physical device (camera, biometrics, push, universal-link verification, background execution) versus a simulator or JS test.
7. **Constraints.** Store policy, privacy declarations, accessibility, offline behaviour and approval needed for a new native dependency.

If the resolved config cannot be inspected or the generated native project is unavailable, record that gap before naming exact manifest keys.

## Workflow

1. **Prove Expo Go is insufficient.** Name the module or platform API, check whether Expo Go includes it, and identify the config plugin, permission or entitlement it needs. Do not hunt for a JS workaround when native capability is the requirement.
2. **Verify compatibility first.** Read the library's current install instructions for the installed SDK. Confirm an Expo module or config plugin exists, the SDK/RN range matches, and the new dependency is approved. Prefer Expo SDK modules and the smallest native addition.
3. **Express intent in config, not generated code.** Add the plugin, permission, usage string, scheme or domain in `app.config.*`. Keep plugin order deliberate. For CNG projects, regenerate with prebuild rather than hand-editing `android/` or `ios/`; treat generated edits as disposable.
4. **Resolve and inspect config.** Run `npx expo config --type public` (read-only) and compare the resolved plugin output. After the user prebuilds, inspect `AndroidManifest.xml`, `Info.plist`, entitlements and intent filters for the exact entries rather than trusting the config alone.
5. **Build the development client.** Install `expo-dev-client`, then have the user build with `npx expo run:android|ios` or `eas build --profile development`, install on the target device and start `npx expo start`. A development build is tied to its native runtime; rebuild after native code, plugin or app-config changes.
6. **Wrap the native contract.** Put each module behind a typed adapter that reports availability, validates inputs, handles permission denial and hardware absence, removes listeners on unmount and never lets a native error escape as an unhandled rejection.
7. **Declare and request permissions just in time.** Explain the reason at the moment of use, request the specific permission, branch on granted/denied/permanently denied, offer a settings path and degrade the feature honestly. Declare only permissions the feature uses; remove unused declarations.
8. **Wire links and notifications explicitly.** Parse every inbound URL as untrusted. Map allowed paths to routes, validate parameters, queue the initial URL until the router and auth gate are ready, deduplicate repeated events and test cold, warm and background starts. Never auto-authenticate from URL parameters.
9. **Design background and storage work for the platform.** Use `expo-background-task` with a single registered worker, accept inexact scheduling and battery/network constraints; use `expo-file-system` paths and cache/document semantics deliberately; keep secrets in `expo-secure-store` with the right accessibility and biometric options.
10. **Test failure paths.** Permission denied and permanent denial, module unavailable, app backgrounded, malformed and unverified links, notification tap on cold start, storage read failure and task expiry. Record which were observed on which device/OS.
11. **Report.** State why Expo Go is insufficient, the config/plugin diff, permission declarations, runtime/build requirement, device evidence, and whether a new binary is required for release. Stop before production signing, store submission or OTA promotion.

### Native option selection

| Need | Default path | Escalate only when |
|---|---|---|
| Expo SDK module exists | `npx expo install <expo-package>` | The SDK lacks the capability or a required platform feature |
| Third-party library with config plugin | Install and add the plugin; inspect resolved config | No plugin and native files must change |
| One small platform call | Local Expo module behind a typed adapter | The module must ship to other apps |
| Custom URL entry | `scheme` plus `expo-linking`/Router | Sensitive flows need verified universal/app links |
| Push notifications | `expo-notifications` plus a development build | Direct FCM/APNs control is required |
| Deferred sync work | `expo-background-task` | True real-time or long-running work needs a different architecture |

### Permissions and links matrix

| Surface | Config declaration | Runtime check | Failure state to test |
|---|---|---|---|
| Camera/photos/mic | iOS usage string via plugin or `infoPlist`; Android permission | `request*PermissionsAsync` | Denied, permanently denied, hardware absent |
| Location | Purpose string, foreground/background choice | Foreground/background permission APIs | Reduced accuracy, background denial |
| Notifications | `expo-notifications` plugin and credentials | Permission plus channel/token | Denied, token failure, tap on cold start |
| Custom scheme | `scheme` in app config | `getInitialURL`/`addEventListener` | App not installed, malformed URL |
| Universal/app link | `associatedDomains` or `intentFilters` with verification | Platform delivers URL to app | Unverified domain, clean install, wrong route |
| Background task | iOS background modes via plugin/prebuild | `TaskManager` registration/status | Task never runs, expiry, device reboot |

## Correctness, security, performance and operations

**Correctness.** A native call can succeed in JS while the platform silently ignores it. Assert the observable platform outcome: the prompt appeared, the file exists, the token was issued, the route changed. A reload is not a rebuild; if native code or config changed, a new binary is required.

**Security.** Treat links, intents and notification payloads as attacker-controlled. Do not put access tokens or personal data in URLs, logs or notification bodies visible on a lock screen. Validate schemes/hosts against an allowlist, restrict exported Android components, and keep API secrets out of JS and `EXPO_PUBLIC_*`. Escalate permission policy, biometric storage and privacy declarations to `mobile-security` (planned) and `security-secrets`.

**Performance and battery.** Permissions and sensors are not free. Request once and cache the decision, remove listeners and subscriptions, avoid background work that the OS will throttle, and keep notification handlers short. Background tasks are inexact by design; do not promise a schedule the platform does not guarantee.

**Operations.** Record the binary identity (SDK, app version/build, dev-client version, commit), the device and OS, and the install source. Capture logs and screenshots without secrets. Keep a runbook for stale clients: reinstall the matching build before debugging JS.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Expo Go module absence | Import fails or module reports unavailable | Build a development client; update the team runbook |
| Stale development build | Worked before a native/config change, now crashes or misses a module | Rebuild and reinstall; a Metro reload cannot add native code |
| Config plugin not applied | Permission/scheme absent from generated manifest or plist | Check plugin order, re-run prebuild, inspect the generated diff |
| Missing iOS usage string | Prompt crashes or review rejects the app | Add an accurate purpose string via the plugin or `infoPlist`; retest the prompt |
| Permission dead end | Blank feature after denial, no explanation or settings path | Add rationale, degraded behaviour and a settings link; test permanent denial |
| Overbroad permissions | Unused location/contacts/Bluetooth declarations | Remove them and re-check merged manifests with `blockedPermissions` if needed |
| Scheme collision | Another app handles the same scheme or the path is ambiguous | Prefer verified universal/app links for sensitive flows |
| Unverified universal link | Link opens a browser or the wrong app | Fix associated domains/asset links; test on a clean install |
| Cold-start link lost | Router processes the URL before auth/readiness and drops it | Queue the initial URL, resolve after readiness, then clear it |
| Notification tap loss | Foreground works, background or cold start does not | Handle all app states, route the payload once, test each state |
| Secret in JS or public config | Key readable from the bundle | Treat as disclosed, rotate, move the call server-side |
| OTA misconception | A JS update tries to add a native module or permission | Ship a new binary/runtime; keep OTA to JS/assets only |

## Verification and completion criteria

Use the project's real commands and record what was actually run. The user runs builds, installs, test pushes and store actions.

- `npx expo --version`, `npx expo-doctor` and the package manifest to pin SDK, RN and module versions.
- `npx expo config --type public` to review resolved app config; then inspect the generated manifest/plist after the user prebuilds.
- The user's local or EAS development build installed on a physical device, with the exact binary identity recorded.
- Permission scenarios: grant, deny, permanent denial, settings recovery and hardware absence.
- Link scenarios: cold and warm start, malformed/expired link, logged-out destination, and a clean-install universal link.
- Notification scenarios: foreground receipt, background tap, cold-start tap and duplicate delivery.
- Background/storage scenarios: task registration and trigger in debug, file read/write failure, secure-storage read error and biometric cancellation.

Complete when the native requirement and why Expo Go is insufficient are stated; the SDK/library compatibility is verified; native intent lives in config/plugins and the resolved output is inspected; permissions have rationale, denial and recovery paths; links and notifications are validated and tested across app states; every claim names the binary, device and OS where it was observed; unrun or simulator-only checks are marked unverified; and no production signing, submission or promotion was performed.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `expo` | The question is broad or the runtime mode is unclear | Family routing and mode selection |
| `expo-architecture` | SDK alignment, config structure, prebuild/CNG or monorepo root is the issue | Project structure and upgrades |
| `expo-networking` | The native work is a network, token, cache or offline concern | API/data behaviour |
| `expo-testing` | The claim needs a device, dev-client or update test plan | Evidence and environment selection |
| `expo-deployment` | Signing, internal distribution, channels or submission is next | Release credentials and stores |
| `expo-frontend` | The native capability needs UI, permission rationale screens or error states | Presentation and accessibility |
| `react-native` (planned) | The app is bare React Native rather than Expo-managed | RN framework guidance |
| `react-native-native-modules` (planned) | The JS/native contract, TurboModules or platform build details are the issue | Native module internals |
| `mobile-security` (planned) | Permission policy, untrusted links, secure storage or privacy declarations need review | Mobile security policy |
| `security-secrets` | A key, token or signing secret may be exposed | Credential lifecycle and redaction |
| `testing` | The native evidence must fit a broader test strategy | Portfolio and risk selection |

Load native plus the linking, security or deployment skill the task actually needs; do not load the whole Expo family.

## External recommendations

None for this capability. The Expo family records optional `expo-official` and `vercel-native` guidance, but neither is an authority for this skill, neither is bundled, and per-skill license and SDK applicability must be checked before any use. First-party fallback: this skill, its references, the installed library's current instructions and the official Expo documentation below.

## Sources

- Expo, *Expo SDK reference* (v58.0.0; SDK 58 targets React Native 0.88, React 19.3.0 and Node 22.13.x), https://docs.expo.dev/versions/latest/ — accessed 2026-12-08.
- Expo, *Introduction to development builds* (updated 2026-11-02), https://docs.expo.dev/develop/development-builds/introduction/ — accessed 2026-12-08.
- Expo, *Introduction to config plugins* (updated 2026-09-17), https://docs.expo.dev/config-plugins/introduction/ — accessed 2026-12-08.
- Expo, *Notifications* (SDK 58 reference; `expo-notifications` ~58.1.11), https://docs.expo.dev/versions/latest/sdk/notifications/ — accessed 2026-12-08.
- Expo, *FileSystem* (SDK 58 reference; `expo-file-system` ~58.0.16), https://docs.expo.dev/versions/latest/sdk/filesystem/ — accessed 2026-12-08.
- Expo, *SecureStore* (SDK 58 reference; `expo-secure-store` ~58.0.3), https://docs.expo.dev/versions/latest/sdk/securestore/ — accessed 2026-12-08.
- Expo, *BackgroundTask* (SDK 58 reference; `expo-background-task` ~58.0.14), https://docs.expo.dev/versions/latest/sdk/background-task/ — accessed 2026-12-08.
- Expo, *Linking into your app* (updated 2026-07-17) and *Linking* (SDK 58; `expo-linking` ~58.0.17), https://docs.expo.dev/linking/into-your-app/ and https://docs.expo.dev/versions/latest/sdk/linking/ — accessed 2026-12-08.
- Expo, *app.json / app.config.js* (v58.0.0; schemes, permissions, associated domains, intent filters, Info.plist and entitlements), https://docs.expo.dev/versions/latest/config/app/ — accessed 2026-12-08.
- Expo, *Expo push notifications setup* (updated 2026-11-02), https://docs.expo.dev/push-notifications/push-notifications-setup/ — accessed 2026-12-08.
- Apple, *Supporting associated domains*, https://developer.apple.com/documentation/xcode/supporting-associated-domains — accessed 2026-12-08.
- Android, *Verify Android App Links*, https://developer.android.com/training/app-links/verify-android-applinks — accessed 2026-12-08.

Version-dependent note: Expo SDK, React Native, `expo-dev-client`, notification permissions and module APIs change by SDK. SDK 58.1.1 is an orientation anchor, not an installed-version claim; discover the project's actual versions and platform requirements before naming config keys or APIs.

## Reference map

| File | Load when |
|---|---|
| [Development builds](references/dev-builds.md) | Choosing Expo Go, development, preview or production; setting up `expo-dev-client`; deciding when a rebuild is required |
| [Permissions and notifications](references/permissions-and-notifications.md) | Declaring permissions, writing rationale, and wiring push tokens, channels, handlers and tap routing |
| [Links and platform APIs](references/links-and-platform-apis.md) | Deep/universal links, filesystem, secure storage, background tasks and typed native adapters |
| [Failure modes](references/failure-modes.md) | Diagnosing stale clients, plugin drift, missing strings, link/notification cold starts and secret exposure |
| [Sources](references/sources.md) | Checking an SDK version, date or official claim before citing it |
