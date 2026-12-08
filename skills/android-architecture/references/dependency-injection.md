# Dependency injection

## What DI must buy

1. A single composition root.
2. Explicit lifetimes.
3. Test replacement without editing production code.
4. No service locator hiding in static state.

The framework is secondary. Hilt, Koin and manual construction all satisfy the
goal if these hold.

## Hilt

Hilt generates a dependency graph at compile time, so graph errors fail the
build rather than the app.

```kotlin
@HiltAndroidApp
class App : Application()

@Module
@InstallIn(SingletonComponent::class)
object DataModule {
    @Provides @Singleton
    fun okHttp(): OkHttpClient = OkHttpClient.Builder().build()
}

@AndroidEntryPoint
class MainActivity : ComponentActivity() { /* ... */ }

@HiltViewModel
class ProfileViewModel @Inject constructor(
    private val repository: ProfileRepository,
) : ViewModel()
```

Component lifetimes:

| Component | Lifetime | Use for |
|---|---|---|
| `SingletonComponent` | Application | clients, databases, repositories |
| `ActivityRetainedScoped` | Across config changes | state that must outlive rotation but not the app |
| `ActivityComponent` | Activity | activity-bound dependencies |
| `ViewModelComponent` | ViewModel | per-screen collaborators |
| `FragmentComponent` / `ViewComponent` | Fragment / View | view-bound dependencies |

Rules:

- Scope to match lifetime, not convenience. A singleton holding an Activity is
  a leak.
- Use `@Binds` with an interface implementation; use `@Provides` for library
  types.
- Qualifiers (`@Named`, custom annotations) for two instances of the same type.
- Test replacement: `@TestInstallIn` replaces a module, or `@UninstallModules`
  plus a test module. `HiltAndroidTest` for instrumentation.

## Koin

Koin resolves at runtime, which is flexible but fails late.

```kotlin
val appModule = module {
    single { OkHttpClient() }
    single<ProfileRepository> { ProfileRepositoryImpl(get()) }
    viewModel { ProfileViewModel(get()) }
}
```

Rules:

- Group modules by feature or layer, never one giant file.
- Prefer constructor injection even with Koin.
- Add `checkModules()` or a startup verification test; a missing binding is a
  runtime crash otherwise.
- `single`, `factory`, `scoped` map to lifetimes; misuse is the same leak risk.
- Replace with `loadModules` in tests or `verification` for host tests.

## Manual DI

For small apps, an `AppContainer` created in `Application` is honest and fast:

```kotlin
class AppContainer(app: Application) {
    val database by lazy { AppDatabase.create(app) }
    val profileRepository: ProfileRepository by lazy { ProfileRepositoryImpl(database.profileDao()) }
}
```

Cost: you write the wiring. Benefit: no annotation processing, no codegen, easy
to read and to replace in tests. Use it when the graph is small or when build
time is the dominant pain.

## Anti-patterns

- Service locator (`object Graph { lateinit var client }`) with mutable statics.
- Injecting the whole `Application` or `Context` where a narrow dependency would do.
- Scoping everything singleton "to be safe".
- Hiding a test-only fake in the production graph.
- Two DI frameworks in one app without an explicit migration reason.

## Verification

- Hilt: `./gradlew :app:assembleDebug` proves the graph compiles; add a
  `@HiltAndroidTest` for runtime scoping.
- Koin: a module-verification test, plus a startup smoke.
- Manual: a unit test that builds the container with fakes.
- In all cases: one test that replaces a dependency and observes the difference.
