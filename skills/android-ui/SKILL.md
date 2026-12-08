---
name: android-ui
description: "Use for Android user-interface work in Jetpack Compose or existing Views: state hoisting, recomposition and stability, side effects, Material 3 theming and components, navigation (Navigation Compose or Navigation 3), adaptive layouts for phones, foldables and tablets, accessibility with semantics and TalkBack, and Compose/View interop. Owns the Android UI layer; defers state architecture to android-architecture and system integration to android-platform."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: android
  category: mobile-desktop
  kind: capability
---

# Android UI

## Purpose and activation

Android UI spans two toolkits that coexist for years: Jetpack Compose and the
View system (XML, `ViewGroup`, `RecyclerView`, Fragments). Compose is declarative:
the screen is a function of state, and recomposition re-runs functions whose
inputs changed. Views are imperative: you mutate a tree you hold. Interop is
normal, but each boundary needs one owner of state.

This skill produces a UI change that is accessible, adapts to window size, keeps
state owned in one place, and verifies behavior with tests rather than a
screenshot alone.

Activate when:

- a Compose screen recomposes too often, loses state, or shows the wrong content;
- state must be hoisted or a side effect (`LaunchedEffect`, `DisposableEffect`,
  `rememberCoroutineScope`, `snapshotFlow`) chosen;
- Material 3 theming, dynamic color, typography or components are involved;
- navigation structure (Navigation Compose, Navigation 3, deep links, back stack)
  is part of the task;
- the layout must adapt to phone, foldable, tablet or desktop window sizes;
- accessibility (content descriptions, semantics, TalkBack, touch targets,
  focus order) must be fixed;
- a View must be embedded in Compose or a Composable in a View/Fragment.

## When not to use

- ViewModel ownership, repositories, modules or DI: `android-architecture`.
- Permissions, notifications, background work, deep-link manifest entries:
  `android-platform`.
- Build variants, signing or Play release: `android-release`.
- General design-system, layout, navigation or a11y concepts independent of
  Android: `frontend`, `frontend-layout`, `frontend-components`,
  `frontend-accessibility`, `frontend-navigation`.
- Cross-platform UX strategy: `mobile-ux`; Kotlin language: `kotlin`,
  `kotlin-language`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Toolkit | Compose BOM, `buildFeatures.compose`, Material 2 vs 3, XML layouts, Fragments, View Binding |
| Compose compiler | Kotlin version and the Compose compiler plugin (bundled with Kotlin 2.x) |
| State | `remember`, `rememberSaveable`, `mutableStateOf`, `collectAsStateWithLifecycle`, ViewModel |
| Navigation | Navigation Compose version, Navigation 3 artifacts, `NavHost`, back stack, deep links |
| Layout | Window size classes, `WindowInsets`, `Scaffold`, `LazyColumn`, adaptive libraries |
| Theme | Material 3 `MaterialTheme`, dynamic color, typography, dark theme, edge-to-edge |
| Accessibility | `contentDescription`, `Modifier.semantics`, `mergeDescendants`, touch targets, TalkBack testing |
| Versions | Kotlin, Compose BOM, Material3, Navigation, Activity, Lifecycle, adaptive artifacts |
| Checks | Existing screenshot, UI and unit tests; lint; device/emulator API levels |
| Acceptance | The visible behavior at named window sizes and with TalkBack/font scale |

If the toolkit or BOM cannot be established, read the build files before giving API advice.

## Workflow

1. **State the outcome.** What the user sees and does, at which window sizes, and
   with which accessibility expectations.
2. **Baseline the screen.** Capture the current composable/layout tree, state
   owners and a before screenshot or test.
3. **Hoist state.** Decide the lowest common owner. UI-local state stays in
   `rememberSaveable`; business state comes from a ViewModel; do not mirror both.
4. **Model the UI state.** One immutable state type where practical; render
   explicitly for loading, empty, error and content.
