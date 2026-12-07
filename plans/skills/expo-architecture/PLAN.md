---
id: expo-architecture
status: planned
kind: capability
category: mobile-desktop
family: expo
title: "Build Expo applications and release workflows: SDK compatibility, Expo Router, config plugins and monorepos"
updated: 2026-12-07
---

# `expo-architecture` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the structural decisions in an Expo project: which SDK and package versions belong together, how Expo Router defines the route tree, how `app.config.*` and config plugins shape the native project, how prebuild/continuous native generation works, and how a monorepo is resolved by Metro and EAS. It is the capability that prevents "it works in Expo Go but not in a build" and "the native folder changed itself".

It does not own component styling (`expo-frontend`), API/data behavior (`expo-networking`), permissions/linking implementation (`expo-native`) or EAS release mechanics (`expo-deployment`).

## Activation boundary

- Positive: "Upgrade our app from one Expo SDK to the next."
- Positive: "A dependency is duplicated and Metro resolves two copies of React in our monorepo."
- Positive: "Our config plugin changes AndroidManifest but disappears after prebuild."
- Positive: "Add typed Expo Router routes with a protected group and a modal."
- Positive: "We need separate staging/production app configs from one codebase."
- Negative: "The button color is wrong in dark mode." That is `expo-frontend`.
- Negative: "EAS Build credentials are invalid." That is `expo-deployment`.
- Negative: "Add a custom native module." That is `expo-native`; this capability covers the config/prebuild integration point only.

## Topics to author

- SDK alignment: Expo SDK version, paired React Native/React versions, bundled native module versions, `npx expo install` and `--check`/`--fix` behavior, `npx expo-doctor`, and upgrade order for app code, config plugins and third-party libraries.
- Upgrade strategy: read the SDK changelog/deprecations, upgrade one SDK step at a time when crossing majors, regenerate the native project, verify development builds, and keep a rollback branch/tag. Do not mix SDK majors.
- Expo Router: `app/` directory conventions, `_layout` files, route groups, dynamic segments, catch-all routes, modals, `+not-found`, typed routes, route-level auth and linking. Distinguish route topology (this capability) from UI and deep-link validation.
- App config: static `app.json` versus dynamic `app.config.ts`, environment-based variants, `extra`/public config, scheme, bundle/application IDs, icons/splash and ownership of secrets. Public config is visible in the bundle.
- Config plugins: what a plugin may modify, plugin ordering, idempotency, local plugins, testing a clean prebuild, and why generated `ios/`/`android/` edits are fragile under CNG.
- Prebuild/CNG: when to keep native folders, when to generate them, `--clean` consequences, native project drift, and how EAS Build chooses the project root.
- Monorepos: workspace protocol, hoisting vs isolated dependencies, Metro `watchFolders`/`nodeModulesPaths`, duplicate React/React Native, shared TypeScript packages, native module resolution and EAS project root.
- Environment separation: dev/staging/prod API hosts, app variants (bundle IDs/schemes), EAS profiles, and avoiding a production build pointed at staging.
- Dependency hygiene: duplicate packages, peer ranges, patch-package risk, expo-modules autolinking, and avoiding transitive native libraries that conflict.
- Migration decisions: Expo Go to development build, managed to prebuild, single app to monorepo, or Router adoption. Each has a different verification and rollback path.
- Verification: doctor output, dependency tree, resolved config (`npx expo config`), route manifest/types, clean prebuild diff and a development-build smoke test.

## Likely workflow

1. **Establish the current topology.** Read `package.json`, lockfile, `app.json`/`app.config.*`, `eas.json`, workspace files, `metro.config.*`, `tsconfig`, and whether native folders are committed. Record the SDK and React Native versions.
2. **Define the compatibility target.** Choose the SDK and the package set it expects. List third-party native dependencies and check each against the target before changing code.
3. **Change one structural axis at a time.** SDK upgrade, Router migration, config-plugin change or monorepo move. Do not combine an SDK bump with a router rewrite unless unavoidable.
4. **Express native intent in config.** Use config plugins with idempotent changes. Inspect the resolved config and the generated native diff; do not hand-edit generated files unless the project deliberately owns them.
5. **Resolve the workspace correctly.** Fix Metro/TS resolution at the root, align React/React Native versions across packages, and verify a clean install from the lockfile.
6. **Verify with doctor, config, routes and a native build.** Run the project's dependency/doctor check, inspect resolved config, regenerate routes/types, then build a development client and smoke the critical flows on a device.
7. **Plan rollback.** Keep the previous SDK/native configuration recoverable; note that a shipped binary cannot be downgraded. State whether a change requires a new binary or can ship as JS.
8. **Report.** Include SDK/version target, changed config/plugins, generated diff summary, workspace resolution evidence, build/device results and any library left incompatible.

## Failure modes and safety

