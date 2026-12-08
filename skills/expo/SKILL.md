---
name: expo
description: "Use for broad or mixed Expo work: identifying the SDK and runtime mode, choosing between managed and prebuild/continuous native generation, structuring Expo Router routes and app config, deciding whether a change needs a native binary or can ship as an update, and selecting the right Expo capability. Entry point to six Expo children; it does not replace React Native UI, networking, native-module or release skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: expo
  category: mobile-desktop
  kind: framework
---

# Expo

## Purpose and activation

Treat Expo as an application platform, not a bag of components. The platform owns the SDK and its package set, the app config and config plugins, continuous native generation (CNG), Expo Router conventions, development builds, and the build/update/submit pipeline. The recurring failure is a change that works in one mode and breaks in another: Expo Go accepts a library that a custom build cannot link, a config edit disappears when `ios/` and `android/` are regenerated, or an OTA update assumes native code the installed binary does not contain.

The outcome is a scoped Expo change with a named SDK, project mode and native-boundary decision, the smallest useful child skill, and verification in the build mode that actually ships.

Activate when:

- the request names Expo but the concern is not yet clear ("our Expo app is fragile", "make this production-ready");
- SDK, React Native, Expo Router, config-plugin and EAS concerns interact;
- a change may cross the JavaScript/native boundary and needs an update-versus-rebuild decision;
- a project is moving between Expo Go, a development build, managed and prebuild, or a monorepo;
- the same symptom could belong to configuration, routing, native modules or release setup.

Deactivate once the task resolves to one capability; load that child directly. Do not carry the family for a style fix.

## When not to use

- A bare React Native app with no Expo config: use `react-native` (planned).
- Pure component, list or style work in an established Expo app: use `expo-frontend`.
- SDK alignment, Router structure, config plugins or workspace resolution only: use `expo-architecture`.
- Native module implementation, permissions, notifications or deep-link wiring: use `expo-native`.
- Authenticated API, offline cache, retry or token behavior: use `expo-networking` plus `authentication`.
- Unit, device, E2E or upgrade test design: use `expo-testing` and `testing`.
- EAS profiles, credentials, store submission or OTA promotion only: use `expo-deployment`.
- Flutter, native iOS/Android or a web-only React app: use the platform or React skills; Expo does not apply.
- The user asks the agent to sign with production credentials, submit to a store, or publish a production update: prepare and hand off; see `expo-deployment`.

## Project discovery

Establish these before giving version-specific advice. Record the evidence, not a memory of "latest Expo".

| Area | Evidence to collect |
|---|---|
| SDK | Resolved `expo` version from the lockfile and `npx expo --version`; whether it is stable, beta or canary. SDK 58.1.1 (2026-12-02) is an orientation point, not an assumption. |
| Runtime pair | Installed `react-native` and `react` versions. SDK 58 pairs with React Native 0.88 and React 19.3.0; a different pair means a different SDK. |
| Router | `expo-router` version, `app/` or `src/app/` layout, `_layout` files, typed routes, protected routes and deep-link scheme. |
| Mode | Expo Go, development build, preview/internal distribution or store build. `expo-dev-client` presence and `eas.json` profiles are the evidence. |
| Native ownership | Whether `ios/` and `android/` exist and are committed; whether the project uses CNG/prebuild; `.gitignore` and `npx expo config --type introspect`. |
| Config | `app.json` versus `app.config.*`, `plugins`, `scheme`, bundle/package identifiers, `runtimeVersion`, `extra`, `updates`, and which values are public. |
| Native dependencies | Expo Modules and third-party libraries with native code, config plugins, permissions and entitlements, and whether each runs in Expo Go. |
| Build/release | `eas.json` profiles, channels, `cli.appVersionSource`, `autoIncrement`, EAS CLI version, Expo account/project ownership. |
| Workspace | Package manager, workspace files, hoisting or isolated installs, duplicate React/React Native, Metro config, EAS project root. |
| Checks | Exact type-check, lint, test, export, doctor and build commands; the current result on an unmodified tree. |
| Acceptance | The observable behavior and the build mode in which it must be observed: Expo Go, development client, preview binary or store build. |

