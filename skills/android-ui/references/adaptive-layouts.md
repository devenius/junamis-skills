# Adaptive layouts

## Window size classes, not device types

The window your app occupies can change at runtime: rotation, split-screen, fold,
freeform desktop. Branch on the available window size, not on "is tablet".

Material 3 window size classes (width):

| Class | Typical width | Layout implication |
|---|---|---|
| Compact | < 600dp | Single pane, bottom navigation, full-width forms |
| Medium | 600–839dp | Navigation rail, two-pane for some flows, wider margins |
| Expanded | ≥ 840dp | Permanent drawer, list-detail, multi-pane |

Height classes matter too (compact height on landscape phones), especially for
scrollable content and dialogs.

Use `WindowSizeClass` from the Material 3 adaptive artifacts, or
`currentWindowAdaptiveInfo()` where the library provides it. Check the artifact
and API for the installed version.

## Patterns

- **List-detail**: show the list and the detail together when expanded; navigate
  within one pane when compact. Navigation 3 scene strategies and
  `adaptive-navigation3` support this; Nav2 needs manual work.
- **Supporting pane**: a secondary surface that becomes a side panel when wide.
- **Feed**: increase columns or max content width; do not stretch a single column
  to 1200dp.
- **Forms**: constrain input width, keep labels close, and avoid full-width
  buttons on large screens.
- **Dialogs**: prefer a side panel or inline surface when the window is wide.
- **Navigation**: bottom bar (compact) → rail (medium) → drawer (expanded) is a
  common progression, not a rule.

## Content width

```kotlin
Box(Modifier.fillMaxSize(), contentAlignment = Alignment.TopCenter) {
    Column(Modifier.widthIn(max = 640.dp).padding(16.dp)) { /* form */ }
}
```

Unbounded line length hurts readability. Set a max width for text-heavy content.

## Insets and edge-to-edge

- Draw behind the system bars and pad content with `WindowInsets`.
- `Scaffold` consumes the insets for its slots; do not double-pad.
- IME insets matter for forms: use `imePadding()` and test with the keyboard open.
- Display cutouts and the status bar vary; rely on insets, not fixed dp.

## Foldables and posture

- Query the window layout info for the hinge/fold and avoid placing critical
  content across a separating fold.
- Tabletop posture suits media controls or a camera preview split.
- Do not hard-code a foldable model; treat it as a window that can change size
  and shape.

## Configuration changes

- Compose with `rememberSaveable` and ViewModels survives rotation.
- An `Activity` that declares `configChanges` for everything may stop receiving
  the callback and fail to update resources; prefer letting the system recreate
  and preserving state properly.
- Test resize in split-screen and desktop freeform, where the window changes
  without a configuration change in the traditional sense.

## Verification matrix

At minimum:

- [ ] Compact portrait (phone).
- [ ] Compact landscape (short height).
- [ ] Medium width (small tablet or split-screen).
- [ ] Expanded width (tablet/desktop).
- [ ] Foldable posture if the app targets foldables (emulator or device).
- [ ] Font scale 200%.
- [ ] Dark theme.
- [ ] Keyboard open on a form screen.

For each, check: no clipped content, no overlapping bars, readable line length,
correct navigation mode, and preserved state.
