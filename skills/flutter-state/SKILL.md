---
name: flutter-state
description: "Use when deciding where Flutter state lives and how it updates: setState boundaries, InheritedWidget and InheritedNotifier, ValueNotifier/ChangeNotifier, provider versus Riverpod versus Bloc/Cubit, lifecycle-aware state, and when a state-management library is unnecessary. Focused on state ownership, not layout, networking or native integration."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: flutter
  category: mobile-desktop
  kind: capability
---

# Flutter state

## Purpose and activation

State in Flutter is any data that can change and must be reflected in the UI. The hard part is not storing it but deciding who owns it, how long it lives, who may mutate it, and what rebuilds when it changes. Most "state management" problems are ownership problems: two widgets each keep a copy, a controller outlives its screen, or a provider is created below the widget that needs it.

This skill establishes a state model first, then chooses the smallest mechanism that fits. A library is justified by the problem it solves, not by fashion.

Activate when:

- a screen rebuilds too much, too little, or loses state unexpectedly;
- `setState` is being called from the wrong place, after `await`, or after dispose;
- a value must be shared across widgets, routes or the whole app;
- choosing between provider, Riverpod, Bloc/Cubit, `ValueNotifier` or plain `InheritedWidget`;
- migrating from one state approach to another, or deciding whether an existing library is worth keeping;
- a state object must react to app lifecycle (paused, resumed, detached).

## When not to use

- Layout, theming, navigation structure or semantics: use `flutter-ui`.
- HTTP, JSON, caching, database or offline persistence: use `flutter-data`; this skill owns how the result is held, not how it is fetched.
- Plugin, channel, permission or native state: use `flutter-platform`.
- Test design, profiling or release checks: use `flutter-performance-testing`.
- Generic cross-app state concepts (stores, reducers, optimistic updates) with no Flutter specifics: use `state-management` and its children.
- Pure Dart value semantics with no widget tree: use `dart` (planned).

## Project discovery

Establish before recommending a mechanism:

| Area | Evidence to collect |
|---|---|
| SDK | Flutter and Dart versions (`flutter --version`); APIs such as `ListenableBuilder` depend on them. |
| Existing packages | `provider`, `flutter_riverpod`, `riverpod_annotation`, `flutter_bloc`, `bloc`, `get_it`, `mobx`, `signals` from `pubspec.lock`. |
| Ownership | Where state is declared today: `State` fields, `InheritedWidget`, providers, blocs, singletons, or a global. |
| Scope | Which state is local to one widget, shared within a feature, or app-wide; which must survive route changes or restarts. |
| Reactivity | What listens to what; how many widgets rebuild on a change; whether streams or futures feed the UI. |
| Lifecycle | Who creates and disposes controllers, notifiers, subscriptions and blocs; what happens on pause/resume. |
| Persistence | What must survive process death (`RestorationMixin`, storage) versus what is rebuilt from the network. |
| Conventions | Existing folder structure and naming: `*_controller.dart`, `*_provider.dart`, `*_bloc.dart`, `features/*/presentation`. |
| Checks | `flutter analyze`, `flutter test`, and how state is exercised in widget tests. |
| Acceptance | Observable behavior: what the user sees after each transition, including loading, empty, error and success. |

If the existing architecture is unclear, map it before proposing a replacement. Replacing a working pattern has a cost that must be justified.

## Workflow

1. **List the state.** For each value: its type, where it is produced, where it is read, who mutates it, and how long it must live.
2. **Classify scope.** Ephemeral (one widget or one route, e.g. animation, text-field text), shared within a feature, or app-wide (session, theme, settings).
3. **Choose the smallest mechanism** with the decision table below. Prefer no library when the scope is local.
4. **Define ownership and lifecycle.** One owner creates, mutates and disposes each piece of state. State that outlives a widget must be owned above it.
5. **Model all states explicitly.** Loading, empty, error, success, disabled; not just the happy path. A spinner with no error branch is incomplete.
6. **Implement the smallest slice.** Keep the existing convention unless it is unsafe; if you migrate, do one screen or feature at a time.
7. **Verify.** Widget tests for each transition; check rebuild counts with DevTools when performance is the claim.
8. **Report.** Name the chosen mechanism, the rejected alternatives and why, the ownership map, and the evidence.

### Choosing a mechanism

| Need | Mechanism | Notes |
|---|---|---|
| Local, short-lived UI state in one `StatefulWidget` | `setState` | Simplest; do not reach across widgets. |
| A single value others can listen to | `ValueNotifier` + `ValueListenableBuilder` | Fine-grained, no package. |
| A mutable model with listeners | `ChangeNotifier` (+ `ListenableBuilder`) | Manual `notifyListeners`; dispose it. |
| Share one dependency down a subtree, rarely changing | `InheritedWidget` / `InheritedModel` / `InheritedNotifier` | Framework primitive; verbose but explicit. |
| Small app, dependency injection plus listening | `provider` (`ChangeNotifierProvider`, `Provider`, `Consumer`) | Familiar, minimal ceremony. |
| Compile-safe, testable, no `BuildContext` needed in the model | `flutter_riverpod` | Providers, `ref.watch`/`ref.read`, overrides in tests. |
| Explicit event-to-state transitions, auditability | `flutter_bloc` / `Cubit` | More boilerplate; strong for complex flows and teams. |
| Async value from a stream or future | `StreamBuilder` / `FutureBuilder` | Beware rebuilding the future in `build`. |

### When a library is unnecessary