If the SDK, mode or native-ownership model cannot be established, stop before recommending APIs or commands. Report the missing evidence.

## Workflow

1. **Restate the outcome.** One or two sentences: what must be true for the user, on which platform and build mode, and how it will be observed.
2. **Discover the platform state.** Complete the table above. Capture a baseline `npx expo install --check` and `npx expo-doctor` result before editing.
3. **Classify the task.** Architecture/upgrade, UI, networking/data, native/linking, release or testing. Name the single outcome that defines done.
4. **Select minimally.** Use the child table below. For each child, record why it is needed; for each adjacent child, record why it is not. A narrow task loads one child and at most one cross-domain skill.
5. **Decide the native boundary.** State whether the change is JavaScript/assets only or touches native code, permissions, config plugins, the SDK or the runtime version. A JavaScript update cannot add native capability.
6. **Prefer config over generated edits.** Express native intent through `app.config.*` and config plugins. If the project deliberately owns `ios/` and `android/`, say so and keep the edit consistent with that choice.
7. **Verify in the shipping mode.** Use a development build and a real device for native behavior. Expo Go is not evidence for custom modules, permissions, push or release configuration.
8. **Report.** State SDK/mode/prebuild status, changed config/plugins, JS-versus-native decision, test evidence and untested devices. Stop before production signing, submission or OTA promotion.

### Child selection

All six children are independently selectable. Never load all of them.

| Child | Load when | Do not load when | Use instead |
|---|---|---|---|
| `expo-architecture` | SDK alignment, upgrade, Router topology, `app.config.*`, config plugins, prebuild/CNG or monorepo resolution shapes the task. | The question is a screen's appearance or a single component. | `expo-frontend` |
| `expo-frontend` | React Native/Expo UI, styling, NativeWind, theming, fonts, images, lists, forms, animation or adaptive layout is central. | Routing structure, native config or release setup is the cause. | `expo-architecture`, `expo-deployment` |
| `expo-networking` | Fetching, auth tokens, offline behavior, query caches, retries, deep links or environment-specific API hosts are central. | The task is rendering cached data that already exists. | `expo-frontend`, `frontend-data-fetching` |
| `expo-native` | A custom native module, config plugin implementation, permission, notification, background task, filesystem or secure-storage API is central. | The integration point is only a version or config-plugin ordering question. | `expo-architecture` |
| `expo-deployment` | EAS Build/Submit/Update, profiles, credentials, signing, channels, runtime versions, store metadata or rollout is central. | The build is red because of native code. | `expo-native`, `react-native` (planned) |
| `expo-testing` | Development-client setup, simulator/device matrix, E2E, upgrade testing or release smoke is central. | Existing tests already prove the change and no new level is needed. | Run the project's tests |

### Cross-domain composition

Add a cross-domain skill only for a concern the task actually has:

- `react-native` (planned) for component/runtime primitives and native architecture that Expo builds on.
- `mobile` (planned) for cross-platform product, permission, offline and release constraints.
- `react` for hooks, state and composition inside screens; Expo owns the platform adaptation.
- `typescript` for typed routes, app config and API models.
- `testing` for test strategy; `expo-testing` owns Expo device specifics.
- `authentication` for token/session semantics consumed by the app.
- `performance` for measurement discipline; RN profiling skills are planned.
- `monorepo` / `monorepo-workspaces` / `monorepo-builds` for general workspace mechanics.
- `security-secrets` for secret handling and leakage response.

## Correctness, security and operations

**Correctness.** Align the whole SDK package set, not one package. `npx expo install` selects versions known to work with the installed React Native; `--check` validates and `--fix` corrects, and `--check` exits non-zero in CI. `npx expo-doctor` diagnoses config/dependency drift. Do not mix SDK majors or cherry-pick native package versions.

**Config is the source of native intent.** With CNG, `ios/` and `android/` are generated. Edits there are overwritten by `npx expo prebuild` or `--clean`. Put durable changes in `app.config.*` or a config plugin, and test a clean prebuild. A plugin that is not idempotent duplicates permissions or entitlements.

