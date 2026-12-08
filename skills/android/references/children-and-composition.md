# Android children and composition

The Android family has four independently selectable children. The family entry
point selects; it does not implement. This file is the decision table with the
reasoning behind it.

## Decision table

| Symptom or goal | Choose | Why |
|---|---|---|
| "This screen looks wrong / recomposes constantly / is inaccessible" | `android-ui` | UI toolkit, state hoisting, semantics and adaptive layout are its scope |
| "Our state is everywhere / ViewModel outlives the screen / DI is a mess" | `android-architecture` | Lifecycle, state holders, modules, repositories and testability |
| "We need camera permission / background sync / a deep link / storage" | `android-platform` | Manifest, runtime permissions, WorkManager, notifications, intents, DataStore |
| "The AAB won't upload / versionCode / signing / staged rollout" | `android-release` | Variants, signing, artifact format and Play Console operations |
| "It's a product question across iOS and Android" | `mobile` (+ child) | Cross-platform method, not Android API detail |
| "It's a language or coroutine semantics question" | `kotlin` / `kotlin-coroutines` | Not Android lifecycle or platform |
| "It's a general a11y or navigation-IA question" | `frontend-accessibility` / `frontend-navigation` | Concept-level method; Android APIs stay in `android-ui` |

## Rules

1. Pick one owner. If two seem to apply, split the task into two stated
   outcomes and do them in order; do not load both and blur them.
2. The family may stay loaded for orientation, but the child does the work.
3. A capability does not require its family. `android-platform` is usable
   alone when the task is a runtime permission.
4. Do not load all children. The composition model treats `related` as
   advisory, never transitive.
5. Cross-domain skills are added only for a concern the task has. A Compose
   screen does not need `android-release`; a signing question does not need
   `android-ui`.

## Handing off

When you select a child, pass the discovered baseline: SDK levels, Kotlin,
Compose BOM or Views, AGP/Gradle, modules, and the acceptance behavior. The
child should not have to rediscover what you already read.

## Common misroutes

- A crash in a background worker routed to `android-ui` because it shows a
  notification. The owner is `android-platform`; the notification UI is a small
  part.
- A recomposition problem routed to `android-architecture`. If state is hoisted
  correctly but the UI recomposes, the owner is `android-ui`; if the state model
  is wrong, it is `android-architecture`.
- A Gradle failure routed to `android-release` when it is a source/compile
  error. Fix the build first; release owns packaging and distribution.
- A "permission denied" from a Play review routed to `android-platform` when it
  is a policy declaration issue. Both may be needed; start with the platform
  behavior, then the release declaration.
