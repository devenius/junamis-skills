# Material 3 and navigation

## Material 3 theming

```kotlin
@Composable
fun AppTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    dynamicColor: Boolean = true,
    content: @Composable () -> Unit,
) {
    val colorScheme = when {
        dynamicColor && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S -> {
            val context = LocalContext.current
            if (darkTheme) dynamicDarkColorScheme(context) else dynamicLightColorScheme(context)
        }
        darkTheme -> DarkColorScheme
        else -> LightColorScheme
    }
    MaterialTheme(colorScheme = colorScheme, typography = AppTypography, content = content)
}
```

- Use color roles (`primary`, `surface`, `onSurface`, `error`), not raw hex.
- Dynamic color is available on Android 12+; provide a brand fallback.
- Prefer expressive typography tokens over ad-hoc `fontSize`.
- Material 3 is current; Material 2 is deprecated. Migrate components, not just imports.
- Scaffold + `TopAppBar` + `SnackbarHost` give structure; avoid custom chrome until needed.

## Component choice

| Need | Use | Avoid |
|---|---|---|
| Primary action | `Button` | A clickable `Text` |
| Secondary | `OutlinedButton` / `TextButton` | Multiple equal primary buttons |
| Choice | `FilterChip`, `SegmentedButton` | Custom toggles without semantics |
| Destructive | `Button` with error colors + confirmation | Silent destructive action |
| List row | `ListItem` or a custom row with semantics | Nested clickable surfaces |
| Loading | `CircularProgressIndicator` / skeleton | Nothing, which looks frozen |
| Empty | Explicit empty state with an action | A blank screen |
| Navigation | `NavigationBar` (compact), `NavigationRail`/drawer (expanded) | Bottom bar on tablets by default |

Every component must have a state for disabled, pressed, focused and error where
relevant.

## Navigation: 2 vs 3

| | Navigation Compose (Nav2) | Navigation 3 |
|---|---|---|
| Model | `NavHost` + graph + `NavController` | You own a back stack list of keys; `NavDisplay` renders it |
| Back stack | Internal to the controller | Explicit in your state |
| Compose integration | Good | Designed for Compose |
| Adaptive layouts | More work | Scene strategies show multiple entries |
| Maturity | Long-standing, stable 2.10.x | Stable 1.2.2 (2026-12-08) |
| Use when | Existing project, Fragments, deep-link graph already built | New Compose-first app, or you want explicit back-stack state |

Do not migrate navigation as part of an unrelated screen change. If the project
uses Nav2, write Nav2 code; if it uses Nav3, use Nav3.

## Designing the back stack

- Each entry has a stable key (often a serializable type) and resolves to content.
- Decide what back does from every screen, including after a deep link.
- Avoid duplicate destinations in the stack; use `popUpTo`/remove semantics.
- Bottom navigation should switch top-level sections, not stack them endlessly.
- Auth: a signed-out deep link should land on login and then the destination,
  not bypass it.
- Handle the predictive-back gesture: no lost state, no double pop.

Nav2 sketch:

```kotlin
NavHost(navController, startDestination = HomeRoute) {
    composable<HomeRoute> { HomeScreen(onOpen = { id -> navController.navigate(DetailRoute(id)) }) }
    composable<DetailRoute> { entry -> DetailScreen(entry.toRoute<DetailRoute>()) }
}
```

Nav3 sketch:

```kotlin
val backStack = rememberNavBackStack(HomeKey)
NavDisplay(
    backStack = backStack,
    entryProvider = entryProvider {
        entry<HomeKey> { HomeScreen(onOpen = { id -> backStack.add(DetailKey(id)) }) }
        entry<DetailKey> { key -> DetailScreen(key.id) }
    },
)
```

Check the exact API for the installed Navigation 3 version; it is still evolving.

## Deep links

The manifest declares filters (see `android-platform`); the in-app router maps a
URI to a destination. Keep one router and reuse the same destinations as normal
navigation. Test cold start, warm start, and already-on-screen.

## Adaptive navigation

- Compact: bottom bar, single pane.
- Medium/expanded: navigation rail or permanent drawer; list-detail.
- Foldables: respect the fold/hinge and posture; do not place content across it.
- Use the Material 3 adaptive libraries rather than branching on device model.

## Verification

- Back from every screen and from a deep link.
- Rotation and process death preserve the current destination.
- Bottom-nav switching does not grow the back stack unbounded.
- TalkBack announces the destination and the back affordance.
- Test on compact and expanded widths.
