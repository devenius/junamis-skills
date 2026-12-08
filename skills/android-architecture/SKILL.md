---
name: android-architecture
description: "Use for Android app structure and state design: module boundaries, choosing MVVM, MVI or unidirectional data flow, ViewModel and lifecycle ownership, dependency injection with Hilt or Koin, coroutines and Flow, repositories, and making the result testable. Owns architecture decisions inside an Android app; defers generic mobile method to mobile-architecture and language semantics to kotlin."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: android
  category: mobile-desktop
  kind: capability
---

# Android architecture

## Purpose and activation

Architecture is the set of boundaries that decide where state lives, who owns
its lifetime, and what can be tested without a device. On Android those
boundaries are shaped by the framework: configuration changes destroy and
recreate UI, processes can be killed in the background, and a `ViewModel` is the
one surviving holder scoped to a destination or an activity.

This skill produces a defensible state architecture: named owners for UI state,
a data layer with repositories, a dependency-injection composition root, and a
test plan that runs most logic on the JVM.

Activate when:

- state is duplicated, leaks across screens, or survives when it should not;
- the app needs a module split or an existing one is tangled;
- the team is choosing between MVVM, MVI or unidirectional data flow (UDF);
- `ViewModel`, `SavedStateHandle`, lifecycle or `StateFlow` ownership is unclear;
- Hilt or Koin setup, scoping or test replacement is the problem;
- coroutine scope, dispatcher or Flow collection is causing stale UI or leaks;
- repositories mix network, database and domain logic;
- a feature is hard to unit test because Android types are everywhere.

## When not to use

- A single Composable's layout, recomposition or accessibility: `android-ui`.
- Manifest, permissions, WorkManager, notifications, storage: `android-platform`.
- Gradle variants, signing or Play rollout: `android-release`.
- Pure Kotlin language or coroutine semantics: `kotlin`, `kotlin-language`,
  `kotlin-coroutines`.
- Cross-platform product architecture: `mobile-architecture`; this skill owns
  the Android realization.
- Backend API design: the backend or `api-design` skills.

## Project discovery

Establish these before proposing a shape.

| Area | Evidence to collect |
|---|---|
| Modules | `settings.gradle(.kts)`, module `build.gradle(.kts)`, convention plugins, dependency graph |
| UI | Compose/Views/mixed; `ViewModel` usage; `collectAsStateWithLifecycle`; navigation library and back-stack owner |
| State model | `StateFlow`, `SharedFlow`, `LiveData`, `Channel`, sealed UI state, event patterns |
| Lifecycle | `viewModelScope`, `lifecycleScope`, `repeatOnLifecycle`, `SavedStateHandle`, process-death handling |
| DI | Hilt (`@HiltAndroidApp`, modules, scopes, `@InstallIn`) or Koin modules, or manual factories |
| Async | coroutines version, dispatchers injected or hard-coded, `Flow` operators, `flowOn`, supervisor scopes |
| Data | repository interfaces, data sources, Room/Retrofit, mappers, caching, single source of truth |
| Testing | unit, Robolectric, instrumentation; fakes vs mocks; `kotlinx-coroutines-test`; Turbine |
| Versions | Kotlin, coroutines, Lifecycle, Hilt/Koin, navigation; record from the catalog |
| Acceptance | The observable behavior and the layer where it must be proven |

If the UI toolkit or DI framework is unknown, say so and read the build files
before recommending either.

## Workflow

1. **State the outcome.** What decision or behavior must be true, and what is
   currently painful? "State is duplicated across two ViewModels" is specific;
   "use MVI" is not.
2. **Map current ownership.** For each screen: who creates the state, who
   mutates it, who observes it, and how long it lives. Draw the actual graph,
   including navigation and process death.
3. **Choose the pattern by constraint, not fashion.** Use the decision table
   below. Record why the alternatives lose for this project.
4. **Set module boundaries.** Separate UI, state holder, domain and data only
   where a boundary buys independence or build time. Avoid a layer per folder
   with no rule.
5. **Define the state contract.** One immutable UI state type per screen where
   practical, explicit events/intents, and a stated policy for one-off effects.
