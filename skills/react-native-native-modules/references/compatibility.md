# Compatibility matrix for native modules

## When to load this reference

Load when a native dependency must survive a React Native, OS, Xcode, Kotlin, Gradle or library upgrade, or when deciding whether a module supports the New Architecture.

## Dimensions to record

| Dimension | Source | Constraint |
|---|---|---|
| React Native | lockfile | Spec/codegen API, architecture defaults |
| React | lockfile | Paired with React Native |
| New Architecture | `gradle.properties`, `Podfile`, runtime | TurboModule vs legacy, interop need |
| iOS deployment target | `Podfile`, Xcode project | Pod and Swift API floors |
| Xcode / iOS SDK | CI image, local | Compilation and Swift concurrency |
| Android `compileSdk`/`targetSdk`/`minSdk` | Gradle files | Platform behavior and store policy |
| Kotlin / AGP / Gradle | version catalog, wrapper | Module compilation |
| JDK | Gradle config | Build tool requirement |
| Library version | lockfile | Peer ranges, known bugs |
| ABIs | `abiFilters`, packaged `.so` | Runtime `UnsatisfiedLinkError` |
| Device OS versions | test devices | Runtime permission and API behavior |

## Reading peer ranges

`peerDependencies` are a compatibility claim, not a guarantee. Check:

- the exact range, not just a warning at install;
- whether the library supports the current New Architecture;
- open issues for the React Native version;
- whether it bundles its own React Native copy (a red flag).

## New Architecture support

Classify each native dependency:

1. **Native support** - ships Fabric/TurboModule code.
2. **Interop only** - works through the interop layer, with caveats.
3. **Unsupported** - crashes or fails to build; replace or fork.
4. **Unknown** - must be tested, not assumed.

## ABI and 16 KB page-size concerns

Google Play requirements change over time. Check current Play policy for target SDK and page size. Confirm every packaged `.so` supports the required ABIs and alignment; a single non-compliant dependency blocks release. Use the APK/AAB analyzer rather than guessing.

## Upgrade hazards

- A patch upgrade of a native SDK can change its transitive Gradle dependencies.
- Two libraries bundling the same SDK produce duplicate classes.
- A library that compiled under the legacy bridge may crash under Fabric.
- Minification can strip reflection-loaded classes; keep rules are the library's responsibility and must be tested.
- Expo prebuild regenerates native folders; manual patches vanish.

## Compatibility record template

```text
React Native:      x.y.z
React:             x.y.z
Architecture:      New (Fabric/TurboModules) / Legacy / bridgeless
iOS target:        x.y   Xcode: x.y
Android:           compile x / target y / min z   Kotlin x   Gradle x
Library:           name x.y.z   peer range ...   New Arch: yes/interop/no
ABIs:              arm64-v8a, armeabi-v7a, x86_64
Tested devices:    model / OS version
Known gaps:        ...
```

Keep this record in the change report and re-check it on every upgrade.
