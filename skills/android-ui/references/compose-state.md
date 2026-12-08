# Compose state and effects

## State hoisting

State lives at the lowest common ancestor that needs it. In practice:

```kotlin
// Stateless, reusable
@Composable
fun SearchField(
    query: String,
    onQueryChange: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    TextField(value = query, onValueChange = onQueryChange, modifier = modifier)
}

// Stateful owner
@Composable
fun SearchRoute(viewModel: SearchViewModel = hiltViewModel()) {
    val state by viewModel.uiState.collectAsStateWithLifecycle()
    SearchField(query = state.query, onQueryChange = viewModel::onQueryChange)
}
```

Rules:

- Pass values down and lambdas up; never pass `MutableState` to a child.
- A child should not depend on a ViewModel it does not need.
- `rememberSaveable` for restorable UI state; ViewModel for business state.
- Hoist only as far as needed. Over-hoisting couples screens unnecessarily.

## UI state modeling

```kotlin
sealed interface ProfileUiState {
    data object Loading : ProfileUiState
    data object Empty : ProfileUiState
    data class Error(val message: String) : ProfileUiState
    data class Content(val profile: Profile) : ProfileUiState
}
```

Explicit variants beat `isLoading`/`error`/`data` combinations that can be
illegal. When a screen genuinely shows content plus a refreshing indicator,
model that: `data class Content(val profile: Profile, val refreshing: Boolean)`.

Collect with lifecycle awareness:

```kotlin
val state by viewModel.uiState.collectAsStateWithLifecycle()
```

`collectAsState()` keeps collecting while the composable is in composition,
even when the app is in the background. Prefer the lifecycle-aware variant.

## Recomposition

What causes it: a parameter changed, a state read changed, or the parent
recomposed and the child is not skippable.

What to check:

- **Stability.** Unstable types (mutable collections, lambdas capturing unstable
  values) prevent skipping. Use immutable models and stable lambdas.
- **Reads.** Read state as late as possible: pass a lambda `() -> Int` instead of
  `Int` when only a child needs it.
- **Keys.** `items(items, key = { it.id })` prevents wrong reuse and reduces
  churn.
- **Derived state.** `derivedStateOf` for a value computed from frequently
  changing state.

Measure with the Layout Inspector recomposition counts or a test that records
composition counts; do not add `remember` blindly.

## `remember` and `rememberSaveable`

```kotlin
var expanded by rememberSaveable { mutableStateOf(false) } // survives rotation
val formatter = remember { DateTimeFormatter.ISO_DATE }     // survives recomposition
```

`remember` is lost on configuration change and process death. `rememberSaveable`
needs a `Saver` for custom types and stores in the saved instance state bundle:
keep it small and `Parcelable`/primitive.

## Effects

```kotlin
LaunchedEffect(userId) { viewModel.load(userId) }          // when key changes

DisposableEffect(listenerOwner) {                          // with cleanup
    listenerOwner.add(listener)
    onDispose { listenerOwner.remove(listener) }
}

val scope = rememberCoroutineScope()                        // from event handlers
Button(onClick = { scope.launch { snackbar.show() } })

val latest by rememberUpdatedState(onTimeout)               // current callback
LaunchedEffect(Unit) { delay(5_000); latest() }
```

Anti-patterns:

- `LaunchedEffect(Unit) { state = compute() }` to derive state: derive it instead.
- Missing or unstable keys, so the effect restarts every frame.
- `GlobalScope` inside a composable.
- Starting a coroutine directly in the composable body.

## Lists

```kotlin
LazyColumn {
    items(users, key = { it.id }, contentType = { "user" }) { user ->
        UserRow(user)
    }
}
```

`contentType` helps reuse across heterogeneous lists. Avoid nesting a
`LazyColumn` inside a `Column` with unbounded height; give it a bounded size or
use a single lazy layout.

## Testing

```kotlin
composeTestRule.setContent { SearchField(query = "hi", onQueryChange = {}) }
composeTestRule.onNodeWithText("hi").assertIsDisplayed()
composeTestRule.onNodeWithContentDescription("Search").performClick()
```

Assert semantics and behavior, not implementation. For flows, use a
`StandardTestDispatcher`. For screenshots, test at compact and expanded widths.
