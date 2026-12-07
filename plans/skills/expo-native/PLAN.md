---
id: expo-native
status: planned
kind: capability
category: mobile-desktop
family: expo
title: "Build Expo applications and release workflows: development builds, native modules, permissions and deep links"
updated: 2026-12-07
---

# `expo-native` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the native edge of an Expo app: when Expo Go is no longer sufficient, how to create and distribute a development build, how Expo modules and third-party native libraries are installed and registered, how permissions are declared and requested, and how custom schemes, universal links and app intents route into the app. It covers app config/plugins only where they configure native behavior; SDK alignment and monorepo structure belong to `expo-architecture`.

It does not own UI (`expo-frontend`), API/data behavior (`expo-networking`) or EAS release credentials/submission (`expo-deployment`).

## Activation boundary

- Positive: "We added a native SDK and Expo Go says the module is unavailable."
- Positive: "The camera permission prompt never appears on Android."
- Positive: "A universal link opens the app but the router receives nothing."
- Positive: "Set up `expo-dev-client` and an internal development build."
- Positive: "Our notification tap does not navigate to the order."
- Negative: "Upgrade the Expo SDK." That is `expo-architecture`; this capability handles the native build consequences.
- Negative: "The NativeWind theme is wrong." That is `expo-frontend`.
- Negative: "Submit the internal build to TestFlight." That is `expo-deployment`/`mobile-release`, and production submission is the user's action.

## Topics to author

- Expo Go versus development build: which modules Expo Go includes, why custom native code/config plugins require a development build, and how to switch the team's test workflow.
- Development client: `expo-dev-client`, installing/building a dev client, launching a project URL, switching between apps, and the difference between a development build, preview build and production build.
- Native module paths: Expo Modules API, third-party libraries with config plugins, autolinking, prebuild/CNG and local modules. Choose the least native surface and get approval for new native dependencies.
- App config for native behavior: bundle/application IDs, schemes, associated domains, Android intent filters, `Info.plist` entries, manifest permissions and entitlements. Express these in config/plugins, not generated native edits.
- Permissions: just-in-time requests, rationale, denial/permanent denial, settings recovery, notification permission, camera/photos/microphone/location/Bluetooth/tracking, and the exact iOS usage strings/Android manifest declarations. Policy belongs to `mobile-security`.
- Deep links: custom scheme versus universal/app links, Expo Router linking, `expo-linking`, cold/warm start, auth-gated destinations, query params and fallback. Validate every inbound link as untrusted.
- Universal/app links: associated domains, Apple App Site Association, Android asset links/intent filters, verification status and behavior when verification fails. Entitlement/build changes are release work.
- Notifications: push token registration, permission, foreground/background handlers, notification tap payloads, categories/actions and deep-link mapping.
- Native build debugging: pod install/Gradle sync, missing module, duplicate classes, config plugin not applied, stale dev client, scheme not registered, permission string missing.
- Runtime compatibility: a development build is tied to its native runtime; JS changes can reload, native/config changes require a rebuild. OTA updates cannot add native code.
- Security: unvalidated links/intents, exported activities, WebView bridges, secrets in JS, overbroad permissions and notification content on the lock screen.
- Verification: install the dev build on a physical device, test permission grant/deny/reset, cold/warm links, notification taps and a release-like build.

## Likely workflow

1. **Determine why Expo Go is insufficient.** Identify the module/API, whether it is included in Expo Go, and whether a config plugin or native permission is required. Do not hunt for a JS workaround if the native capability is the requirement.
2. **Check Expo SDK compatibility.** Confirm the library supports the SDK/React Native version and has a config plugin or Expo module. Read its install instructions for the current version.
3. **Configure native intent.** Add the plugin/permission/scheme/domain in `app.config.*`; inspect the resolved config and, if prebuilding, the generated diff. Do not hand-edit generated folders.
4. **Build a development client.** Install dependencies, create the dev build for the target platform and install it on a device. In a monorepo, confirm the correct project root.
5. **Implement the JS/native contract.** Wrap the module behind a typed adapter, handle permission denial and unavailable hardware, and ensure cleanup of subscriptions/listeners.
6. **Wire links and notifications.** Map URLs/payloads to routes explicitly, deduplicate repeated events, validate parameters and test logged-out and logged-in starts.
7. **Test the failure paths.** Permission denied/permanently denied, module missing, app backgrounded, link malformed, universal link unverified and notification tap on cold start.
8. **Report.** State the dev-build requirement, config/plugin changes, permission declarations, device/OS evidence and whether a new binary is required for release. Stop before production signing/submission.

## Failure modes and safety

