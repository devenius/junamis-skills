# State holders and UI state

## The invariant

UI is a function of state. State has one owner. Events flow up; state flows down.
The pattern label (MVVM, MVI, UDF) is a description of how strictly you enforce
that, not a goal in itself.

## Modeling UI state

Prefer one immutable state type per screen:

```kotlin
data class ProfileUiState(
    val isLoading: Boolean = false,
    val profile: Profile? = null,
    val error: UiError? = null,
)
```

Rules that prevent most state bugs:

- Make illegal combinations unrepresentable where it is cheap: a sealed
  `Content` state (`Loading`, `Empty`, `Data`, `Error`) beats four booleans.
- Expose `StateFlow<ProfileUiState>` read-only; keep `MutableStateFlow` private.
- Derive, do not duplicate: if it can be computed from other state, compute it.
- Keep domain models out of the UI only when the mapping adds value; a pointless
  copy layer is also a cost.

## MVVM

`ViewModel` holds state and exposes it; the UI observes and sends events. It fits
screens with fairly independent fields and a team that already knows it.

```kotlin
class ProfileViewModel(
    private val repository: ProfileRepository,
) : ViewModel() {
    private val _uiState = MutableStateFlow(ProfileUiState())
    val uiState: StateFlow<ProfileUiState> = _uiState.asStateFlow()

    fun refresh() = viewModelScope.launch {
        _uiState.update { it.copy(isLoading = true, error = null) }
        runCatching { repository.profile() }
            .onSuccess { p -> _uiState.update { it.copy(profile = p, isLoading = false) } }
            .onFailure { e -> _uiState.update { it.copy(error = e.toUiError(), isLoading = false) } }
    }
}
```

Watch for: many independent flows, logic spread across public functions, and
events that are really state.

## MVI / reducer

Actions are the only input; a pure reducer maps `(state, action) -> state`.

```kotlin
sealed interface ProfileAction {
    data object Refresh : ProfileAction
    data class Loaded(val profile: Profile) : ProfileAction
    data class Failed(val error: UiError) : ProfileAction
}

fun ProfileUiState.reduce(action: ProfileAction): ProfileUiState = when (action) {
    ProfileAction.Refresh -> copy(isLoading = true, error = null)
    is ProfileAction.Loaded -> copy(profile = action.profile, isLoading = false)
    is ProfileAction.Failed -> copy(error = action.error, isLoading = false)
}
```

Benefits: deterministic transitions, easy tests, one state object. Costs: each
screen needs boilerplate, reducers grow into god objects, and effects need a
separate channel. Use it when actions genuinely interact; not for a form with
three fields.

## UDF without a reducer

Compose itself encourages UDF: pass state down, lambdas up, hoist state to the
lowest common ancestor that needs it. A ViewModel is optional for purely local
state. Choose this when the screen is simple and the ceremony of MVI would
obscure it. Enforce the direction in review.

## One-off events

There are two legitimate models:

- **Queued event** (`Channel<Event>` consumed once) for navigation, snackbars,
  toasts. Risk: lost on config change if not buffered correctly, or replayed.
- **State-backed message** (a field in UI state cleared by the UI) for things
  that should survive rotation and be idempotent.

Pick one per screen and document it. Do not mix both for the same event.

## SavedStateHandle and process death

Persist only what cannot be recomputed: the current query, a selected id, a
draft. Use typed keys and default values.

```kotlin
class SearchViewModel(
    private val handle: SavedStateHandle,
    private val repository: SearchRepository,
) : ViewModel() {
    private val query = handle.getStateFlow("query", "")
}
```

Do not persist large objects, tokens, or a whole screen state.

## Testability checklist

- Constructor-injected dependencies, no Android statics in the ViewModel.
- Dispatchers injected; tests use `StandardTestDispatcher`.
- A fake repository implementing the interface, not a mock of a concrete class.
- State sequences asserted with `Turbine` or `toList`.
- Time controlled by `TestCoroutineScheduler`.
- One test per transition: loading, success, empty, error, retry.