5. **Choose components, theme and layout.** Material 3 components and tokens,
   window size classes rather than device-type checks, tested at compact, medium
   and expanded widths (and a fold posture if relevant).
6. **Handle effects deliberately.** Every `LaunchedEffect` has a key and a reason;
   prefer deriving state over launching a coroutine to set state.
7. **Make it accessible.** Semantics, labels, roles, focus order, 48dp targets,
   and support for font scale and TalkBack.
8. **Interop with one owner.** Decide whether Compose or the View owns the state
   at each boundary.
9. **Verify.** Run the Compose UI test, screenshot test, lint accessibility
   checks, and TalkBack on a device.
10. **Report.** What changed, evidence, untested configurations and risk.

## Compose mental model

Composition runs a function to describe UI. Recomposition re-runs functions whose
inputs changed. The rules that follow:

- **Idempotent and side-effect free.** A composable should not write to state,
  start work or touch the world while composing. Use effects for that.
- **Stable inputs.** Unstable parameters cause extra recomposition. Prefer
  immutable data classes, `List`→`ImmutableList`/persistent collections where it
  matters, and lambdas that are `remember`ed or method references.
- **`remember` vs `rememberSaveable`.** The first survives recomposition; the
  second survives configuration and process recreation for `Saveable` types.
- **Keys.** `key {}` in loops, stable item keys in `LazyColumn`, and correct
  `LaunchedEffect` keys prevent wrong reuse.
- **Don't pass `MutableState` down.** Pass the value and an event lambda; keep the
  mutation in the owner.

Measure before optimizing: Layout Inspector, composition counts in a test, or a
macrobenchmark. Do not cargo-cult `remember` everywhere.

## Effects

| Effect | Use |
|---|---|
| `LaunchedEffect(key)` | Start a coroutine when the composable enters or `key` changes |
| `DisposableEffect(key)` | Register/unregister with cleanup (`onDispose`) |
| `rememberCoroutineScope()` | Launch from event handlers, cancelled with the composition |
| `rememberUpdatedState` | Keep a callback current inside a long-lived effect |
| `snapshotFlow { }` | Convert Compose state reads into a Flow |
| `SideEffect` | Publish to non-Compose code after each successful composition |

An effect without a key, or a `LaunchedEffect` used to copy state into another
state, is usually a modeling mistake.

## Correctness, security and operations

**Correctness.** Handle configuration changes and process death for UI state.
`LazyColumn` items need stable keys. Use `Scaffold` and `WindowInsets` instead of
hard-coded padding when edge-to-edge is enabled. Predictive back requires correct
back handling.

**Security and privacy.** Do not display secrets on screens that can be
screenshotted when the product requires otherwise (`FLAG_SECURE`). Validate and
escape external text rendered as markup or links. Deep links must not bypass
authentication. `PendingIntent` targets need the same care as any IPC.

**Performance.** Long lists use lazy layouts with keys and stable item types.
Avoid heavy work in composition; move it into `remember` or the ViewModel. Watch
unstable lambdas and per-recomposition allocation; measure on a real device.

**Accessibility.** Every interactive element has a label and a role. Decorative
images use `contentDescription = null`. Do not encode meaning only in color.
Support font scale (test 200%) and TalkBack focus order. Touch targets are at
least 48x48dp. Test with TalkBack, not just lint.

**Adaptive and input.** Support window size changes (resize, fold, rotate) without
losing state. Support keyboard, mouse, trackpad and stylus where the form factor
does. Use window size classes rather than `screenWidthDp` heuristics.

Version-dependent advice: as of 2026-12-08, Compose 1.13.1 / BOM 2026.11.01 and
Material3 1.5.0 are current; Compose 1.13 requires Kotlin 2.2+ and compileSdk 37.1.
Material 2 is deprecated. Navigation 3 stable is 1.2.2. Verify against the
project's BOM and Kotlin.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Recomposition loop | Find the state write during composition; move it to an effect or event handler. |
| State lost on rotation | Use `rememberSaveable` or a ViewModel; do not rely on `remember` for anything restorable. |
| Wrong item reused in a list | Add stable keys and avoid reading mutable state outside the item scope. |
| Jank in a list | Stable item types, no heavy work in item composition, baseline profile, measure with tooling. |
| Layout breaks on tablet/fold | Use window size classes and adaptive layouts; test at several widths and postures. |
| Inaccessible control | Add semantics/label/role, increase the touch target, test with TalkBack and font scale. |

