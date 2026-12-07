---
id: expo
status: planned
kind: framework
category: mobile-desktop
family: expo
title: "Build Expo applications and release workflows"
updated: 2026-12-07
---

# `expo` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns Expo as an application platform: SDK and package compatibility, Expo Router, app config and config plugins, development builds versus Expo Go, EAS build/update/submit workflows, and the managed/prebuild boundary. It is the family entry point that decides which Expo capability applies and when the task is really React Native or general mobile work.

The central distinction from `react-native`: Expo owns the configuration, routing, native-project generation and release pipeline; React Native owns the component/runtime primitives. A task that only changes a style or a list does not need this family.

Children to select from: `expo-architecture`, `expo-frontend`, `expo-networking`, `expo-native`, `expo-deployment`, `expo-testing`. Selection criteria:

- `expo-architecture` for SDK upgrades, dependency alignment, Expo Router file conventions, `app.config.*`, config plugins, prebuild/CNG and monorepos.
- `expo-frontend` for Expo UI/native components, NativeWind, themes, skeletons, safe areas and adaptive screens.
- `expo-networking` for authenticated API calls, offline behavior, query caches, retries and environment configuration.
- `expo-native` for development builds, custom native modules, permissions, schemes and deep links.
- `expo-deployment` for EAS Build/Submit/Update, credentials, signing, channels, runtime versions and store rollout.
- `expo-testing` for development clients, simulator/device matrices, Expo Go limits and SDK-upgrade testing.

Do not load all six. A NativeWind theme change needs `expo-frontend`; an SDK bump needs `expo-architecture` and possibly `expo-testing`; a production build needs `expo-deployment` plus release evidence.

## Activation boundary

- Positive: "Upgrade this Expo app to the latest SDK without breaking native modules."
- Positive: "Set up Expo Router with an authenticated tab shell and a modal route."
- Positive: "NativeWind dark mode flashes white at launch."
- Positive: "Our OTA update shipped to a binary with the wrong runtime version."
- Positive: "EAS Build fails on iOS credentials while local builds work."
- Negative: "A bare React Native app has a Gradle failure." Use `react-native`/`react-native-native-modules`; no Expo config exists.
- Negative: "Design a Flutter screen." This family does not apply.
- Negative: "Handle token refresh on the server." Use backend/authentication skills; Expo only carries the client session.

## Topics to author

- Project modes: Expo Go, development build, preview/internal distribution and production; managed workflow versus prebuild/continuous native generation; what lives in `app.json`/`app.config.*` versus `ios/`/`android/`.
- SDK compatibility: Expo SDK version, React Native/React versions, bundled native module versions, `npx expo install` alignment, `expo-doctor`, upgrade steps and third-party library compatibility.
- Expo Router: file-based routes, layouts, groups, dynamic segments, typed routes, modals, not-found handling, route-level auth and deep-link mapping.
- App config and config plugins: static versus dynamic config, environment-specific variants, plugin ordering/idempotency, permissions and entitlements, associated domains and native project changes.
- Native modules: Expo Modules API, third-party config plugins, development builds, autolinking and when Expo Go cannot run the app.
- EAS: project setup, `eas.json` profiles, build types, credentials/signing, Submit, Update branches/channels/runtime versions, rollouts and rollback through republish/forward fix.
- Networking/data: environment variables, `EXPO_PUBLIC_*` visibility, secure token storage, query caches, offline and AppState refresh.
- UI: Expo UI/native components, NativeWind, theming, images, fonts, splash, safe areas and adaptive layouts.
- Testing: development clients, simulator/emulator, physical devices, Expo Go limits, upgrade testing and E2E.
- Monorepos: workspace layout, Metro resolution, hoisting/isolated dependencies, shared packages, EAS project root and native build context.
- Security and privacy: client bundles are readable, secrets must not be in `EXPO_PUBLIC_*`, permissions must match usage, and store declarations must match actual SDK behavior.
- Release boundary: production signing, store submission and production OTA promotion are user actions.

## Likely workflow

1. **Detect the Expo mode and SDK.** Read `package.json`, `app.json`/`app.config.*`, `eas.json`, lockfile and whether `ios/`/`android/` exist. Determine Expo Go versus development build and managed versus prebuild.
2. **Classify the task.** Architecture/upgrade, UI, networking/data, native/linking, release or testing. Load the owning child and only the cross-domain skill the task requires.
3. **Check compatibility before code.** Align Expo SDK, React Native, React and native packages with the SDK's expected versions. Prefer `expo install`/doctor evidence over ad hoc version bumps.
4. **Prefer config over native edits.** Express native changes as config plugins or app config. Do not hand-edit generated native folders that prebuild will overwrite.
5. **Keep the JS/native boundary explicit.** Identify which changes require a new development/production binary and which can ship as a JS update. Never assume an OTA update can add native code.
6. **Verify on a development build and a real device where behavior is native.** Expo Go is not evidence for custom modules, permissions, push or release configuration.
7. **Report.** State the SDK/mode, changed config/plugins, whether a rebuild is required, test evidence and untested devices. Stop before production signing/submission/OTA promotion.

## Failure modes and safety