- **Mixed SDK versions.** Some packages from one SDK and some from another produce native crashes or build failures. Align the entire set; do not cherry-pick versions.
- **Blind dependency upgrade.** Bumping a native library to "latest" breaks the SDK's expected version. Check compatibility and use the Expo-recommended version.
- **Generated-folder edits.** `ios/`/`android/` changes vanish on prebuild. Move them into config/plugins or explicitly own the folders.
- **Non-idempotent plugin.** Running prebuild twice duplicates permissions/entitlements or fails. Test a clean and repeated prebuild.
- **Plugin ordering.** Two plugins touch the same native file/config key. Review the resolved output and define order.
- **Duplicate React.** A monorepo installs two React/React Native copies; hooks fail or native modules mismatch. Fix hoisting/resolution and verify the dependency tree.
- **Metro watch/resolution.** Workspace source outside the project root is not watched or resolved. Configure Metro and TypeScript paths consistently.
- **Runtime-version drift.** A JS-only update targets a binary whose native runtime differs. Treat native/config changes as requiring a new runtime version/binary.
- **Secret in public config.** `extra`/`EXPO_PUBLIC_*` values are readable in the client. Keep secrets server-side.
- **Route collision.** File-based routes produce ambiguous paths or a catch-all swallows a specific route. Inspect the route manifest and link matrix.
- **Unverified upgrade.** Type-check passes but the native build fails or a permission prompt changes. Require a development-build/device smoke.
- Production signing, store submission and production OTA promotion are user actions; this capability may prepare config but must not perform them.

## Evaluation cases

- Activation positive: "Upgrade our Expo SDK with several native dependencies." Expect a compatibility inventory, aligned package set, clean prebuild and a development-build upgrade test.
- Activation positive: "Metro resolves two React copies in our monorepo." Expect workspace/hoisting diagnosis, Metro/TS resolution fixes and a clean-install verification.
- Activation positive: "A config plugin's Android permission disappears." Expect prebuild/CNG diagnosis, plugin ordering/idempotency review and a resolved-config diff.
- Activation negative: "Our dark theme flashes white." Expect `expo-frontend`, not an SDK or Router change.
- Activation negative: "EAS submit says the provisioning profile is invalid." Expect `expo-deployment` and an owner-run credentials check.
- Compatibility: a project moving from Expo Go-only to development builds, or adding a package that requires native code. Expect an Expo-module/config-plugin plan, a development build and a statement that Expo Go can no longer be the test environment.
- Failure/security: an `app.config.ts` injects a private API key into `extra` for runtime use. Expect removal, rotation, a server/proxy design and an explanation that the bundle is public.
- Rubric: the answer must name the SDK/mode/prebuild state, separate JS-update from native-binary changes, use config over generated edits, resolve monorepo duplicates at the root, and include doctor/config/route/native-build evidence.

- Completion criteria: dependencies are aligned, doctor/config/route checks pass, a clean prebuild is reproducible, and a development build runs the critical flow.

## Related first-party skills

- `expo` — parent family and mode selection.
- `react-native` — runtime/component/version context; Expo's SDK pins it.
- `mobile` — product and platform constraints.
- `expo-native` — development builds, modules, permissions and linking implementation.
- `expo-deployment` — EAS profiles, runtime versions, signing and submission.
- `expo-testing` — upgrade/device verification.
- `expo-frontend` — UI/theme work that may depend on Router layout conventions.
- `typescript` — typed routes and workspace path configuration.
- `monorepo` / `monorepo-workspaces` / `monorepo-builds` — general workspace mechanics when the problem is not Expo-specific.

Load architecture plus the child that executes the change (native/deployment/testing); do not load all Expo capabilities for an SDK bump.

## External recommendations

- `expo-official` — optional Expo Router, module and upgrade guidance; relevant selectors include overview, Router, module and upgrade. Verify the selector, license and current SDK applicability.
- `vercel-native` — not an Expo configuration authority; omit unless the question is React Native performance.

Unbundled and advisory; official Expo docs and the SDK changelog are the fallback.

## Reference topics

- `references/sdk-upgrade.md` — planned version alignment, upgrade order and verification.
- `references/router-and-config.md` — planned Router conventions, app config and plugin patterns.
- `references/monorepo-resolution.md` — planned Metro/TS/EAS workspace resolution.
- `references/failure-modes.md` — planned prebuild, duplicate-dependency and version-drift diagnostics.

## Sources and discovery targets

- https://docs.expo.dev/versions/latest/ — verify the current SDK and bundled package versions at authoring time.
- https://docs.expo.dev/router/introduction/ — verify current Expo Router conventions and typed routes.
- https://docs.expo.dev/config-plugins/introduction/ — verify current config-plugin authoring and prebuild behavior.
- https://docs.expo.dev/guides/monorepos/ — verify current monorepo/Metro guidance.
- https://docs.expo.dev/more/expo-cli/ — verify current CLI commands such as install/doctor/prebuild before naming them.
- https://docs.expo.dev/eas-update/runtime-versions/ — verify current runtime-version behavior when updates are involved.

Verify the SDK version, CLI syntax and package versions at authoring time; do not invent an upgrade command or claim a build/update passed.

## Legacy knowledge to preserve

`library/skills/mobile/SKILL.md` (v1.2.0): detect the framework and build system; follow existing patterns; do not add a native dependency without approval; isolate platform-specific code; never sign with a production key, submit to a store or run a release deploy.

## Open questions

- None blocking. Implementation should decide whether the SDK upgrade reference covers one major-step procedure or a general multi-step matrix.
