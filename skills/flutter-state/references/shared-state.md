# Shared state: InheritedWidget, provider, Riverpod and Bloc

When state must be read by widgets that are not its owner, choose the lightest mechanism that gives correct scoping, testability and disposal.

## `InheritedWidget`

The framework primitive: an ancestor holds a value, descendants look it up with `.of(context)` and rebuild when the value changes.

```dart
class ThemeScope extends InheritedWidget {
  const ThemeScope({required this.color, required super.child, super.key});
  final Color color;

  static Color of(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<ThemeScope>()!.color;

  @override
  bool updateShouldNotify(ThemeScope old) => color != old.color;
}
```

- `dependOnInheritedWidgetOfExactType` registers a dependency; `getInheritedWidgetOfExactType` reads without rebuilding.
- `InheritedModel` lets a dependent subscribe to one aspect.
- `InheritedNotifier` rebuilds dependents when a `Listenable` notifies.
- Verbose for many values; excellent for one or two stable dependencies and as the base of provider.

## `provider`

Wrapper over `InheritedWidget` plus dependency injection.

```dart
ChangeNotifierProvider(
  create: (_) => CartModel(),
  child: const MyApp(),
);

// in build
final cart = context.watch<CartModel>();      // rebuild on notify
// in callbacks
context.read<CartModel>().add(item);          // no rebuild dependency
// narrow
final count = context.select<CartModel, int>((c) => c.items.length);
```

Common providers: `Provider`, `ChangeNotifierProvider`, `FutureProvider`, `StreamProvider`, `ProxyProvider`, `MultiProvider`.

Pitfalls: calling `read` in `build` to suppress rebuilds (hides a real dependency), creating a provider below its consumer, not disposing (`ChangeNotifierProvider` disposes its notifier automatically).

## Riverpod

Compile-safe providers independent of `BuildContext`, with overrides for tests.

```dart
final cartProvider = NotifierProvider<CartNotifier, List<Item>>(CartNotifier.new);

class CartNotifier extends Notifier<List<Item>> {
  @override
  List<Item> build() => const [];
  void add(Item item) => state = [...state, item];
}

// in a ConsumerWidget build
final items = ref.watch(cartProvider);
// in callbacks
ref.read(cartProvider.notifier).add(item);
```

- `ProviderScope` must wrap the app in `main`.
- `ref.watch` in build; `ref.read` in callbacks; `ref.listen` for side effects.
- `autoDispose` releases providers with no listeners; `keepAlive` pins them.
- `AsyncValue` models loading/data/error without hand-written state classes.
- Code generation (`riverpod_annotation`, `@riverpod`) is optional; keep generated files out of hand edits.

## Bloc / Cubit

Event-driven, explicit transitions.

```dart
class CartCubit extends Cubit<List<Item>> {
  CartCubit() : super(const []);
  void add(Item item) => emit([...state, item]);
}

BlocProvider(create: (_) => CartCubit(), child: const MyApp());

// in build
final items = context.watch<CartCubit>().state;
```

- `Cubit` exposes methods that `emit` new states; `Bloc` maps events to states (`on<Event>`).
- Use `BlocBuilder` (rebuild), `BlocListener` (side effects), `BlocSelector`/`buildWhen` (narrow).
- States should be immutable; emit only after work completes; close the bloc.
- More structure and boilerplate; worthwhile for complex flows, auditability and team conventions.

## Side-by-side

| Concern | provider | Riverpod | Bloc/Cubit |
|---|---|---|---|
| Needs `BuildContext` | Yes | No (in providers) | Yes (to read) |
| Test overrides | `Provider` override | `ProviderContainer` overrides | Provide a mock bloc |
| Compile-time safety | Medium | High | High |
| Boilerplate | Low | Medium | High |
| Async modeling | `FutureProvider` | `AsyncValue` | Explicit states/events |
| Best for | Small/medium apps, incremental adoption | Apps wanting testable, context-free providers | Explicit, auditable flows |

## Rules that apply to all of them

- One owner per piece of state; everything else derives.
- Scope the provider above the highest consumer, not at the root by reflex.
- Dispose or close what you create.
- Do not store `BuildContext` in a model.
- Override dependencies in tests rather than constructing the real world.
- Migrate one feature at a time; running two patterns for one value is the usual source of "it doesn't update" bugs.
