# App modules

## What a module is for

A Gradle module is a compile and boundary unit, not a folder. Split when a
boundary buys something measurable:

- independent compilation and parallel build time;
- enforced dependency direction;
- a reusable feature or design system;
- isolation of a heavy dependency (maps, camera, ML) so the rest stays light;
- separate test or release configuration.

Do not split just to mirror layers. A `:domain` module with no dependency rule
is a rename, not an architecture.

## A rule that scales

Dependencies point inward and downward:

```
:app  ->  :feature:*  ->  :core:domain
                  \->  :core:data  ->  :core:network, :core:database
                  \->  :core:designsystem
:core:*  -/->  :feature:*      (never)
:core:model  <- everyone
```

- `:app` is the composition root: navigation host, DI aggregation, global
  configuration. Keep business logic out.
- `:feature:<name>` owns a screen (or a small flow): Compose UI, ViewModel, its
  own DI module. It may depend on core, never on another feature.
- `:core:domain` holds models and use-case contracts when the project needs them.
- `:core:data` implements repositories over network and database.
- `:core:designsystem` holds theme, tokens and shared components.
- `:core:common` holds dispatchers, result types and small utilities.

If a feature needs another feature, extract the shared part into core instead of
adding a feature-to-feature edge.

## API versus implementation

`implementation` hides a dependency from consumers; `api` leaks its types.
Default to `implementation`. Use `api` only when a type from the dependency
appears in the module's public signature.

## Convention plugins

`build-logic/` (often an included build) centralizes Android config:

```
build-logic/convention/src/main/kotlin/
  AndroidApplicationConventionPlugin.kt
  AndroidLibraryConventionPlugin.kt
  AndroidComposeConventionPlugin.kt
```

Read them before editing a module. A one-line change in a convention plugin can
affect every module, so treat it as a shared resource and state its blast radius.

## Dynamic features

Play Feature Delivery modules are optional. They add real complexity
(manifest merging, conditional install, Navigation 3 dynamic-feature support).
Use them only when install size is the actual constraint, not by default.

## Reading an existing graph

1. `settings.gradle(.kts)` lists modules.
2. Each module's dependencies show edges.
3. `./gradlew projects` and `./gradlew :app:dependencies` show the resolved graph.
4. Look for cycles, duplicated libraries at different versions, and feature
   modules depending on each other.

Report the graph you found, the rule you propose, and the minimal moves to get
there; do not propose a 12-module rewrite for a small app.
