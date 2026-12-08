# The Flutter widget tree and lifecycle

Flutter's object model is three trees, and understanding which one a change touches prevents most "why did this rebuild?" confusion.

## Three trees

| Tree | Type | Lifetime | Purpose |
|---|---|---|---|
| Widget | immutable configuration | recreated on every build | Declarative description; cheap and throwaway. |
| Element | instantiated, mutable | survives while the widget type and key match | Mediates between widget and render object; owns `BuildContext`. |
| RenderObject | layout and paint | may be reused across element updates | Computes constraints, size, position and painting. |

A widget is not a stateful object. `State` is held by the `StatefulElement`, not by the widget. Rebuilding a parent creates new widget instances but reuses elements (and therefore `State`) when the runtime type and key match.

## Constraints

Layout is one pass: **constraints go down, sizes go up, the parent sets position**. A parent passes `BoxConstraints` (min/max width and height), each child chooses a size within them, and the parent decides where to place it.

Consequences:

- A child cannot choose a size outside its incoming constraints; `Container(width: 100)` inside a tight parent is still the parent's size.
- `Row`/`Column` give children unbounded main-axis constraints, which is why a `ListView` or `Expanded`-less overflow occurs; wrap with `Expanded`, `Flexible`, or a bounded box.
- `ConstrainedBox` only adds constraints, intersected with the parent's; it cannot loosen a tight constraint.
- `UnconstrainedBox`, `OverflowBox`, `FittedBox` and `IntrinsicWidth` each relax or probe constraints differently and have costs.

Debug by reading the `RenderFlex overflowed` message and the "constraints" lines in the error, not by randomly wrapping widgets.

## `State` lifecycle

```dart
class Counter extends StatefulWidget {
  const Counter({super.key});
  @override
  State<Counter> createState() => _CounterState();
}

class _CounterState extends State<Counter> {
  @override
  void initState() { super.initState(); }          // once, after element mount
  @override
  void didChangeDependencies() { super.didChangeDependencies(); } // InheritedWidget changed
  @override
  void didUpdateWidget(Counter old) { super.didUpdateWidget(old); } // new widget config
  @override
  Widget build(BuildContext context) { ... }        // must be pure
  @override
  void dispose() { ...; super.dispose(); }          // cancel subscriptions, dispose controllers
}
```

Rules:

- `build` must not mutate state, start network calls, or create long-lived objects.
- `didChangeDependencies` fires after `initState` and whenever an inherited dependency changes; use it for work that depends on `Theme`/`MediaQuery`/providers.
- Release `AnimationController`, `TextEditingController`, `ScrollController`, `StreamSubscription`, `FocusNode` and notifier listeners in `dispose`.
- After `await`, check `mounted` (and `context.mounted` in helpers) before touching `context` or calling `setState`.

## Keys

- **`ValueKey`/`ObjectKey`**: preserve element identity across reorder in lists (`ListView`, `AnimatedList`).
- **`GlobalKey`**: address an element from elsewhere (forms, scrolling, navigation); it is powerful and easy to misuse, and reparenting with it has cost.
- **`UniqueKey`**: force a fresh element; almost always a workaround for a structural bug.
- Do not add keys "just in case"; a wrong key can defeat state preservation or cause it where you don't want it.

## `BuildContext`

`BuildContext` is the element handle. It is valid only while the element is mounted. Look up `Theme.of(context)`, `MediaQuery.of(context)`, `Navigator.of(context)`, `ScaffoldMessenger.of(context)` and provider scopes through it. Because these are inherited lookups, calling them registers a dependency and rebuilds when the value changes. Use `context.read`-style APIs (or call outside `build`) when you only need the value once.

## Rebuild scope

- `setState` rebuilds the nearest enclosing `State`'s subtree.
- `InheritedWidget` notifies dependents that called `.of(context)` (see `flutter-state`).
- `const` widgets are not rebuilt when their parent rebuilds.
- `ListenableBuilder`/`ValueListenableBuilder`/`AnimatedBuilder` rebuild only their builder.
- `RepaintBoundary` isolates painting, not building.

Measure with DevTools "Track widget rebuilds" before optimizing; a rebuild is often cheaper than the machinery added to avoid it.
