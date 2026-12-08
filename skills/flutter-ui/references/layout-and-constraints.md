# Layout and constraints

Flutter layout is a single-pass negotiation. Learn the rule once and most "why is my widget the wrong size" questions answer themselves.

## The rule

**Constraints go down. Sizes go up. Parent sets position.**

A parent passes `BoxConstraints(minWidth, maxWidth, minHeight, maxHeight)`. A child picks a size inside those bounds. The parent decides where the child sits. A child can never exceed the incoming constraints, no matter what width it asks for.

Box categories:

- **Try to be as big as possible:** `Center`, `ListView`, `Scaffold` body in many cases.
- **Try to match the child:** `Transform`, `Opacity`, `Padding` (plus padding).
- **Try to be a specific size:** `Image`, `Text`.
- **Depends on arguments:** `Container` (tight if width/height given, else loose and expands), `Row`/`Column` (flex behavior).

## Flex

`Row`/`Column` lay children along the main axis with unbounded main-axis constraints unless constrained.

- `mainAxisSize`: `max` (default) fills available main-axis space; `min` shrinks to children.
- `MainAxisAlignment` distributes free space; `CrossAxisAlignment` aligns on the other axis.
- `Expanded(flex: 1)` forces a child to fill a share; `Flexible(flex: 1, fit: FlexFit.loose)` lets it be smaller.
- Children that want unbounded width inside a `Row` overflow; wrap the flexible one in `Expanded`, or scroll.

```dart
Row(
  children: [
    Expanded(child: Text('long label', overflow: TextOverflow.ellipsis)),
    const Icon(Icons.chevron_right),
  ],
)
```

## Common sizing traps

| Symptom | Cause | Fix |
|---|---|---|
| `Container(width: 100)` is full-width | Parent gives tight constraints | Wrap in `Center`/`Align`/`UnconstrainedBox` deliberately. |
| Overflow in `Row`/`Column` | Unbounded child | `Expanded`/`Flexible`, `Wrap`, or scrolling. |
| `ListView` inside `Column` throws unbounded height | Column gives unbounded height | `Expanded` around the list, or `shrinkWrap` (costly) or a sliver. |
| `ConstrainedBox` ignored | Parent constraint is tighter | It only adds, never loosens. |
| Text clipped | Fixed height container | Let text size the box; test large text scale. |

## Scrollables

- `SingleChildScrollView` scrolls one child; fine for forms, wrong for long lists (builds everything).
- `ListView`, `GridView`, `CustomScrollView` are lazy.
- `Expanded(child: ListView(...))` inside a `Column` gives the list bounded height.
- `shrinkWrap: true` measures all children; use only for small lists.
- A scrollable inside a scrollable needs `physics: NeverScrollableScrollPhysics` on the inner one, or a sliver-based design.

## Lists and slivers

```dart
CustomScrollView(
  slivers: [
    const SliverAppBar(title: Text('Items'), pinned: true),
    SliverList.builder(
      itemCount: items.length,
      itemBuilder: (context, i) => ItemTile(key: ValueKey(items[i].id), item: items[i]),
    ),
  ],
)
```

- `SliverList`/`SliverGrid`/`SliverToBoxAdapter`/`SliverFillRemaining` compose into `CustomScrollView`.
- Use `ValueKey` for reorderable or animated items; `itemExtent`/`prototypeItem` when rows are uniform for cheaper layout.
- `ListView.separated` for dividers; `ListView.builder` for large data.
- For images in lists: `Image.network` with `loadingBuilder` and `errorBuilder`, or a cached-image package.

## Debugging

- Read the full `RenderFlex overflowed` message: it names the culprit and the incoming constraints.
- Use the widget inspector and "Debug paint" / "Layout explorer" in DevTools.
- Temporarily wrap suspects in `ColoredBox(color: ...)` (or the inspector) to see their real bounds.
- Reproduce at the smallest width and largest text scale before "fixing" it at one device size.