6. **Wire DI explicitly.** Every dependency has an owner and a scope. Test
   replacements must be possible without editing production classes.
7. **Make concurrency structured.** Inject dispatchers, cancel with the scope,
   collect Flow with lifecycle awareness, and avoid exposing mutable state.
8. **Prove it with tests.** JVM tests for ViewModels and repositories; a fake
   data source; a device test only where Android behavior is the subject.
9. **Report.** State the chosen pattern, rejected alternatives, module changes,
   test evidence and untested risks.

## Pattern selection

| Pattern | Fits when | Costs | Avoid when |
|---|---|---|---|
| MVVM with `StateFlow` | A screen has a clear state holder and mostly independent updates; team is familiar; Compose reads state directly | Events and one-off effects need a policy; state can fragment across several flows | The screen has complex, order-dependent transitions that need an auditable event log |
| MVI / reducer | Actions are many and interdependent; you want a single state object, deterministic transitions and time-travel/debuggable history | More ceremony per screen; reducers can become a god object | The screen is trivial or CRUD with independent fields |
| UDF without a formal reducer | You want one-way data flow (event up, state down) but not a full MVI framework | Discipline must be enforced by review; no built-in event log | The team needs strict guarantees or generated scaffolding |

Whatever the label, the invariants matter more: single source of truth,
immutable state out, events in, no UI mutation from a background thread.

## Correctness, security and operations

**Correctness.** Expose read-only state (`StateFlow<UiState>`), keep mutable
state private, and mutate only in the state holder. Model loading, empty, error
and content explicitly. Decide whether events are queued (`Channel`) or state
(`SharedFlow` with replay 0); a lost event and a repeated event are different
bugs. Handle process death with `SavedStateHandle` for the minimum restorable
state, not the whole cache.

**Lifecycle.** `viewModelScope` cancels when the ViewModel clears, not when the
screen stops. Collect UI flows with
`collectAsStateWithLifecycle` or `repeatOnLifecycle(STARTED)` so work stops when
the UI is not visible. Never hold an Activity, Fragment, View or Context in a
ViewModel; use `AndroidViewModel` only for application context when truly needed.

**Concurrency.** Inject dispatchers instead of calling `Dispatchers.IO` inline.
Use `withContext` for blocking work, `flowOn` for upstream context, and
`SupervisorJob` only where independent failures are intended. Prefer structured
concurrency; a global scope for feature work is a leak.

**Dependency injection.** Hilt scopes (`@Singleton`, `@ActivityRetainedScoped`,
`@ViewModelScoped`) should match lifetime, not convenience. Koin requires
explicit module organization and can fail at runtime rather than compile time.
Manual DI is valid for small apps; whatever the choice, test seams are the point.

**Security and privacy.** Repositories are where data classification lives:
do not log tokens or personal data, keep secrets out of `BuildConfig`, and make
the cache policy explicit (what is stored, encrypted, backed up). Authorization
belongs on the server; a hidden screen is not access control.

**Performance.** A state holder that emits on every keystroke, or a Flow that
queries the database per emission, is an architecture cost. Use
`stateIn(WhileSubscribed(...))`, `distinctUntilChanged`, and paging for large
sets. Measure before claiming an improvement. Keep one composition root, keep
debug-only fakes out of release, and record which dispatcher and scope owns each
long-running job so a crash report maps back to code.

Version-dependent advice: Kotlin 2.5.0 (2026-12-02), kotlinx.coroutines 1.11.0
and Lifecycle 2.11.1 are current as of 2026-12-08. Coroutine and lifecycle APIs
change across minors; verify against the project's resolved versions.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| State duplicated in ViewModel and Composable | Pick one owner (usually the ViewModel), expose immutable state, and delete the copy. |
| Flow collected without lifecycle | Use `collectAsStateWithLifecycle` or `repeatOnLifecycle`; work should stop when the UI is not visible. |
| One-off event lost or replayed | Choose `Channel` for queued events or modeled state for repeatable messages; test rotation and process death. |
| ViewModel holds Context/View | Move Android dependencies behind interfaces or use application context; the leak outlives the screen. |
| Repository is a second ViewModel | Split data access from domain decisions; keep mapping and policy in one place. |
| DI graph unreadable | Name scopes by lifetime, flatten modules by feature, prefer constructor injection. |
| `GlobalScope` or ad-hoc dispatchers | Replace with structured scopes and injected dispatchers; test with virtual time. |
| Pattern cargo-culting | Keep the invariants and drop the ceremony; an unreadable reducer is not architecture. |
| Untested claim | Report the tests that ran and the ones that did not; a compile is not proof of lifecycle behavior. |

