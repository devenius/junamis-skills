---
name: expo-architecture
description: "Use for the structural decisions in an Expo project: aligning the SDK and native package set, designing the Expo Router route tree, expressing native intent through app config and config plugins, resolving Metro and TypeScript in a monorepo, and planning a staged SDK upgrade. It prevents works-in-Expo-Go failures, generated-native drift and duplicate React copies; it does not own styling, data fetching or store release."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: expo
  category: mobile-desktop
  kind: capability
---

# Expo architecture

## Purpose and activation

Own the shape of an Expo application: which SDK and package versions belong together, how the route tree is expressed, how app config and config plugins produce the native project, how a workspace resolves modules, and how an upgrade proceeds without mixing incompatible pieces. This is the capability that answers "why does this work in Expo Go but not in a build?" and "why did the native folder change itself?".

The outcome is a reproducible project structure: an aligned dependency set, an explicit route topology, native intent captured in config, a workspace that resolves one copy of each native package, and a verified upgrade path with rollback.

Activate when:

- upgrading the Expo SDK or React Native and several native dependencies are involved;
- a config plugin change disappears after prebuild, or two plugins conflict;
- `app.config.*` must support staging and production variants;
- Metro resolves duplicate React or cannot find a workspace package;
- adding a library that requires native code changes the build model;
- the route tree, protected group, modal, deep-link mapping or typed routes need design;
- deciding between managed/CNG and committed native folders.

Deactivate when the task is a screen, a data call or an EAS credential problem; those belong to siblings.

## When not to use

- Button color, dark-mode flash, NativeWind classes or list rendering: use `expo-frontend`.
- Fetching, caching, retries, auth tokens or offline behavior: use `expo-networking`.
- Implementing a native module, permission, notification or deep-link handler: use `expo-native`.
- EAS profiles, signing credentials, store submission or OTA promotion: use `expo-deployment`.
- Device/E2E test design or upgrade test matrices: use `expo-testing`.
- A bare React Native app with no Expo config: use `react-native` (planned).
- General monorepo mechanics unrelated to Expo: use `monorepo` or `monorepo-workspaces`.
- Product information architecture or visual design: use `ui-ux-design` (planned) or `mobile-ux` (planned).

## Project discovery

Establish the topology before changing it. Record evidence, not assumptions.

| Area | Evidence to collect |
|---|---|
| SDK and runtime | Resolved `expo`, `react-native`, `react`, `expo-router` and Metro versions from the lockfile; `npx expo --version`; stable, beta or canary. |
| Native ownership | Whether `ios/` and `android/` exist, are committed and are gitignored; whether prebuild/CNG is the source of truth; any manual native edits. |
| Config | `app.json` or `app.config.*`; `plugins` order; `scheme`; bundle/package identifiers; `extra`; `runtimeVersion`; `experiments`. |
| Routes | `app/` or `src/app/`; layouts, groups, dynamic and catch-all segments, `+not-found`, typed routes, protected routes, modal presentation. |
| Dependencies | Expo SDK packages, third-party native libraries, config plugins, peer ranges, patches, duplicate packages. |
| Workspace | Package manager, workspace globs, `nodeLinker`, hoisting, `metro.config.*`, `tsconfig` paths, EAS project root. |
| Environment | How dev/staging/prod API hosts, identifiers, schemes and EAS profiles are selected; where secrets live. |
| Checks | Exact install, doctor, config, type-check, export and native-build commands; current baseline results. |
| Acceptance | The flow that must work, in which mode and on which platform, and the artifact that proves it. |

If native ownership or the resolved SDK is unknown, stop. A structural change made on a guessed baseline is not reviewable.

## Workflow

