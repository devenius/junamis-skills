# Android app structure

## Module graph

A healthy multi-module Android app separates responsibilities rather than
layers only:

```
:app                     composition root, navigation host, DI wiring
:feature:<name>          screen-level UI + ViewModel per feature
:core:model              plain Kotlin models
:core:data               repositories, data sources, mappers
:core:network            Retrofit/OkHttp or Ktor client
:core:database           Room entities, DAOs, migrations
:core:designsystem       theme, components, tokens
:core:common             dispatchers, result types, utilities
```

Read `settings.gradle(.kts)` to see which of these actually exist. Do not impose a
graph the project does not use. Convention plugins in `build-logic/` often hold the
real Android config; read them before editing module files.

Good boundaries have a direction: features depend on core, never the reverse.
`api` vs `implementation` in a module's dependencies leaks or hides types; a
`api` dependency is part of the module's public surface.

## Source sets

- `src/main` ships to users.
- `src/debug`, `src/release` and flavor source sets override per variant.
- `src/test` is JVM unit tests; `src/androidTest` is instrumentation tests.
- BuildConfig and resources can differ per variant; a bug that only appears in
  `release` often comes from minification, a different base URL or a missing
  resource.

## Manifest and components

The merged manifest is the truth. Inspect
`app/build/intermediates/merged_manifests/<variant>/AndroidManifest.xml` or run
`./gradlew :app:processDebugMainManifest`.

Each component has a job:

- `Activity` is an entry point or a host for a UI tree; keep it thin.
- `Fragment` is a lifecycle-aware view container in View-based apps.
- `Service` is long-running work without UI; foreground services need a type and
  notification in modern Android.
- `BroadcastReceiver` is a short event handler; most work should hand off.
- `ContentProvider` exposes structured data across processes; most apps only see
  libraries' providers.

Every component with an intent filter must declare `android:exported`
explicitly on modern API levels. Decide intentionally whether it is public.

## Resources and configuration

- `res/values*/` for strings, colors, themes; `res/xml/` for backup rules,
  network security config and data extraction rules.
- Qualifiers (`-night`, `-land`, `-sw600dp`) express adaptive behavior; Compose
  apps still rely on them for manifest-level config.
- Keep user-visible strings out of code; localization and accessibility both
  depend on it.
- `android:localeConfig`, per-app languages and RTL matter for shipping apps.

## Gradle structure

- Use the version catalog for versions; avoid literal versions scattered in
  modules.
- `buildTypes` (debug/release) and `productFlavors` multiply into variants.
  Know which variant you are building.
- `debug` and `release` should differ only deliberately: debuggable, minify,
  signing, application ID suffix, base URL.
- R8/ProGuard rules are part of the app contract; keep them with the code that
  needs them and test release builds.

## What to report

After reading structure, state: modules that own the change, the source set,
the variant, the manifest components affected, and whether the change crosses a
module boundary. That is enough context to route the task to the right child.