## Verification and completion criteria

```bash
./gradlew :feature:<name>:testDebugUnitTest
./gradlew :app:testDebugUnitTest
./gradlew :app:lintDebug
./gradlew :app:connectedDebugAndroidTest   # only if device behavior is the subject
```

Useful evidence: a ViewModel test with `StandardTestDispatcher` and a fake
repository; a Turbine assertion on the state sequence; a rotation/process-death
scenario; a DI test that builds the graph; a leak check for a screen that starts
and stops.

Complete when:

- the current state ownership is mapped and the target ownership is stated;
- the chosen pattern and rejected alternatives are justified by constraints;
- module boundaries have a rule, not just names;
- the state contract is immutable, single-source and lifecycle-aware;
- DI scopes match lifetimes and test replacement works;
- dispatchers and coroutine scopes are explicit;
- repository boundaries separate data sources from policy;
- JVM tests cover the state logic and the untested device behavior is listed.

## Related first-party skills

- `android` — family entry point for baseline discovery and child selection.
- `android-ui` — when the question is how Compose consumes the state.
- `android-platform` — when storage, workers or permissions shape the data layer.
- `android-release` — when build variants or DI configuration affect shipping.
- `kotlin`, `kotlin-language`, `kotlin-coroutines` — language, Flow and coroutine
  semantics rather than Android lifecycle.
- `mobile`, `mobile-architecture` — cross-platform architecture method.
- `testing`, `testing-unit`, `testing-integration` — test strategy and levels.
- `software-architecture`, `software-architecture-architecture-decisions` —
  module and decision-record method.
- `security-secrets`, `authentication` — when tokens or sessions are involved.

## External recommendations

none. `catalog/external-skills.yaml` has no verified Android architecture entry.
Use the official Android and Kotlin documentation cited below. Never install or
bundle a third-party skill.

## Sources

- Android Developers, *Guide to app architecture* and *ViewModel overview*:
  https://developer.android.com/topic/architecture. Accessed 2026-12-08.
- Android Developers, *State production and state holders*:
  https://developer.android.com/topic/architecture/ui-layer/state-production.
  Accessed 2026-12-08.
- Android Developers, *Dependency injection with Hilt*:
  https://developer.android.com/training/dependency-injection/hilt-android.
  Accessed 2026-12-08.
- Kotlin, *Kotlin releases* (2.5.0, 2026-12-02):
  https://kotlinlang.org/docs/releases.html. Accessed 2026-12-08.
- kotlinx.coroutines 1.11.0 release:
  https://github.com/Kotlin/kotlinx.coroutines/releases. Accessed 2026-12-08.
- AndroidX stable versions (Lifecycle 2.11.1):
  https://developer.android.com/jetpack/androidx/versions/stable-channel.
  Accessed 2026-12-08.
- The project's build files and version catalog are authoritative.

## Reference map

| File | Load when |
|---|---|
| [App modules](references/app-modules.md) | Splitting or reading a multi-module Android app and deciding dependency direction |
| [State holders and UI state](references/state-holders-and-ui-state.md) | Choosing MVVM/MVI/UDF, modeling UI state, events, SavedStateHandle and testability |
| [Dependency injection](references/dependency-injection.md) | Setting up or debugging Hilt/Koin/manual DI, scopes and test replacement |
| [Coroutines, Flow and repositories](references/coroutines-flow-repositories.md) | Dispatcher and scope design, Flow collection, repository boundaries and caching |
| [Sources](references/sources.md) | Checking the exact version, URL and date behind an architecture claim |