- **Expo Go module absence.** The module is not in Expo Go; the app cannot work there. Build a development client and update the team's runbook.
- **Stale development build.** The installed dev client predates the native change. Rebuild/reinstall; a JS reload cannot add native code.
- **Config plugin not applied.** The permission/scheme exists in config but not in the build, often because prebuild was not run or the plugin is misordered. Inspect the resolved/generated native project.
- **Missing usage description.** iOS crashes or is rejected when the permission prompt appears without an accurate `Info.plist` string. Add it and test the prompt.
- **Permission dead end.** Denial leaves a blank feature with no explanation or settings path. Provide rationale, degraded behavior and recovery.
- **Overbroad permissions.** Declaring location/contacts/Bluetooth "just in case" causes rejection and distrust. Remove unused declarations.
- **Scheme collision.** Another app registers the same custom scheme, or the path is ambiguous. Prefer verified universal/app links for sensitive flows.
- **Unverified universal link.** The link opens a browser or the wrong app because associated domains/asset links are missing or misconfigured. Verify on a clean device install.
- **Unhandled cold start.** The link is consumed before the router is ready or the auth gate redirects away. Queue the initial URL and resolve it after readiness.
- **Notification tap loss.** Foreground/background/cold-start handlers differ; the payload is not routed. Test all three app states.
- **Secret exposure.** Native SDK keys in JS or `EXPO_PUBLIC_*`. Move them server-side or to secure native storage.
- **Exported native surface.** An Android activity/service or iOS URL handler is accessible without validation. Restrict exports and validate inputs.
- **Production signing/store submission are user actions.** The agent may prepare config and internal builds; it must not use production credentials, submit or promote an update.
- **OTA misconception.** A JS update cannot add a native module or permission. Treat native changes as a new binary/runtime.

## Evaluation cases

- Activation positive: "Expo Go says our barcode module is unavailable." Expect a development-build plan, SDK-compatible library choice, config-plugin wiring and a device test.
- Activation positive: "Android never shows the camera permission prompt." Expect manifest/permission-flow diagnosis, rationale and denial/permanent-denial testing.
- Activation positive: "A universal link opens the app but not the product screen." Expect scheme/domain verification, linking config, cold/warm-start handling and route validation.
- Activation negative: "Align all Expo packages to the new SDK." Expect `expo-architecture`; native only handles build consequences.
- Activation negative: "Create the App Store listing and submit." Expect `expo-deployment`/`mobile-release` and a refusal to submit.
- Compatibility: a team moving from Expo Go to development builds with an existing native library. Expect an incremental dev-client rollout, config audit and a documented runbook.
- Failure/security: a deep link `myapp://auth?token=...` logs the token and auto-logs-in. Expect the link treated as untrusted, no token in URLs/logs, validation and escalation to `mobile-security`.
- Rubric: the answer must explain why Expo Go is insufficient, verify SDK/library compatibility, put native intent in config/plugins, cover permission denial and link/notification cold starts, require a device test, and distinguish dev/preview/production binaries.

- Completion criteria: a development build on a real device shows the module, permission and link/notification paths working, including denial and cold start.

## Related first-party skills

- `expo` — parent family and mode selection.
- `expo-architecture` — SDK alignment, app config, prebuild/CNG and monorepo root.
- `react-native-native-modules` — JS/native contract, TurboModules/Fabric and platform build details.
- `mobile-security` — permission policy, untrusted links, secure storage and privacy declarations.
- `mobile-architecture` / `react-native-navigation` — route mapping for links and notifications.
- `expo-deployment` — dev/preview/production build profiles, credentials and submission.
- `expo-testing` — device/dev-client verification.
- `mobile-release` — store entitlements and release checklist.

Load native plus the linking or security skill the task needs; do not load deployment for a local development build.

## External recommendations

- `expo-official` — optional Expo module, Router/linking and development-build guidance; verify the selector, license and current SDK applicability.
- `vercel-native` — optional React Native native-module guidance; not an Expo config authority.

Unbundled and advisory; official Expo docs and the library's current install instructions are the fallback.

## Reference topics

- `references/dev-builds.md` — planned Expo Go/dev-client/preview/production comparison and runbook.
- `references/permissions-links.md` — planned permission declarations and link/notification matrix.
- `references/native-debugging.md` — planned stale-build, plugin and module diagnostics.
- `references/failure-modes.md` — planned permission/link/notification failure catalogue.

## Sources and discovery targets

- https://docs.expo.dev/develop/development-builds/introduction/ — verify current dev-build guidance at authoring time.
- https://docs.expo.dev/versions/latest/sdk/dev-client/ — verify current expo-dev-client behavior.
- https://docs.expo.dev/config-plugins/introduction/ — verify current config-plugin/prebuild behavior.
- https://docs.expo.dev/linking/into-your-app/ — verify current deep-link/linking guidance.
- https://developer.apple.com/documentation/xcode/supporting-associated-domains — verify current universal-link/associated-domain setup.
- https://docs.expo.dev/push-notifications/overview/ — verify current notification behavior.
- https://developer.android.com/training/app-links/verify-android-applinks — verify Android app-link verification.

Verify SDK/library instructions and platform requirements before naming config keys; do not claim a link or permission works without device evidence.

## Legacy knowledge to preserve

`library/skills/mobile/SKILL.md` (v1.2.0): detect the framework/build system; check permissions and deep links; isolate platform-specific code; do not add a native dependency without approval; never sign with a production key, submit to a store or run a release deploy.

## Open questions

- None blocking. Implementation should decide whether notification setup is in scope here or split into a separate future capability.