**JavaScript versus native.** EAS Update can change JavaScript, styling, images, copy and layout. It cannot add a native module, change permissions, upgrade the SDK or change native dependencies; those require a new build and usually a new runtime version. Treat the runtime version as the compatibility contract between a binary and its updates.

**Security and privacy.** Client bundles and `Constants.expoConfig` are readable. `EXPO_PUBLIC_*` values and `extra` are embedded at build time; never put API secrets, signing material or private tokens there. Keep authorization on the server; hidden UI is not access control. Declare only permissions and data collection the app actually uses, and make store declarations match the binary.

**Performance.** SDK and dependency alignment affects startup, bundle size and native build time. Keep the dependency graph lean, avoid duplicate native modules and measure device performance before optimizing. Update payload size and asset weight matter for OTA delivery; do not claim an improvement without a profile or a measured artifact.

**Operations.** Keep development, preview and production profiles, channels and API hosts isolated. Verify which profile is store-bound. A build or update result is evidence only when the owner reports the build ID, channel and observed behavior.

Version-dependent advice: SDK 58 pairs with React Native 0.88, React 19.3.0, Metro 0.88.1 and Node.js 22.13.x minimum; Android `compileSdkVersion` 37 and `targetSdkVersion` 36, iOS 16.4+ and Xcode 26.4+ are the documented SDK 58 floors. Verify the installed versions and the current SDK table before relying on any of these.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Expo Go limitation | A custom native module or config plugin cannot run in Expo Go. Install `expo-dev-client`, create a development build, and retest; do not debug the JavaScript as if the module were broken. |
| SDK/package drift | Mixed SDK packages fail native builds. Run `npx expo install --check`, align the full set, and verify with `npx expo-doctor`. |
| Generated-folder edits | Changes in `ios/`/`android/` disappear on prebuild. Move them into `app.config.*` or a config plugin, or deliberately own the native folders. |
| Config-plugin order/idempotency | Two plugins modify the same entitlement or manifest. Inspect `npx expo config --type introspect`, define order and test clean plus repeated prebuild. |
| Runtime-version mismatch | An update targets a binary with different native code. Enforce a runtime policy, test on the actual binary, and publish a compatible build. |
| OTA used for a native change | The old binary crashes or never applies the update. Ship a new binary; never assume an update can add native code. |
| Secret in public config | Remove it, rotate it, move the call to a server or proxy, and explain that the bundle is public. |
| Permission/privacy mismatch | Fix config and store declarations; escalate legal questions instead of guessing. |
| Deep-link/scheme conflict | Validate the scheme and paths on device, and configure associated domains or intent filters. |
| Monorepo resolution | Duplicate React or an unresolved workspace package breaks hooks or builds. Fix hoisting/Metro/TypeScript resolution at the root, not with a copied `node_modules`. |
| Unverified build/store/OTA claim | Report exactly what was run and what was not. Never present a conditional guess as observed evidence. |

## Verification and completion criteria

Run the project's own commands and record exact output. Typical evidence, adjusted to the project:

```bash
npx expo --version
npx expo install --check
npx expo-doctor
npx expo config --type public
npx expo config --type introspect
npx expo export --platform all
```

Add the task-specific check: a clean `npx expo prebuild --clean` diff for config/plugin work, a development-build smoke on a device for native behavior, an actual binary plus update test for OTA work, or an internal build for release work.

Complete when:

- the SDK, React Native version, project mode and native-ownership model are recorded with evidence;
- the selected child and deliberately rejected children are justified;
- the change is classified as JavaScript-only or native-binary-requiring;
- config/plugins are used instead of generated-folder edits, or native ownership is explicit;
- security, permission and public-config implications are addressed;
- the relevant checks ran and their results are reported;
- untested devices, unverified assumptions and residual risk are listed;
- production signing, store submission and OTA promotion remain owner actions.

## Related first-party skills

Load on demand; none is mandatory. If a named skill is absent in the installed set, apply this family's method and record the gap.

