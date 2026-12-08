# App structure

Load when designing or reviewing modules, state ownership, dependency injection or test seams.

## Start from the change, not the pattern

Write down:

1. The user-visible outcome.
2. The state that must change to produce it.
3. The side effects involved (network, disk, Keychain, notifications, analytics).
4. Who must observe the result (one screen, several screens, an extension).

The pattern follows from those answers. A single-screen form with local validation does not need a global store. A multi-step flow with shared draft state does.

## Feature-first layout

A layout that scales without a "god module":

```
App/                     composition root, app lifecycle, environment
Features/
  Checkout/
    CheckoutFeature.swift   public entry (view + factory)
    CheckoutModel.swift     state and actions
    CheckoutService.swift   domain protocol + implementation adapter
    Views/                  small, dumb views
    Tests/                  unit and snapshot tests
Core/
  Networking/            protocol + URLSession adapter
  Persistence/           repository protocols + SwiftData/Core Data adapters
  DesignSystem/          reusable, UI-only components
Shared/                  genuinely shared value types; no dumping ground
Extensions/              widget, notification service, intents
```

Rules:

- Depend inward: `App` → `Features` → `Core` → domain value types.
- Each feature exposes a small public surface and keeps the rest `internal`.
- `Core` contains protocols and adapters, not screens.
- Extensions link a small shared module, not the whole app.

## State ownership

| State | Owner | Storage |
|---|---|---|
| Ephemeral UI (sheet open, focus, hover) | The view | `@State` |
| Screen model (loading, data, error) | One observable model | `@Observable` (iOS 17+) or `ObservableObject` |
| Shared session / draft | A store or environment object with a clear lifetime | Single instance from the composition root |
| Persisted domain data | Repository / store | SwiftData, Core Data, SQLite, files |
| Secrets and tokens | Keychain adapter | Keychain |

Never copy the same truth into a view and a model. Derive one from the other.

### `@Observable` vs `ObservableObject`

- `@Observable` (Observation framework, iOS 17+) tracks property access per view and avoids `@Published` boilerplate. Use `@State` to own it, `@Environment` or `@Bindable` to pass it.
- `ObservableObject` + `@Published` + `@StateObject`/`@ObservedObject`/`@EnvironmentObject` works on older targets and with Combine.
- Both can coexist during migration, but a single model must not be owned twice.

## MVVM without ceremony

```swift
@MainActor
@Observable
final class CheckoutModel {
    enum State { case idle, loading, loaded(Cart), failed(String) }
    private(set) var state: State = .idle
    private let service: CheckoutService

    init(service: CheckoutService) { self.service = service }

    func load() async {
        state = .loading
        do { state = .loaded(try await service.cart()) }
        catch { state = .failed(error.localizedDescription) }
    }
}
```

The view renders `state` and sends intents (`load()`). The model owns presentation state, not the database or URLSession directly.

## Unidirectional data flow without a library

```swift
struct FeatureState: Equatable { var items: [Item] = []; var isLoading = false }
enum FeatureAction { case load, loaded([Item]), failed(String) }

@MainActor
func reduce(_ state: inout FeatureState, _ action: FeatureAction) -> Effect? {
    switch action {
    case .load: state.isLoading = true; return .fetchItems
    case .loaded(let items): state.items = items; state.isLoading = false; return nil
    case .failed: state.isLoading = false; return nil
    }
}
```

Keep reducers pure and effects declarative. Execute effects in one place with an injected dependency. This gives most of TCA's testability without the dependency.

## Dependency injection

Prefer, in order:

1. **Initializer injection** for models, services and views that need a dependency now.
2. **SwiftUI environment** for cross-cutting values (clock, locale, analytics, session) with a clear scope.
3. **Composition root** that constructs the graph once.

Avoid:

- Singletons reached from deep inside features (`.shared`).
- A service locator that resolves anything from anywhere.
- Injecting a whole container when one protocol would do.

```swift
protocol CheckoutService: Sendable {
    func cart() async throws -> Cart
}

@MainActor
final class AppEnvironment {
    let checkout: CheckoutService
    let clock: any Clock<Duration>
    init(checkout: CheckoutService, clock: any Clock<Duration>) { ... }
}
```

Provide live and fake implementations. Fakes must follow the same contract, including errors and cancellation.

## Testability seams

- Domain protocol at the side-effect boundary.
- Injected clock for time and timers; never `Date()`/`Task.sleep` in tests.
- Injected UUID/ID generator when identity matters.
- Small pure functions for formatting and validation.
- Swift Testing (`import Testing`, `@Test`, `#expect`) or XCTest; pick what the project uses.
- One integration test against the real adapter (database in a temp directory, URLProtocol for networking).
- XCUITest only for navigation and critical flows, because UI tests are slow and flaky.

## Migration order

1. Add the seam and a test around existing behavior.
2. Move one responsibility out of the view.
3. Delete the old path.
4. Repeat.

Do not rewrite the whole app in one branch; keep behavior green between steps.
