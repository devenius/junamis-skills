---
name: ios-architecture
description: "Use when iOS app structure, state ownership, concurrency or dependency boundaries are the problem: choosing MVVM, TCA or a unidirectional-data-flow alternative, splitting app and feature modules, injecting dependencies, adopting async/await and actors with correct main-actor isolation, and drawing persistence and testability seams. Covers SwiftUI and UIKit lifecycles; not the visual design of a screen, Apple capability wiring, signing, or generic mobile or Swift-language method."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ios
  category: mobile-desktop
  kind: capability
---

# iOS architecture

## Purpose and activation

Architecture on iOS is mostly about who owns state, where isolation boundaries sit, and what can be tested without a device. Frameworks change; those decisions outlive them. The recurring failures are a view that owns business logic, a singleton that hides a dependency, a model mutated from several tasks, and a "testable" design that only tests mock interactions with no real seam.

The outcome is a structure with explicit ownership: features and their boundaries named, state owned by one place, dependencies injected rather than reached for, concurrency isolation stated, persistence behind a boundary, and tests that can run headless.

Activate when:

- the app or module structure is being designed, split or reviewed;
- a team is choosing between MVVM, TCA, a Redux-like UDF, or plain SwiftUI state;
- dependencies are global singletons or reached through a service locator;
- Swift Concurrency adoption, actor isolation or `@MainActor` errors shape the work;
- state is duplicated between view, model and persistence;
- testability is the stated goal ("we cannot test this view model").

Deactivate once the task is only a view's appearance (`ios-ui`), only a system capability (`ios-platform`), or only language semantics (`swift-concurrency`, planned).

## When not to use

- Layout, navigation presentation or accessibility: use `ios-ui`.
- Keychain, notifications, background tasks, deep links, widgets or URLSession: use `ios-platform`.
- Signing, TestFlight or App Store submission: use `ios-release`.
- Cross-platform product architecture that is not Apple-specific: use `mobile-architecture`.
- Pure Swift language questions (value semantics, protocols, result builders): use `swift-language` (planned).
- Concurrency semantics with no app boundary: use `swift-concurrency` (planned).

## Project discovery

Establish these before proposing a structure:

| Area | Evidence to collect |
|---|---|
| UI stack | SwiftUI, UIKit or mixed; hosting controllers and representables; `@main` App vs app/scene delegate. |
| Toolchain | `xcodebuild -version`, Swift language mode (`SWIFT_VERSION`), strict-concurrency setting, deployment target. |
| Targets/modules | App, extensions, widgets, watch app, local packages, frameworks; dependency graph between them. |
| State today | `@State`, `@Binding`, `@Observable`, `ObservableObject`, `@Environment`, singletons, global stores. |
| Dependencies | Direct construction, singletons, environment injection, DI container, third-party libraries. |
| Concurrency | async/await adoption, actors, `@MainActor` annotations, `Task` usage, Combine, callbacks, GCD. |
| Persistence | SwiftData, Core Data, SQLite/GRDB, files, UserDefaults, Keychain; who reads and writes. |
| Tests | XCTest vs Swift Testing, UI tests, fakes, snapshot tests, what is currently untested. |
| Constraints | Team size, release cadence, minimum iOS, performance limits, existing conventions. |

If the deployment target or language mode is unknown, stop; the available concurrency features depend on it (for example, the Observation macro requires iOS 17+, while `ObservableObject` works earlier).

## Workflow

1. **Name the outcome and the pain.** "Feature boundaries are unclear" and "the view model is untestable" need different changes. Write one sentence with an observable improvement.
2. **Map the current structure.** Produce a small graph of targets, features and state owners. Note where a view directly talks to persistence or the network.
3. **Choose the smallest structure that fits.** For a small app, feature folders plus a clear model layer may beat a framework. For a large, multi-team app, explicit modules and a unidirectional flow may pay for themselves.
4. **Pick the state model.** Decide per feature, not as a religion: local view state, an observable reference model, or a store with actions and reducers.
5. **Draw dependency seams.** Inject protocols or concrete types through initializers or the SwiftUI environment; keep a single composition root. Do not hide dependencies behind singletons or a global locator.
6. **State the isolation model.** Which types are `@MainActor`, which are actors, what is `Sendable`, where tasks are created and cancelled. Make the boundary explicit before writing async code.
7. **Put persistence behind a boundary.** Repositories or stores own reads/writes; views and view models do not import the database framework directly.
8. **Write the test at the seam.** Prefer fast tests over a fake at the boundary; add an integration test for the real adapter; reserve UI tests for navigation and critical flows.
9. **Verify.** Build and run the test suite; record what could not be tested without a device.
10. **Report.** State the chosen structure, rejected alternatives, isolation decisions, test evidence and residual risk.

