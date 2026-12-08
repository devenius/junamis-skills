# Lists, slivers and animation

## Long lists

```dart
ListView.builder(
  itemCount: items.length,
  itemBuilder: (context, i) {
    final item = items[i];
    return ItemTile(key: ValueKey(item.id), item: item);
  },
)
```

- Build lazily; never map a huge collection into `children`.
- Stable `Key`s preserve state across insert/reorder.
- `itemExtent` or `prototypeItem` when rows share a size: cheaper scroll metrics.
- `ListView.separated` for dividers.
- Add `cacheExtent` only when measured to help.
- Images: `loadingBuilder`/`errorBuilder`, appropriate resolution, and a placeholder.

## Grids

```dart
GridView.builder(
  gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
    maxCrossAxisExtent: 240,
    mainAxisSpacing: 12,
    crossAxisSpacing: 12,
  ),
  itemCount: items.length,
  itemBuilder: (context, i) => Card(child: Text(items[i].title)),
)
```

`MaxCrossAxisExtent` adapts column count to width; `SliverGridDelegateWithFixedCrossAxisCount` fixes it. Prefer the max-extent delegate for responsive grids.

## Slivers

Slivers are the scrollable building blocks behind `ListView`/`GridView`. Compose them in `CustomScrollView` when you need a collapsible app bar, mixed sections, or pinned headers.

```dart
CustomScrollView(
  slivers: [
    const SliverAppBar(pinned: true, title: Text('Feed')),
    SliverToBoxAdapter(child: Header()),
    SliverList.builder(itemCount: n, itemBuilder: ...),
    SliverGrid.builder(gridDelegate: ..., itemBuilder: ...), // sketch: arguments elided
    const SliverFillRemaining(hasScrollBody: false, child: Footer()),
  ],
)
```

- `SliverPadding` for insets.
- `SliverPersistentHeader` for custom pinned headers (requires a delegate).
- `SliverAnimatedList` for animated insert/remove.
- Do not nest `ListView` inside another scrollable without `shrinkWrap`/`NeverScrollableScrollPhysics` (costly) or converting to slivers.

## Implicit animation

Animate between two values with no controller:

```dart
AnimatedContainer(
  duration: const Duration(milliseconds: 250),
  curve: Curves.easeInOut,
  width: selected ? 200 : 100,
  color: selected ? colorScheme.primary : colorScheme.surface,
  child: child,
)
```

Other implicit widgets: `AnimatedOpacity`, `AnimatedPadding`, `AnimatedAlign`, `AnimatedSwitcher`, `AnimatedCrossFade`, `TweenAnimationBuilder`. Use these before reaching for a controller.

## Explicit animation

```dart
class _FadeState extends State<Fade> with SingleTickerProviderStateMixin {
  late final AnimationController _c =
      AnimationController(vsync: this, duration: const Duration(milliseconds: 300));
  late final Animation<double> _opacity = CurvedAnimation(parent: _c, curve: Curves.easeIn);

  @override
  void dispose() { _c.dispose(); super.dispose(); }

  @override
  Widget build(BuildContext context) =>
      FadeTransition(opacity: _opacity, child: widget.child);
}
```

- Use `TickerProviderStateMixin` when several controllers share a ticker, `SingleTickerProviderStateMixin` for one.
- Always dispose controllers.
- `Hero` for shared-element transitions; `PageRouteBuilder`/`AnimatedSwitcher` for route and content transitions.
- Drive from gestures or state, not from `build`.

## Performance and motion hygiene

- Keep animated subtrees small; wrap static surroundings in `RepaintBoundary` only when measured.
- Prefer `const` static children passed to `child:` of builders.
- Respect reduced motion (`MediaQuery.disableAnimationsOf`).
- Measure jank with DevTools in profile mode; animation smoothness is a measurement, not a visual guess.