1. **Establish the current topology.** Read the manifests, lockfile, app config, `eas.json`, workspace files, Metro and TypeScript configs. Record SDK and React Native versions and whether native folders are owned.
2. **Define the compatibility target.** Choose the SDK and the package set it expects. List every native dependency and config plugin, and check each against the target before editing.
3. **Change one structural axis at a time.** SDK upgrade, Router migration, config-plugin change or workspace move. Do not combine an SDK bump with a Router rewrite unless the project cannot avoid it.
4. **Express native intent in config.** Add or adjust config plugins with idempotent changes. Inspect `npx expo config --type introspect` and a clean prebuild diff. Do not hand-edit generated files unless the project deliberately owns them.
5. **Resolve the workspace at the root.** Align React and React Native versions across packages, fix Metro/TypeScript resolution centrally, and verify a clean install from the lockfile. Never copy `node_modules` as a fix.
6. **Verify routes and types.** Inspect the route manifest and typed-route output, exercise deep links and protected navigation, and confirm not-found and error paths.
7. **Build and smoke a development client.** Regenerate native projects, build a development client and test the critical native and navigation flows on a device. A type-check alone is not upgrade evidence.
8. **Plan rollback.** Keep the previous SDK/native configuration recoverable. State whether the change requires a new binary or can ship as JavaScript. A shipped binary cannot be downgraded.
9. **Report.** Include SDK target, changed config/plugins, generated diff summary, workspace evidence, build/device results and any library left incompatible.

### Structural decision points

| Decision | Prefer | Avoid |
|---|---|---|
| Native ownership | One source of truth: CNG config or committed native projects | Editing generated folders while also running prebuild |
| Route topology | File structure that mirrors product areas; groups for auth and shells | A catch-all that shadows specific routes |
| Protected routes | Client guard for navigation plus server authorization for data | Treating a route guard as security |
| Config variants | Dynamic config with explicit environment mapping | Copying identifiers or hosts by hand per build |
| Dependency versions | Expo-recommended versions via `npx expo install` | Upgrading a native library to "latest" independently |
| Workspace resolution | Hoisted or isolated strategy chosen once; one React/RN copy | Per-app workarounds that hide duplicates |

## Correctness, security and operations

**Correctness.** The SDK, React Native, React and native packages form one compatibility set. `npx expo install --check` reports drift and `npx expo-doctor` diagnoses project health. A clean prebuild must be reproducible: running it twice must not duplicate permissions or entitlements. A route tree must have no ambiguous matches, and typed routes must agree with the files.

**Security and privacy.** `extra`, `EXPO_PUBLIC_*` and `Constants.expoConfig` are visible in the client. Keep API secrets and signing material out of app config. Permissions and entitlements declared in config must match actual use; a config plugin that adds a permission also creates a store-declaration obligation. Protected routes are not authorization; the server enforces access.

**Performance and maintainability.** Keep the dependency graph small and deduplicated. Duplicate React breaks hooks; duplicate native modules can break the build. Prefer a shared workspace package over copied source. Use config plugins rather than long-lived patches where the plugin API supports the change.

**Operations.** Record which profile, channel, runtime version and native configuration a binary represents. An upgrade that changes native code requires a new binary and a runtime-version decision. Keep the previous configuration recoverable and name who can roll back.

Version-dependent advice: SDK 58 pairs with React Native 0.88 and React 19.3.0; the route and config APIs in this skill depend on the installed `expo-router` and SDK. Verify the resolved versions before naming a convention.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Mixed SDK versions | Align the whole set with `npx expo install --fix`; do not cherry-pick versions. Re-run doctor and rebuild. |
| Blind dependency upgrade | Revert to the Expo-recommended version and check the library against the installed React Native version. |
| Generated-folder edits | Move the change into app config or a config plugin, or adopt deliberate native ownership and stop running destructive prebuild. |
| Non-idempotent plugin | Run prebuild twice; if output differs, make the mod conditional or idempotent before shipping. |
| Plugin ordering conflict | Inspect the resolved config, define explicit order, and test a clean prebuild. |
| Duplicate React/React Native | Use the package manager's `why` output, align versions, add a resolution only as a last resort, and verify a clean install. |
| Metro workspace resolution | Fix `watchFolders`/`nodeModulesPaths` or the SDK's automatic monorepo handling; do not copy dependencies into the app. |
| Runtime-version drift | Treat native/config changes as a new runtime and binary; test updates on the actual binary. |
| Secret in public config | Remove, rotate, move the call server-side, and verify the public config output. |
| Route collision or swallowed deep link | Inspect the route manifest, reorder or rename routes, and test cold-start links on device. |
| Upgrade appears green but native build fails | Re-run the development-build smoke; type-check is not build or runtime evidence. |
| Unverified structural claim | Report what was checked and what was not; do not present a conditional design as validated. |

