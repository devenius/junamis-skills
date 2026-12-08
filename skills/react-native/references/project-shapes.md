# React Native project shapes

## When to load this reference

Load when the same code could live in a bare React Native app, an Expo managed app, or an Expo prebuild/continuous-native-generation (CNG) project, and the choice changes where a change belongs, how it upgrades, or what CI must build.

## Why the shape matters

Components and hooks are shared across shapes, but native project ownership is not. In one shape `ios/` and `android/` are source; in another they are generated output. Editing the wrong one produces a fix that disappears on the next prebuild, or a config change that never reaches the binary.

## Detecting the shape

Collect these facts before deciding:

| Signal | Bare React Native | Expo managed | Expo prebuild / CNG |
|---|---|---|---|
| `expo` dependency | Absent or added later | Present | Present |
| `ios/` / `android/` | Committed, hand-owned | Absent | Present but regenerated; may be gitignored |
| App config | Native project files | `app.json` / `app.config.*` | `app.json` / `app.config.*` plus config plugins |
| Dev runtime | Dev build from CLI | Expo Go or development build | Development build |
| Native edits | Direct | Not possible | Via config plugins or deliberate native ownership |
| Upgrade path | React Native upgrade helper + manual native diffs | `npx expo install` aligns the SDK package set | SDK alignment, then regenerated native projects |

The presence of `expo-dev-client`, `eas.json`, a `plugins` array and a committed `ios/` directory together usually mean CNG with an owned or partially owned native tree. Read `.gitignore` and `npx expo config --type introspect` to confirm what is generated.

## Consequences by shape

### Bare React Native

- Native files are source of truth: review diffs like application code.
- Pods and Gradle are managed locally (`bundle exec pod install`, Gradle sync).
- Upgrades compare against the React Native upgrade helper and must reconcile every native diff.
- CI needs both platform toolchains or a matrix that builds each.

### Expo managed

- You cannot add arbitrary native code without leaving Expo Go for a development build, or applying a config plugin with prebuild.
- Expo Go is not evidence for custom modules, permissions, push or release config.
- SDK alignment is the compatibility contract; do not cherry-pick native package versions.

### Expo prebuild / CNG

- `ios/` and `android/` are generated output. Durable native intent belongs in `app.config.*` or a config plugin, and must survive a clean prebuild.
- Use `npx expo prebuild --clean` to test that regeneration is idempotent.
- If the team deliberately owns the native folders, say so explicitly and keep edits consistent with that decision.
- Config-plugin order matters when two plugins touch the same entitlement, manifest entry or permission.

## Monorepos

- Confirm the workspace root, hoisting policy and Metro `watchFolders`/`resolver.nodeModulesPaths`.
- Duplicate React or React Native copies break hooks and native builds; fix resolution at the root, not by copying `node_modules`.
- Run commands from the app package, not only the repo root, and record which one CI uses.

## Decision guide

1. If `ios/`/`android/` are generated, never hand-edit them for a durable change.
2. If the project runs in Expo Go, a native requirement forces a development build.
3. If native folders are committed and hand-owned, treat them as source and review them.
4. If the shape is mixed or unclear, stop and report the ambiguity instead of guessing.

## Cautions

Expo changes SDK and prebuild behavior between releases (three SDKs per year). React Native changes template layout between majors. Re-read the current docs; the table above is a discovery aid, not a version guarantee.