### State-model comparison

| Model | Fits when | Costs | Watch for |
|---|---|---|---|
| SwiftUI local state (`@State`, `@Binding`) | Small screens, purely presentational state | Logic migrates into views as they grow | Views owning business rules |
| MVVM with `@Observable`/`ObservableObject` | Conventional teams, screen-level models, good UIKit interop | Model layer can become a god object; easy to duplicate state | Two sources of truth; untestable UIKit coupling |
| TCA (external library) | Large app, strong reducer composition, exhaustive testing, shared state | Steep learning curve, library coupling, boilerplate | Overusing it for trivial screens; migration cost |
| Redux/UDF without a library | Medium-large app, explicit actions, serializable state | Reducer/action boilerplate; side-effect plumbing is yours | Effects escaping the reducer; state bloat |
| Domain-driven feature modules | Multiple teams or long-lived codebase | Build-graph and interface overhead | Circular dependencies; leaking UI into domain |

Choose TCA or another library only after checking whether it is already a dependency. Never add a third-party architecture framework as a side effect.

### Module and dependency rules

- Depend inward: UI → feature logic → domain → infrastructure protocols. Infrastructure implements domain protocols.
- One composition root (app target) constructs concrete dependencies.
- Feature modules expose a small public surface; keep models and implementation internal.
- Extensions and widgets are separate processes: share through app groups and a deliberately small shared module, not by linking the whole app.
- Avoid a "Common" or "Utils" module with no owner; it becomes a cycle magnet.

## Correctness, security and operations

**Concurrency correctness.** Under Swift 6 language mode, isolation violations are errors. `@MainActor` for UI-bound state; `actor` for mutable state shared across tasks; `Sendable` for values crossing boundaries. Prefer structured concurrency (`async let`, `TaskGroup`, `.task`) over detached tasks. Unstructured `Task` must be stored and cancelled with its owner. Do not silence diagnostics with `@unchecked Sendable` or blanket `@MainActor`.

**Lifecycle.** SwiftUI views are values and may be recreated; do not start work in `init` without an owner. Use `.task`/`.task(id:)` for cancellable work tied to appearance. UIKit controllers own their lifecycle; clean up observers and tasks in `deinit`/`viewDidDisappear` as appropriate.

**Data boundaries.** Keep secrets in the Keychain, not in the model or `UserDefaults`. Persistence writes should be explicit and transactional where the store supports it. A background context or actor must not hand non-`Sendable` managed objects across isolation domains; pass identifiers or value snapshots.

**Security.** Authorization belongs on the server; a hidden button is not access control. Validate deep-link and pasteboard input before acting on it. Do not log tokens or personal data.

**Performance.** Architecture can add hops. Measure before and after; avoid unnecessary redraws from overly broad observable state, and split models by screen or feature.

Version-dependent advice: Observation (`@Observable`) needs iOS 17+; `NavigationStack` needs iOS 16+; Swift 6 mode is available from Xcode 16 onward. Check the deployment target before recommending any of them.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| View owns networking/persistence | Extract a model or store; inject a protocol; move the side effect behind the boundary. |
| Two sources of truth | Choose one owner, make the other derived; delete the duplicate state. |
| Singleton hides a dependency | Introduce initializer injection at the composition root; keep a singleton only for genuinely process-wide services. |
| `@MainActor` sprayed everywhere | Map isolation first; annotate the UI boundary, use actors for shared mutable state, pass `Sendable` values. |
| `@unchecked Sendable` everywhere | Replace with a real design: actor isolation, immutable value types, or a documented invariant plus tests. |
| Task outlives view | Use `.task` or store and cancel the task; do not fire-and-forget from a view body. |
| Managed object passed across actors | Pass `NSManagedObjectID` or a value struct; re-fetch on the owning context. |
| Framework chosen before problem | Write the state and dependency map first; choose the lightest model that fits. |
| "Tested" only with mocks | Add a real adapter test and at least one end-to-end path; ensure the fake matches the protocol contract. |

