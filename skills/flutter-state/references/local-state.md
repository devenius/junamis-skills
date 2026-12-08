# Local state: setState, notifiers and lifecycle

Local state belongs to one widget or one route. Reach for shared-state machinery only when the state actually escapes that boundary.

## `setState` boundaries

Use `setState` when all of these hold:

- the state is owned by this `State` object;
- only this widget's subtree needs to rebuild;
- the value is short-lived (a toggle, a counter, a text selection, an animation step).

```dart
class _CounterState extends State<Counter> {
  int _count = 0;

  void _increment() {
    setState(() => _count++); // mutate + mark dirty
  }

  @override
  Widget build(BuildContext context) =>
      Text('$_count', textDirection: TextDirection.ltr);
}
```

Rules:

- Never call `setState` inside `build`.
- Do not call it for state that another widget owns, or to push data into a global.
- Guard async continuations:

```dart
Future<void> _load() async {
  final result = await repository.fetch();
  if (!mounted) return;      // State may be gone
  setState(() => _data = result);
}
```

In a helper that only has `context`, check `context.mounted` instead.

## `ValueNotifier`

A `ValueNotifier<T>` is a `Listenable` holding one value. It updates listeners when `value` changes (and only when `!=` the old value).

```dart
final counter = ValueNotifier<int>(0);

ValueListenableBuilder<int>(
  valueListenable: counter,
  builder: (context, value, child) => Text('$value'),
  child: const Icon(Icons.star), // static subtree not rebuilt
);

// counter.value = 1;  // notifies
// counter.dispose();  // in State.dispose / owner
```

Use it for one or two independent values and for fine-grained rebuilds. For several related fields, a `ChangeNotifier` model is clearer.

## `ChangeNotifier`

A `ChangeNotifier` is an observable object with `addListener`, `removeListener` and `notifyListeners`.

```dart
class CartModel extends ChangeNotifier {
  final List<Item> _items = [];

  List<Item> get items => List.unmodifiable(_items);

  void add(Item item) {
    _items.add(item);
    notifyListeners();       // after mutation, never during build
  }
}

// ListenableBuilder(listenable: cart, builder: (context, child) => ...)
```

Discipline:

- Expose immutable views; mutate only through methods.
- Call `notifyListeners` after the change, and never synchronously during a build.
- Dispose the notifier when its owner dies.
- Do not hold a `BuildContext` inside the model.

## Lifecycle-aware state

```dart
class _ScreenState extends State<Screen> with WidgetsBindingObserver {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _subscription = stream.listen(_onData);
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.paused) { /* flush, pause timers */ }
    if (state == AppLifecycleState.resumed) { /* refresh if stale */ }
  }

  @override
  void dispose() {
    _subscription.cancel();
    _controller.dispose();
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }
}
```

- `AppLifecycleState`: `resumed`, `inactive`, `hidden`, `paused`, `detached` (verify values for the installed SDK; `hidden` was added in newer versions).
- `AppLifecycleListener` is a higher-level alternative to `WidgetsBindingObserver` in recent Flutter.
- Anything that must survive process death belongs in restoration (`RestorationMixin`) or storage, not in a notifier.

## Ephemeral versus app state

| State | Example | Mechanism |
|---|---|---|
| Ephemeral | current tab, animation value, text-field content, scroll offset | `setState`, controller, `PageStorageKey` |
| Feature | a form's draft, a list's filter | `ChangeNotifier`, provider/Riverpod scoped to the feature |
| App | session, theme, locale, cart | provider/Riverpod/Bloc above the app, or `InheritedWidget` |

Misclassifying app state as ephemeral loses it on navigation; misclassifying ephemeral state as app-wide couples everything.

## Disposal checklist

Dispose in the owner's `dispose` (or `ref.onDispose`):

- `AnimationController`, `TextEditingController`, `ScrollController`, `PageController`, `FocusNode`, `TabController`;
- `StreamSubscription`, `Timer`, `ChangeNotifier`, `ValueNotifier`, `Bloc`/`Cubit` (unless a provider closes it);
- any listener added with `addListener`.