- `expo-architecture`, `expo-frontend`, `expo-networking`, `expo-native`, `expo-deployment`, `expo-testing` — selectable children, chosen with the table above.
- `react-native` (planned) — component/runtime primitives and native architecture; Expo builds on it.
- `mobile` (planned) — cross-platform product, permission, offline and release constraints.
- `react` — hooks, state and component composition inside Expo screens; Expo owns the platform adaptation.
- `typescript` — typed routes, app config and API contracts.
- `testing` — test strategy and CI; `expo-testing` owns device/dev-client specifics.
- `authentication` — token and session semantics the app consumes.
- `performance` — measurement discipline; device profiling homes are planned.
- `monorepo`, `monorepo-workspaces`, `monorepo-builds` — workspace mechanics when the problem is not Expo-specific.
- `security-secrets` — secret custody, leakage response and rotation.
- `devops-deployment` — deployment verification and environment discipline.

## External recommendations

- `vercel-native` — optional external recommendation from `vercel-labs/agent-skills`, selector `react-native-skills`. License is not declared; check the per-skill license and revision before any use. It is React Native performance/UI guidance, not an Expo configuration or release authority. Disabled by default, never bundled, never auto-installed.
- `expo-official` — optional external recommendation from `expo/skills`, selectors `expo-overview`, `expo-router`, `expo-native-ui`, `expo-design-system`, `expo-data-fetching`, `expo-module`, `expo-upgrade`, `eas-app-stores`. MIT-licensed as a repository, but check the per-skill license and revision. Highly applicable to Expo tasks yet not a substitute for the installed SDK and official docs. Disabled by default, never bundled.

Both recommendations are advisory and grant no permission to build, sign, publish or submit. First-party fallback: this family, its children and the official Expo documentation cited below.

## Sources

- Expo, *Expo SDK reference* (v58.0.0, page modified 2026-09-17): SDK/React Native compatibility table, minimum Node.js, Android/iOS floors. Accessed 2026-12-08.
- Expo, *Expo CLI* (page modified 2026-12-01): `expo install --check/--fix`, `expo prebuild`, `expo config`, `expo export`, `expo-doctor` companion tooling. Accessed 2026-12-08.
- Expo, *Tools for development* (page modified 2026-11-02): Expo Doctor checks and EAS CLI role. Accessed 2026-12-08.
- Expo, *Configure with app config* (page modified 2026-12-07): static/dynamic config, `extra`, public config filtering and no-promises rule. Accessed 2026-12-08.
- Expo, *Introduction to development builds* (page modified 2026-11-02): `expo-dev-client`, rebuild triggers and prebuild relationship. Accessed 2026-12-08.
- Expo, *Introduction to config plugins* (page modified 2026-09-17): plugins, mods, prebuild and CNG ownership. Accessed 2026-12-08.
- Expo, *Expo Update* (page modified 2026-12-04): supported and unsupported update scenarios, including native, permission and SDK changes. Accessed 2026-12-08.
- Expo, *Runtime versions and updates* (page modified 2026-11-02): native/update layers and runtime-version policies. Accessed 2026-12-08.
- React Native, *Accessibility* (0.88, last updated 2026-10-27): accessibility props and testing tools. Accessed 2026-12-08.
- The project's installed `expo`, `react-native`, `react`, `expo-router` and lockfile are authoritative for what applies.

## Reference map

| File | Load when |
|---|---|
| [Modes and boundaries](references/modes-and-boundaries.md) | Choosing Expo Go, development build, preview or production, and deciding managed versus prebuild/CNG ownership |
| [SDK and toolchain](references/sdk-and-toolchain.md) | Aligning the SDK package set, running doctor/install checks, or planning a safe upgrade |
| [Router, config and native](references/router-config-and-native.md) | Designing file-based routes, app config variants, config plugins and the native-module integration point |
| [Release and updates](references/release-and-updates.md) | Mapping EAS Build/Submit/Update, profiles, channels, runtime versions and owner boundaries |
| [Sources](references/sources.md) | Checking the exact Expo page, version and retrieval date behind a claim |