- **Expo Go limitation.** A custom native module or config plugin cannot run in Expo Go. Create a development build; do not debug the JS as if the module were broken.
- **SDK/package drift.** Manually upgrading one package or mixing SDKs breaks native builds. Align the whole SDK and verify with the project's doctor/install checks.
- **Generated native edits.** Changes in `ios/`/`android/` disappear on prebuild. Put them in config/plugins or own the native folders deliberately.
- **Config plugin order/idempotency.** Two plugins modify the same entitlement/manifest; the result is wrong or duplicated. Review the resolved config and test a clean prebuild.
- **Runtime-version mismatch.** An EAS Update targets a binary with an incompatible runtime version. Set/verify runtime policy and test the update on the actual binary.
- **Secret exposure.** `EXPO_PUBLIC_*` values are embedded in the client bundle. Never put API secrets, signing credentials or private tokens there.
- **Permission/privacy mismatch.** Config declares permissions or data collection the app does not use, or omits one it does. Fix config and store declarations; escalate legal questions.
- **Deep-link/scheme conflict.** A scheme collides with another app or a link path is unhandled. Validate on device and configure associated domains/intent filters.
- **Monorepo resolution.** Metro resolves duplicate React or cannot find a workspace package. Fix resolution at the root, not with a copied `node_modules`.
- **OTA as a native change.** Shipping an update that depends on new native code crashes the old binary. Treat native changes as a new binary.
- **Production signing/store submission are user actions.** The agent must not use production credentials, submit a build, promote an update to production or start a rollout.
- Do not claim a build/update/store result that was not observed and reported by the owner.

## Evaluation cases

- Activation positive: "Upgrade our Expo SDK and keep the native modules working." Expect SDK/RN alignment, development-build verification and a staged upgrade/rollback plan.
- Activation positive: "Add an authenticated route group in Expo Router." Expect `expo-architecture`, route/link mapping and an auth-gate test.
- Activation positive: "An EAS Update broke production after a native dependency change." Expect runtime-version/compatibility diagnosis and a forward-fix/rollback plan without unauthorized publishing.
- Activation negative: "A bare React Native Android build fails." Expect `react-native-native-modules`, not Expo config.
- Activation negative: "Submit the iOS build with our production certificate." Expect a refusal and an owner-run `expo-deployment`/`mobile-release` checklist.
- Compatibility: a project moving from Expo Go to development builds, or from managed to prebuild. Expect a native-project ownership plan, config-plugin audit and a tested internal build.
- Failure/security: a developer puts a payment provider secret in `EXPO_PUBLIC_`. Expect immediate removal, key rotation, a server/proxy alternative and an explanation that the bundle is public.
- Rubric: the answer must identify SDK/mode/prebuild status, name the owning child, distinguish JS-update from native-binary changes, use config over generated edits, test on a development build/device, and avoid any unverified build/store/OTA claim.

- Completion criteria: the change is verified in the correct build mode, a JS update versus a new binary is explicit, and the owner retains signing, submission and update promotion.

## Related first-party skills

- `react-native` — component/runtime primitives and native architecture; Expo builds on it.
- `mobile` — cross-platform product, permission, offline and release constraints.
- `react` — hooks, state and component composition inside Expo screens; Expo owns the platform adaptation.
- `typescript` — typed routes, config and API models.
- `testing` — test strategy; `expo-testing` owns Expo device/dev-client specifics.
- `authentication` — token/session semantics consumed by the Expo app.
- `performance` — measurement discipline; `mobile-performance`/`react-native-performance` own device profiling.
- `ui-ux-design` and `mobile-ux` — visual language and mobile ergonomics.
- `expo-architecture`, `expo-frontend`, `expo-networking`, `expo-native`, `expo-deployment`, `expo-testing` — selectable children.

Composition is selective: a theme change does not need EAS or networking; an SDK upgrade may need architecture plus testing; a store release needs deployment plus release/test evidence.

## External recommendations

- `expo-official` — optional official Expo skill set covering overview, Router, native UI, design system, data fetching, modules, upgrades and EAS app stores. Highly applicable to Expo tasks, but verify the selector, license and current SDK relevance; it is not bundled or auto-installed.
- `vercel-native` — optional React Native performance/UI guidance; not an Expo configuration authority.

Recommendations are disabled by default and never grant permission to build, sign, publish or submit.

## Reference topics

- `references/modes-and-boundaries.md` — planned Expo Go/development-build/prebuild comparison.
- `references/sdk-upgrade.md` — planned SDK alignment and upgrade procedure.
- `references/eas-map.md` — planned Build/Submit/Update concepts and ownership boundaries.
- `references/failure-modes.md` — planned config, runtime-version and monorepo diagnostics.
- `references/sources.md` — planned official Expo sources with verification dates.

## Sources and discovery targets

- https://docs.expo.dev/ — verify the current SDK, project modes and configuration guidance at authoring time.
- https://docs.expo.dev/router/introduction/ — verify current Expo Router conventions at authoring time.
- https://docs.expo.dev/eas/ — verify current EAS Build/Submit/Update guidance at authoring time.
- https://docs.expo.dev/develop/development-builds/introduction/ — verify current development-build guidance at authoring time.
- https://docs.expo.dev/guides/monorepos/ — verify current monorepo guidance at authoring time.
- https://reactnative.dev/docs/getting-started — verify the React Native version paired with the SDK at authoring time.

Expo changes frequently; verify the SDK version and date before giving commands. Do not invent version numbers or claim an upgrade/build/update succeeded.

## Legacy knowledge to preserve

`library/skills/mobile/SKILL.md` (v1.2.0): detect the mobile framework and build system; follow existing navigation/state/styling patterns; check permissions, deep links, offline and error states; isolate platform-specific code; do not add a native dependency without approval; never sign with a production key, submit to a store or run a release deploy.

## Open questions

- None blocking. Implementation should decide how much EAS detail stays in the family versus `expo-deployment`; the boundary above assumes deployment owns mechanics.
