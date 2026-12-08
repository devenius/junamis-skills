# SwiftUI and UIKit

Load when choosing a UI stack for a screen or bridging between the two.

## Decision inputs

- What the rest of the app uses.
- The screen's complexity and required system integration.
- The deployment target (API availability).
- Team familiarity and test strategy.
- Performance needs on the oldest supported device.

Default: use the app's dominant stack. Bridging is normal; a half-converted screen with two navigation owners is not.

## Interop patterns

### SwiftUI inside UIKit

```swift
let host = UIHostingController(rootView: CheckoutView(model: model))
addChild(host)
host.view.frame = container.bounds
host.view.autoresizingMask = [.flexibleWidth, .flexibleHeight]
container.addSubview(host.view)
host.didMove(toParent: self)
```

- Own the model outside the hosted view so it survives re-renders.
- Set `host.view.backgroundColor = .clear` and handle safe areas deliberately.
- Do not let both the hosting controller and the parent own navigation.

### UIKit inside SwiftUI

```swift
struct CameraView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> CameraController { CameraController() }
    func updateUIViewController(_ controller: CameraController, context: Context) {}
    static func dismantleUIViewController(_ controller: CameraController, coordinator: Coordinator) {
        controller.stop()
    }
}
```

- `UIViewRepresentable` for views, `UIViewControllerRepresentable` for controllers.
- Use a `Coordinator` for delegates.
- Implement `dismantle*` to stop cameras, timers and observers.
- Size with `sizeThatFits` or explicit frames; representables do not size themselves well.

### Collection views

For large lists, use `UICollectionView` with diffable data sources and `UICollectionViewCell` content configured by SwiftUI (`UIHostingConfiguration`) or a custom cell.

## State ownership across the bridge

| State | Owner |
|---|---|
| Screen model | Shared object passed into both sides |
| Navigation | One side only (usually the outer stack) |
| UIKit lifecycle events | The controller, forwarded explicitly |
| SwiftUI local presentation | The SwiftUI view |

Avoid storing the same value in a `@State` in SwiftUI and a property in the UIKit controller without a single source of truth.

## SwiftUI mental model

- Views are values, recreated often; `body` must be cheap and free of side effects.
- Identity drives state preservation: stable IDs, `ForEach` identity, `.id()` changes reset state.
- Property wrappers: `@State` (local ownership), `@Binding` (child edit), `@Environment` (ambient), `@Observable` models with `@State`/`@Bindable`, legacy `@StateObject`/`@ObservedObject`/`@EnvironmentObject`.
- Modifiers wrap views; order matters for padding, background, frame and accessibility.

## UIKit mental model

- Controllers own a lifecycle: load, appear, disappear, layout, deallocate.
- Auto Layout with constraints and priorities; Safe Area and layout guides.
- `traitCollection` for size class, appearance, Dynamic Type.
- Delegate/data source patterns; diffable data sources for collections.
- Memory: strong references to views, weak for delegates; cancel work on deinit.

## Migration tactics

1. Keep navigation in one system.
2. Migrate leaf screens first.
3. Share models, not views.
4. Delete the old screen after the new one passes tests; do not keep both paths live.
5. Measure scroll and launch performance on the oldest device before and after.

## Verification

- Same screen, both appearance modes, largest text size.
- VoiceOver on the bridged screen.
- Memory graph for leaked controllers.
- UI tests still find the elements (accessibility identifiers survive bridging).