## Verification and completion criteria

Run the project's own commands and record exact output:

```bash
npx expo install --check
npx expo-doctor
npx expo config --type public
npx expo config --type introspect
npx expo export --platform all
npx tsc --noEmit
```

Add structural evidence: a clean `npx expo prebuild --clean` diff, a second prebuild with no change, the route manifest/typed routes, the package-manager `why` output for React and React Native, a clean install from the lockfile, and a development-client smoke on a device.

Complete when:

- the SDK, React Native, Router and package set are recorded and aligned;
- native ownership is explicit and a clean prebuild is reproducible;
- config plugins are ordered and idempotent, with resolved-config evidence;
- the route tree has no ambiguous matches and deep links are tested;
- one copy of React and React Native resolves across the workspace;
- a development build runs the critical flow on a device;
- the change is classified as JavaScript-only or binary-requiring;
- rollback and unverified items are stated;
- production signing, submission and OTA promotion remain owner actions.

## Related first-party skills

- `expo` — parent family and mode selection.
- `react-native` (planned) — runtime/component context; the SDK pins its version.
- `expo-native` — development builds, custom modules, permissions and linking implementation.
- `expo-deployment` — profiles, runtime versions, credentials and submission.
- `expo-testing` — upgrade and device verification.
- `expo-frontend` — UI that consumes Router layouts and theme providers.
- `expo-networking` — data boundaries that route loaders and screens depend on.
- `typescript` — typed routes, config and workspace path configuration.
- `monorepo`, `monorepo-workspaces`, `monorepo-builds` — general workspace mechanics.
- `testing` — test strategy beyond the upgrade smoke.
- `security-secrets` — public-config and secret-handling review.

Load architecture plus the child that executes the change (native, deployment or testing). Do not load all Expo capabilities for an SDK bump.

## External recommendations

None. No external skill is recommended for Expo architecture; the official Expo SDK, Router, config-plugin and monorepo documentation is the authority. Apply this skill and record any gap rather than importing an unbundled recommendation.

## Sources

- Expo, *Expo SDK reference* (v58.0.0, modified 2026-09-17): SDK/React Native/React pairing and platform floors. Accessed 2026-12-08.
- Expo, *Expo CLI* (modified 2026-12-01): install/check/fix, prebuild, config and export behavior. Accessed 2026-12-08.
- Expo, *Introduction to config plugins* (modified 2026-09-17): plugin/mod/prebuild model. Accessed 2026-12-08.
- Expo, *Configure with app config* (modified 2026-12-07): static/dynamic resolution and public fields. Accessed 2026-12-08.
- Expo, *Introduction to Expo Router* (modified 2026-11-17): file-based routes, typed routes and deep links. Accessed 2026-12-08.
- Expo, *Authentication in Expo Router* (modified 2026-09-14): protected routes and splash gating. Accessed 2026-12-08.
- Expo, *Work with monorepos* (modified 2026-11-17): automatic Metro monorepo support, isolated dependencies, duplicate native packages. Accessed 2026-12-08.
- Expo, *Runtime versions and updates* (modified 2026-11-02): compatibility contract for native changes. Accessed 2026-12-08.
- The project's lockfile and resolved config are authoritative for what applies.

## Reference map

| File | Load when |
|---|---|
| [SDK upgrade](references/sdk-upgrade.md) | Planning and executing an SDK/React Native upgrade with native dependencies |
| [Router and config](references/router-and-config.md) | Designing the route tree, app config variants and config-plugin order |
| [Monorepo resolution](references/monorepo-resolution.md) | Diagnosing duplicate React, Metro resolution or EAS project-root problems |
| [Failure modes](references/failure-modes.md) | A prebuild, dependency, route or upgrade symptom needs a cause and recovery path |
| [Sources](references/sources.md) | Verifying the Expo page, version and date behind a structural claim |