## Verification and completion criteria

Typical evidence, adjusted to the project:

```bash
xcodebuild -version
xcodebuild -showBuildSettings -scheme <scheme> | rg 'SWIFT_VERSION|IPHONEOS_DEPLOYMENT_TARGET|SWIFT_STRICT_CONCURRENCY'
xcodebuild test -scheme <scheme> -destination 'platform=iOS Simulator,name=<device>'
```

For concurrency work, also build the scheme with the strictest mode the project intends to adopt and record remaining warnings by target. For architecture work, show the dependency graph and a test that fails if the boundary is crossed (import checks, module interfaces, or a lint rule).

Complete when:

- the current structure and the target structure are both written down;
- the state model is chosen per feature with reasons, and a library was not added silently;
- dependencies are injected from a single composition root;
- the isolation model is explicit and the strict-concurrency result is recorded;
- persistence is behind a boundary and secrets are in the Keychain;
- tests exist at the chosen seams and pass, or the inability to run them is reported;
- rejected alternatives and residual risk are listed.

## Related first-party skills

- `ios` — family entry; toolchain and child selection.
- `ios-ui` — view structure, navigation and accessibility once state ownership is decided.
- `ios-platform` — Keychain, persistence adapters, networking and system integration.
- `ios-release` — test plans, device testing and shipping.
- `mobile-architecture` — cross-platform architecture method; this skill owns the Apple adaptation.
- `swift` (planned), `swift-language` (planned), `swift-concurrency` (planned) — language and concurrency semantics.
- `testing`, `testing-unit`, `testing-integration`, `testing-end-to-end` — test strategy and technique.
- `software-architecture` — general architectural tradeoffs.
- `authentication-authorization` / `authentication-sessions` when session semantics are involved.

## External recommendations

None. `catalog/external-skills.yaml` lists no iOS- or Swift-specific external recommendation as of 2026-12-08. Do not install, copy or bundle external guidance; use Apple's documentation and the first-party children above.

## Sources

- Apple, *Observation*: https://developer.apple.com/documentation/observation. Accessed 2026-12-08.
- Apple, *Concurrency*: https://developer.apple.com/documentation/swift/concurrency. Accessed 2026-12-08.
- Apple, *SwiftUI* and *NavigationStack*: https://developer.apple.com/documentation/swiftui, https://developer.apple.com/documentation/swiftui/navigationstack. Accessed 2026-12-08.
- Apple, *SDK and system requirements* (Xcode 27.2, Swift 6.4 compiler, iOS 27.2 SDK): https://developer.apple.com/support/xcode. Accessed 2026-12-08.
- Apple, *Core Data*: https://developer.apple.com/documentation/coredata; *SwiftData*: https://developer.apple.com/documentation/swiftdata. Accessed 2026-12-08.
- Swift.org, *Install Swift* (6.4.3): https://www.swift.org/install/. Accessed 2026-12-08.
- The project's build settings, `Package.swift`/`Podfile` and tests are authoritative.

## Reference map

| File | Load when |
|---|---|
| [App structure](references/app-structure.md) | Designing modules, choosing MVVM/TCA/UDF, injecting dependencies and drawing test seams |
| [Concurrency and isolation](references/concurrency.md) | Adopting async/await, actors, `@MainActor` and Swift 6 mode without silencing diagnostics |
| [Persistence boundaries](references/persistence.md) | Choosing SwiftData/Core Data/Keychain and keeping storage out of views and models |
| [Failure modes](references/failure-modes.md) | Debugging tangled ownership, duplicate state, isolation errors and untestable designs |
| [Sources](references/sources.md) | Checking the exact Apple/Swift page, version and retrieval date behind a claim |
