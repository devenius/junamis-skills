# Navigation and layout

Load when designing screen flow, adaptive layout or state presentation.

## Navigation structure

| Container | Use | Notes |
|---|---|---|
| `NavigationStack` | Push/pop flow on iPhone; detail drill-down | iOS 16+. Owns a path. |
| `NavigationSplitView` | Two/three-column iPad/Mac layouts | Selection-driven; collapses on compact width. |
| `TabView` | Top-level sections | Keep each tab's stack independent. |
| `.sheet` / `.fullScreenCover` | Modal tasks | Bind to an item, not a bool + separate data. |
| `alert` / `confirmationDialog` | Interruptions and destructive confirmation | Keep copy specific. |
| UIKit `UINavigationController` | Existing UIKit app, precise control | One owner. |

Rules:

- One stack per flow. Tabs each have their own.
- Path state lives above the views that render it, so it survives re-render.
- Typed destinations: `.navigationDestination(for: Route.self)`.
- Deep links map to a route and a path, then authenticate before revealing protected content.
- Avoid nesting stacks; avoid a sheet that contains another full navigation stack unless intentional.

```swift
enum Route: Hashable { case detail(Item.ID), settings }

@State private var path: [Route] = []

NavigationStack(path: $path) {
    List(items) { item in
        NavigationLink(value: Route.detail(item.id)) { ItemRow(item: item) }
    }
    .navigationDestination(for: Route.self) { route in
        switch route {
        case .detail(let id): DetailView(id: id)
        case .settings: SettingsView()
        }
    }
}
```

## Presentation state

```swift
@State private var selected: Item?      // sheet(item:)
@State private var isConfirming = false // alert

.sheet(item: $selected) { item in DetailView(item: item) }
```

A boolean plus a separate optional is a classic stale-sheet bug. Bind to one source.

## Layout

- Use stacks, `Grid`, `LazyVGrid`/`LazyHGrid` and `List` before `GeometryReader`.
- Prefer intrinsic sizes; avoid fixed heights for text rows.
- `frame(maxWidth: .infinity)` for fill; alignment guides for precise alignment.
- `ViewThatFits` for alternative layouts; `AnyLayout` to switch between stacks by size class.
- Respect safe areas; use `.ignoresSafeArea` only for backgrounds.
- Cap content width on iPad (`maxWidth: 700` for forms) rather than stretching.
- Use `@ScaledMetric` when spacing/icons must scale with text.
- `LazyVStack`/`List` for long content; stable IDs.

```swift
@Environment(\.horizontalSizeClass) private var sizeClass
@Environment(\.dynamicTypeSize) private var typeSize

let layout = sizeClass == .compact ? AnyLayout(VStackLayout()) : AnyLayout(HStackLayout())
layout { Image(...); Text(...) }
```

## UIKit layout

- Auto Layout constraints with priorities; avoid unsatisfiable sets.
- `layoutMarginsGuide`, safe area guides.
- Self-sizing cells: correct content-view constraints and `estimatedRowHeight`.
- Update constraints for size class changes in `traitCollectionDidChange` (or the modern registration API).

## State presentation

Design every state:

```swift
switch model.state {
case .idle: EmptyPrompt()
case .loading: LoadingSkeleton()
case .empty: ContentUnavailableView("No orders", systemImage: "shippingbox", description: Text("Orders appear here."))
case .failed(let message): ErrorView(message: message, retry: model.load)
case .loaded(let data): ContentList(data: data)
}
```

- Keep the last good content visible during refresh when possible.
- Error messages are human, not `error.localizedDescription` alone if it is cryptic.
- Disable actions while they are in flight and show progress.
- Empty states should teach, not apologize.

## Animation

- Animate state changes with `withAnimation` or `.animation(value:)` scoped to a value.
- Use matched geometry sparingly; it breaks with changing identity.
- Respect Reduce Motion:

```swift
@Environment(\.accessibilityReduceMotion) private var reduceMotion
.animation(reduceMotion ? nil : .default, value: items)
```

- Prefer transitions that preserve context (crossfade) over large slides for accessibility.
- Do not animate layout in a way that causes repeated passes or jank; profile.

## Keyboard and focus

- `@FocusState` for field focus.
- `.scrollDismissesKeyboard`, `.keyboardType`, `.submitLabel`, `.onSubmit`.
- Ensure fields remain visible when the keyboard appears; test small devices.
- Order submit actions logically.

## Localization and RTL

- `leading`/`trailing`, not `left`/`right`.
- Mirror directional images; do not mirror logos.
- Test a right-to-left pseudolanguage.
- Use `Text` with string catalogs and interpolation, not manual concatenation.

## Verification

- Every route reachable and dismissible.
- Back gesture and button behave the same.
- State restoration after backgrounding, if supported.
- Rotation and iPad multitasking.
- Largest Dynamic Type and RTL.