## Verification and completion criteria

```bash
./gradlew :app:assembleDebug
./gradlew :app:lintDebug
./gradlew :app:testDebugUnitTest
./gradlew :app:connectedDebugAndroidTest   # Compose UI tests, needs a device
./gradlew :app:validateDebugScreenshotTest # if screenshot testing is configured
```

Useful evidence: a Compose UI test asserting semantics and behavior, a screenshot
at compact and expanded widths, a TalkBack walkthrough, and a font-scale check.

Complete when:

- the state owner is explicit and there is no duplicate state;
- all UI states render deterministically and survive rotation/process death;
- the layout is adaptive across at least compact and expanded widths;
- every interactive element is labeled, focusable and at least 48dp;
- font scale, dark theme and the interop boundary are checked;
- the tests that ran are reported, and untested devices/configurations are listed.

## Related first-party skills

- `android` and the children `android-architecture`, `android-platform`, `android-release` — baseline discovery, state ownership, system surfaces and UI test configuration.
- `frontend`, `frontend-accessibility`, `frontend-layout`, `frontend-components`, `frontend-navigation` — general UI, layout and a11y concepts; Android APIs stay here.
- `mobile`, `mobile-ux` and `testing`, `testing-visual`, `testing-unit` — cross-platform UX strategy, test strategy and screenshot testing.

## External recommendations

none. `catalog/external-skills.yaml` has no verified Android UI entry. Use the
official Android documentation cited below; never install or bundle a third-party skill.

## Sources

- Android Developers, *Compose state and state hoisting*:
  https://developer.android.com/develop/ui/compose/state. Accessed 2026-12-08.
- Android Developers, *Side effects in Compose*:
  https://developer.android.com/develop/ui/compose/side-effects. Accessed 2026-12-08.
- Android Developers, *Use a Bill of Materials* (Compose BOM 2026.11.01):
  https://developer.android.com/develop/ui/compose/bom. Accessed 2026-12-08.
- Android Developers, *Compose release notes* (1.13.1, 2026-12-02; Material3 1.5.0):
  https://developer.android.com/jetpack/androidx/releases/compose. Accessed 2026-12-08.
- Android Developers, *Navigation 3* and *Navigation with Compose*:
  https://developer.android.com/guide/navigation/navigation-3. Accessed 2026-12-08.
- Android Developers, *Accessibility in Compose* and *Android accessibility*:
  https://developer.android.com/develop/ui/compose/accessibility. Accessed 2026-12-08.
- Android Developers, *Compose and Views interop*:
  https://developer.android.com/develop/ui/compose/migrate/interoperability-apis.
  Accessed 2026-12-08.
- Kotlin, *Kotlin releases* (2.5.0, 2026-12-02):
  https://kotlinlang.org/docs/releases.html. Accessed 2026-12-08.
- The project's Compose BOM, Kotlin and library versions are authoritative.

## Reference map

| File | Load when |
|---|---|
| [Compose state and effects](references/compose-state.md) | Hoisting state, modeling UI state, fixing recomposition and choosing side effects |
| [Material 3 and navigation](references/material3-and-navigation.md) | Theming with Material 3, component choice, Navigation Compose vs Navigation 3 and back-stack design |
| [Adaptive layouts](references/adaptive-layouts.md) | Supporting phones, foldables, tablets and desktop windows with window size classes |
| [Accessibility and interop](references/accessibility-and-interop.md) | Semantics, TalkBack, touch targets, font scale, and Compose/View interop ownership |
| [Sources](references/sources.md) | Checking the exact version, URL and date behind a UI claim |
