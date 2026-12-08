# Project discovery for Android

Discovery is the difference between Android advice that works and advice that
compiles in your head only. Read files; do not trust memory of "the latest".

## 1. Build inputs

Open, in this order:

1. `gradle/wrapper/gradle-wrapper.properties` — the Gradle version actually used.
2. `settings.gradle(.kts)` — included modules, plugin management, repositories.
3. `build.gradle(.kts)` at the root and in `app/` — plugin versions and `android {}`.
4. `gradle/libs.versions.toml` if present — the real versions of AGP, Kotlin,
   Compose BOM, AndroidX, Hilt/Koin, coroutines, Retrofit/OkHttp.
5. `gradle.properties` — AndroidX flags, JVM args, R8 settings, configuration cache.
6. `local.properties` or CI environment for the SDK path and JDK (never commit it).

Record a compact baseline:

```
Gradle:        <wrapper version>
AGP:           <plugin version>
Kotlin:        <plugin + stdlib>
Compose BOM:   <version or none>
compileSdk:    <n>
targetSdk:     <n>
minSdk:        <n>
JDK:           <n>
UI toolkit:    Compose | Views | mixed
```

Version anchors verified 2026-12-08 (re-verify, do not assume):

- Android 17 is API level 37 (Android 16 is 36, Android 15 is 35).
- AGP 9.5.3 is the latest stable; AGP 9.5 requires Gradle 9.6.0, JDK 17,
  SDK Build Tools 36.0.0 and supports up to API 37.
- Kotlin 2.5.0 was released 2026-12-02; 2.4.21 is the previous line.
- Compose BOM 2026.11.01 maps to Compose 1.13.x and Material3 1.5.0; it requires
  Kotlin 2.2+ and `compileSdk 37.1`.

These are orientation points. The project values win.

## 2. SDK-level semantics

- `compileSdk` is the API surface the code compiles against. It must be at least
  as high as the requirements of every AndroidX library in use.
- `targetSdk` opts the app into behavior changes at runtime. It must never exceed
  `compileSdk`.
- `minSdk` is the oldest device that can install the app. It decides which
  compatibility paths and `Build.VERSION.SDK_INT` guards are needed.
- A manifest `<uses-sdk>` can override Gradle values. Check for it; remove it if it
  silently disagrees with the build files.

Play requirements at check time are policy, not build mechanics: new apps and
updates need API 36+ (as of 2026-12-08), API 37 from 2027-08-31, and existing
apps need API 35+ to remain available to new users. Verify the live page.

## 3. UI toolkit

Compose evidence: `buildFeatures { compose = true }`, Compose BOM, `@Composable`
functions, `setContent {}`, Material3 imports.

Views evidence: XML under `res/layout/`, `findViewById` or View Binding,
Fragments, `RecyclerView`, `AppCompat` themes.

Mixed evidence: `ComposeView`, `AndroidView`, `rememberComposeView`, Compose in a
Fragment, or a `NavHost` alongside Fragment transactions. Mixed projects are
normal; the question is per screen which toolkit owns state.

## 4. Library inventory that changes advice

| Library | Why it matters |
|---|---|
| Lifecycle / ViewModel / `lifecycle-runtime-compose` | State holder and `collectAsStateWithLifecycle` behavior |
| Navigation 2 (`androidx.navigation`) vs Navigation 3 (`androidx.navigation3`) | Different back-stack ownership and API |
| Room / Room3 / SQLDelight | Persistence and schema migration risk |
| WorkManager | Deferrable guaranteed background work |
| DataStore / SharedPreferences | Preferences and small state |
| Retrofit / OkHttp / Ktor client | Networking, interceptors, certificate handling |
| Hilt / Koin / manual DI | Composition root and test seams |
| kotlinx.coroutines / Flow / `StateFlow` | Concurrency and state modeling |
| Compose Material 3 / Material 2 | Component APIs and theming (Material 2 is deprecated) |
| Firebase / Play services / third-party SDKs | Manifest merging, permissions, size, privacy |

## 5. Environment and acceptance

- Is a device or emulator available? Which API level?
- Do instrumentation tests exist, or only unit/Robolectric tests?
- Is the baseline build green? Capture it before changing anything.
- What is the acceptance behavior, and on which API levels must it hold?
- Are there product flavors or a variant that is the real target?

If the SDK, AGP or UI toolkit cannot be established, stop and ask for the build
files rather than guessing.
