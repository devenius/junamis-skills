# Flutter failure modes and recovery

Task-specific mistakes, what they look like, and how to recover without masking the real cause.

## Version and toolchain

| Symptom | Cause | Recovery |
|---|---|---|
| `The method '...' isn't defined` for a documented API | Snippet from a newer Flutter than installed | `flutter --version`; check the API against the installed SDK docs or source; adapt to the available API. |
| Package resolution fails on `environment.sdk` | Dart constraint incompatible with the SDK | Read the lockfile and constraints; align the SDK or the package, do not delete the constraint. |
| Two developers get different results | FVM pinning vs global SDK | Use the project's pinned wrapper everywhere. |
| Generated code stale or missing | Forgot `build_runner` after changing annotations | `dart run build_runner build --delete-conflicting-outputs`; never hand-edit generated files. |

## Layout

| Symptom | Cause | Recovery |
|---|---|---|
| `RenderFlex overflowed by N pixels` | Unbounded child in `Row`/`Column` | Use `Expanded`/`Flexible`, constrain the child, wrap in `SingleChildScrollView`, or reduce content; re-check at the smallest width and largest text scale. |
| `BoxConstraints forces an infinite width/height` | Child asks for infinity under an unbounded parent | Give a bounded parent (`SizedBox`, `ConstrainedBox`) or use `LimitedBox`. |
| Widget ignores `width`/`height` | Tight parent constraints | Wrap in `Center`/`Align`/`UnconstrainedBox` only when you understand the constraint change. |
| Text clipped at large scale | Fixed heights around text | Let text size determine height; test `textScaler` extremes. |

Read the constraint chain in the error before adding wrappers. Random `Center`/`Expanded` additions usually move the bug.

## Lifecycle and state

| Symptom | Cause | Recovery |
|---|---|---|
| `setState() called after dispose()` | Async callback outlived the widget | Check `mounted` after `await`; cancel subscriptions/timers in `dispose`. |
| Controller leak / "used after disposed" | `AnimationController` etc. not disposed | Dispose every controller, subscription and listener. |
| State lost on rebuild/reorder | Missing or wrong `Key` | Add a stable `ValueKey`; avoid `UniqueKey` unless you truly want a fresh element. |
| Endless rebuild | `setState` inside `build`, or notifying a listened notifier during build | Move work to lifecycle methods or callbacks; notify after the frame if necessary. |
| Stale `BuildContext` | Captured across an async gap | Guard with `context.mounted`; do not store contexts long-term. |

## Design system

| Symptom | Cause | Recovery |
|---|---|---|
| Mixed gestures/typography | Material and Cupertino widgets interleaved | Pick one root app widget; use `.adaptive` controls for platform differences. |
| Theme not applied | Widget outside the `MaterialApp`/`Theme` subtree, or hard-coded colors | Move it under the app widget; read from `Theme.of(context)`. |
| `No Material widget found` | Material component without a `Material` ancestor | Add `Material`/`Scaffold`, or use the Cupertino equivalent. |

## Build and release

| Symptom | Cause | Recovery |
|---|---|---|
| Works in debug, janky in release (or vice versa) | Debug overhead or a release-only tree-shaking/assert difference | Reproduce in profile/release; profile with DevTools. |
| Android build fails after adding a plugin | Gradle/AGP/minSdk mismatch | Read the plugin's requirements; align `minSdk`, compile SDK and Gradle. |
| iOS build fails after adding a plugin | Pod/Swift Package Manager or deployment target mismatch | `flutter clean`, re-resolve pods or packages, align the iOS deployment target. |
| `MissingPluginException` | Plugin not linked or test lacks a mock | Full rebuild; mock the plugin in tests. |

## Reporting

- If the SDK, dependency or environment cannot be established, stop and report a **blocker** with the missing evidence.
- If a check could not run (no device, no platform SDK), say so explicitly and mark the work incomplete rather than inferring a pass.
- Never claim a build, device test, store submission or benchmark that was not actually performed.
