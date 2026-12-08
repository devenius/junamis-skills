# Coroutines, Flow and repositories

## Scope and dispatcher design

- `viewModelScope` for screen work that should cancel with the ViewModel.
- `lifecycleScope` (with `repeatOnLifecycle`) for UI collection tied to visibility.
- An application-level scope only for truly app-wide work that must outlive a
  screen, and it should be structured, injected and named.
- Never `GlobalScope` for feature work.

Inject dispatchers:

```kotlin
class DefaultDispatcherProvider @Inject constructor() : DispatcherProvider {
    override val io = Dispatchers.IO
    override val default = Dispatchers.Default
    override val main = Dispatchers.Main
}
```

Tests replace them with `StandardTestDispatcher`. A hard-coded
`Dispatchers.IO` is untestable in a deterministic way.

## Blocking work

```kotlin
suspend fun load(): Profile = withContext(dispatchers.io) {
    api.profile()   // or a blocking database call
}
```

Do not wrap a suspending call that is already non-blocking. Do not call
`runBlocking` on the main thread or inside a coroutine.

## Flow

- Cold `Flow` describes a stream; `StateFlow` is a hot state holder; `SharedFlow`
  is a hot event stream.
- `stateIn(scope, WhileSubscribed(5_000), initial)` for UI state that should stop
  upstream work when nobody observes it.
- `flowOn(dispatcher)` changes the upstream context; it does not affect the
  collector.
- `catch { }` handles upstream exceptions; `retry`/`retryWhen` for transient ones.
- `distinctUntilChanged()` prevents duplicate database/network emissions from
  causing extra recomposition.
- `debounce`, `flatMapLatest` for search; cancel the previous query explicitly.

Collect with lifecycle awareness:

```kotlin
val state by viewModel.uiState.collectAsStateWithLifecycle()
```

In Views: `lifecycleScope.launch { repeatOnLifecycle(STARTED) { flow.collect {} } }`.

## SharedFlow and events

`MutableSharedFlow<T>(extraBufferCapacity = 1)` can drop events under backpressure.
For navigation use a `Channel` consumed once, or model the destination in state.
Test rotation and slow collectors; a dropped event is a real bug.

## Repository boundaries

A repository is the app's data policy boundary:

```
UI -> ViewModel -> Repository -> (local source | remote source)
```

Responsibilities:

- expose domain models, not Room entities or DTOs (map at the boundary);
- choose the source of truth: database-first for offline, network-first for
  live, with an explicit policy;
- coordinate cache, retries and refresh;
- keep Android types out where practical so it is JVM-testable.

```kotlin
interface ProfileRepository {
    fun observeProfile(): Flow<Profile>
    suspend fun refresh(): Result<Profile>
}

class DefaultProfileRepository(
    private val dao: ProfileDao,
    private val api: ProfileApi,
    private val io: DispatcherProvider,
) : ProfileRepository {
    override fun observeProfile(): Flow<Profile> =
        dao.observe().map { it.toDomain() }

    override suspend fun refresh(): Result<Profile> = withContext(io.io) {
        runCatching { api.get().toEntity().also(dao::upsert) }
    }
}
```

Rules:

- One repository per aggregate or data concern, not per screen.
- No ViewModel logic in the repository, no UI state in the repository.
- Errors mapped to a domain result, not leaked as HTTP exceptions.
- Retry only idempotent calls; respect backoff.
- A fake implementing the interface is the test seam.

## Caching and offline

- Database is the single source of truth when offline matters; the UI observes it.
- A network refresh writes to the database and lets the Flow update the UI.
- Define staleness and eviction; an unbounded cache is a bug.
- Paging (`Paging 3`) for large lists; do not load everything to filter in memory.

## Testing

```kotlin
@Test
fun refresh_emits_loading_then_data() = runTest {
    val repo = FakeProfileRepository()
    val vm = ProfileViewModel(repo, StandardTestDispatcher(testScheduler))
    vm.uiState.test {
        vm.refresh()
        // assert Loading, then Data
    }
}
```

- `runTest` + `StandardTestDispatcher` for determinism.
- Turbine for Flow sequences.
- A fake data source for repositories; assert both success and error mapping.
- `Dispatchers.setMain` only when a real Main dispatcher is required.