- The state is used by one widget or one route: `setState` or a `ValueNotifier` is enough.
- A `FutureBuilder`/`StreamBuilder` already models the async value and nothing else shares it.
- The app is small and `provider` or plain `InheritedWidget` is already working.
- Adding a library would introduce a second pattern alongside an existing one without a migration plan.

Do not add a state library to fix a layout problem, a missing `Key`, or a `setState`-after-dispose bug.

## Correctness, security and operations

**`setState` boundaries.** Call `setState` only for state owned by that `State` and only after the value changes. Never call it in `build`. After `await`, check `mounted` (and `context.mounted`) first. Do not use `setState` to push data into a global.

**Rebuild scope.** `setState` rebuilds the whole `State` subtree. For narrow updates use `ValueListenableBuilder`, `ListenableBuilder`, `Selector`, `Consumer`, Riverpod's `select`, or Bloc's `buildWhen`/`BlocSelector`.

**Provider/Riverpod/Bloc discipline.**
- `provider`: read with `context.watch` in `build`, `context.read` in callbacks; do not call `read` in `build` to dodge rebuilds.
- Riverpod: `ref.watch` in build, `ref.read` in callbacks; keep providers pure and dispose `KeepAlive`/`autoDispose` deliberately.
- Bloc: emit immutable states; do side effects in the bloc, not in `build`; close the bloc in `dispose` or via `BlocProvider`.

**Lifecycle awareness.** Use `WidgetsBindingObserver` or `AppLifecycleListener` for paused/resumed/detached; cancel stream subscriptions and timers in `dispose`; restore only what must survive process death with `RestorationMixin`.

**Security.** State often holds tokens, personal data or payment details. Keep secrets out of long-lived globals, avoid logging state objects, clear sensitive state on logout, and never put credentials in a `ChangeNotifier` exposed app-wide.

**Testing.** Override providers/blocs in widget tests; pump through each state; assert on rendered output, not private fields.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| `setState` after dispose | Guard with `mounted`; cancel async work in `dispose`. |
| State lost on navigation or rebuild | Lift the owner above the route/widget, or add a stable key; do not cache in a `build` local. |
| Endless rebuild | Notify during build, or `watch` a provider that changes every frame. Move mutation to callbacks; narrow with `select`. |
| Two sources of truth | Pick one owner; make the other derived, not stored. |
| Provider not found | The provider is created below the consumer, or a route is outside the provider subtree; lift it or use the correct `context`. |
| `FutureBuilder` refetching | Create the future in `initState`/a provider, not inline in `build`. |
| Bloc not closed / stream leak | Close in `dispose` or rely on `BlocProvider`; cancel subscriptions. |
| Over-engineering | A library added for one screen. Remove it or justify the migration scope explicitly. |

## Verification and completion criteria

```bash
flutter analyze
flutter test                 # widget tests covering each state transition
flutter test integration_test # when on-device behavior matters
```

Add a DevTools "Track widget rebuilds" check when rebuild scope is the claim.

Complete when:

- every piece of state has a named owner, lifetime and mutator;
- the chosen mechanism is justified against at least one rejected alternative;
- all states (loading, empty, error, success, disabled) render and are tested;
- listeners, controllers and blocs are disposed and subscriptions cancelled;
- sensitive state is not logged, globally exposed, or kept after logout;
- `flutter analyze` and the relevant tests pass, or each failure predates the change;
- migration scope (if any) is one coherent slice, not a half-finished rewrite.

## Related first-party skills

- `flutter` — family entry, SDK discovery and child selection.
- `flutter-ui` — when the problem is rendering, layout, navigation or semantics rather than state.
- `flutter-data` — when the state is the result of networking, caching or persistence.
- `flutter-platform` — when state comes from plugins, channels or permissions.
- `flutter-performance-testing` — when rebuilds or jank need measurement.
- `mobile` and `mobile-architecture` — cross-platform architecture concerns that are not Flutter-specific.
- `state-management`, `state-management-alternative-stores` — general state concepts when the problem is not Flutter-specific.
- `testing`, `testing-unit` — test strategy; `dart` (planned) for language-level value semantics.

## External recommendations

None. No entry in `catalog/external-skills.yaml` applies to Flutter state management. Use the official Flutter state-management guidance and the chosen package's own documentation.

## Sources

- Flutter, *State management* introduction and options (current docs): declarative state, ephemeral versus app state, approach comparison. Accessed 2026-12-08.
- Flutter, *App architecture* guide (current docs): separation of UI, data and domain layers. Accessed 2026-12-08.
- Flutter, *Data and backend* docs (current): state management and persistence sections. Accessed 2026-12-08.
- Flutter SDK API documentation for `ValueNotifier`, `ChangeNotifier`, `InheritedWidget`, `InheritedNotifier`, `ValueListenableBuilder`, `ListenableBuilder`, `WidgetsBindingObserver`. Accessed 2026-12-08.
- Flutter 3.50 / Dart 3.14 stable line (3.50.2 patch, 2026-12-05) is the version orientation; the project's `pubspec.lock` is authoritative for package APIs.

## Reference map

| File | Load when |
|---|---|
| [Local state](references/local-state.md) | `setState` boundaries, `ValueNotifier`/`ChangeNotifier`, lifecycle-aware state and disposal |
| [Shared state](references/shared-state.md) | `InheritedWidget`, provider, Riverpod and Bloc/Cubit compared with concrete patterns |
| [Decision guide](references/decision-guide.md) | Choosing a mechanism, judging whether a library is unnecessary, or planning a migration |
| [Failure modes](references/failure-modes.md) | Diagnosing lost state, runaway rebuilds, leaks or duplicate sources of truth |
| [Sources](references/sources.md) | Checking the exact Flutter page, version and retrieval date behind a claim |
