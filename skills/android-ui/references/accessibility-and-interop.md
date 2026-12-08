# Accessibility and interop

## Accessibility is a correctness requirement

An inaccessible app is broken for users of TalkBack, switch access, large fonts
and keyboard navigation. Lint finds some issues; only a TalkBack walkthrough
finds the rest.

## Semantics in Compose

```kotlin
Icon(
    imageVector = Icons.Default.Search,
    contentDescription = "Search",      // meaningful
)
Icon(
    imageVector = Icons.Default.Star,
    contentDescription = null,          // decorative
)
```

- `contentDescription` for meaning; `null` for decoration.
- `Modifier.semantics { role = Role.Button; onClick(label = "Open") { ... ; true } }`
  when a custom component acts like a control.
- `mergeDescendants = true` groups a row into one focusable element.
- `testTag` is for tests, not accessibility.
- Do not put a description on a container that duplicates its children.
- State descriptions: use `stateDescription` for toggles and progress.

```kotlin
Row(
    Modifier
        .semantics(mergeDescendants = true) { role = Role.Button }
        .clickable(onClick = open)
) { Text(title); Text(subtitle) }
```

## Touch targets and focus

- Minimum 48x48dp interactive area, even if the icon is 24dp: use
  `Modifier.minimumInteractiveComponentSize()` or padding.
- Logical focus order follows composition order; fix it with
  `Modifier.focusOrder`/`traversalIndex` when needed.
- Keyboard and D-pad navigation: everything clickable should be focusable.
- Visible focus indication for hardware keyboards.

## Font scale and contrast

- Use `sp` for text; test at 200% font scale.
- Avoid fixed-height containers that clip scaled text.
- Contrast: 4.5:1 for body text, 3:1 for large text and UI components.
- Do not convey meaning by color alone (add icon, text or shape).

## TalkBack testing

```text
Settings > Accessibility > TalkBack > On
```
Then navigate with swipe gestures and check:

- Every control is announced with a useful label and role.
- Focus order matches visual order.
- No unlabeled clickable area.
- Announcements are not duplicated ("Search, button, button").
- State changes (loading, error) are announced when relevant, via live regions
  or state descriptions.

Espresso/Compose tests can assert semantics, but a human TalkBack pass is the
real check.

## Reducing motion

Respect `LocalAccessibilityManager` / system animation scale where relevant.
Avoid essential information carried only by animation.

## Compose in Views

```kotlin
val composeView = ComposeView(context).apply {
    setContent { AppTheme { ProfileScreen() } }
}
container.addView(composeView)
```

- Set the composition strategy to survive recycling if used in a RecyclerView:
  `setViewCompositionStrategy(ViewCompositionStrategy.DisposeOnViewTreeLifecycleDestroyed)`.
- Provide the correct `ViewTreeLifecycleOwner`/`ViewTreeSavedStateRegistryOwner`
  if the host does not (Fragments and Activities do).
- One owner for state: the Fragment or the Composable, not both.

## Views in Compose

```kotlin
AndroidView(
    factory = { context -> MapView(context) },
    update = { map -> map.moveCamera(...) },
    modifier = Modifier.fillMaxWidth().height(240.dp),
)
```

- `factory` creates once; `update` runs on recomposition.
- Release resources in `onRelease`.
- Do not read Compose state inside the View and write it back in a loop.
- Measure: `AndroidView` is a black box for Compose's layout; give it a bounded size.

## Fragments hosting Compose

- Use `by viewModels()` for the Fragment's ViewModel and pass state into Compose.
- `viewLifecycleOwner` matters for collection in the Fragment.
- Remove the XML layout only when the whole screen is migrated.

## Checklist

- [ ] Every interactive element labeled, with a role.
- [ ] Decorative images have `null` description.
- [ ] Touch targets ≥ 48dp.
- [ ] Focus order sane with keyboard/TalkBack.
- [ ] 200% font scale does not clip.
- [ ] Contrast passes in light and dark.
- [ ] State changes announced.
- [ ] Interop has one state owner and released resources.
