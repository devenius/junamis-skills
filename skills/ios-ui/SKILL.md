---
name: ios-ui
description: "Use when an iOS interface is the task: choosing SwiftUI or UIKit for a screen, building layout that adapts to size classes and Dynamic Type, structuring navigation with NavigationStack or split views, presenting sheets/alerts/loading/error states, animating without harming accessibility, and conforming to the Human Interface Guidelines with VoiceOver, Voice Control, contrast and reduced motion. Not state architecture, data persistence, system-capability wiring or release."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: ios
  category: mobile-desktop
  kind: capability
---

# iOS UI

## Purpose and activation

iOS UI work is constrained by things a web instinct gets wrong: a fixed set of device widths, a system font scale the user controls, assistive technologies that consume an accessibility tree rather than a visual tree, and platform conventions users already know. The recurring failures are fixed-height rows that clip at large text, a custom control with no accessibility label, navigation state rebuilt on every render, and animation that ignores Reduce Motion.

The outcome is an interface that is correct at the smallest and largest Dynamic Type sizes, navigable by VoiceOver, consistent with the HIG, and owned by one clear view hierarchy.

Activate when:

- a screen's layout, typography, color, spacing or adaptive behavior is central;
- SwiftUI vs UIKit is being chosen for a screen or component;
- navigation structure, presentation (sheet, alert, confirmation) or deep-screen state is involved;
- accessibility, Dynamic Type, dark mode, localization or RTL must be addressed;
- animation or state presentation (loading, empty, error, content) is being designed or reviewed.

Deactivate when the question is state ownership (`ios-architecture`), data/system capability (`ios-platform`), or shipping (`ios-release`).

## When not to use

- App/module structure, state ownership or concurrency: use `ios-architecture`.
- Keychain, notifications, background work, widgets or networking: use `ios-platform`.
- Signing, TestFlight or App Store metadata: use `ios-release`.
- Cross-platform UX method that is not Apple-specific: use `mobile-ux`.
- General layout or accessibility principles: use `frontend-layout` / `frontend-accessibility` alongside this skill, not instead of it.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Toolchain | Xcode/iOS SDK version, deployment target, Swift mode. Current stable on 2026-12-08: Xcode 27.2, iOS 27.2 SDK. |
| UI stack | SwiftUI, UIKit or mixed; hosting controllers/representables; app lifecycle. |
| Design system | Colors, typography, spacing, components, assets, SF Symbols, custom fonts. |
| Navigation | `NavigationStack`/`NavigationSplitView`, `TabView`, sheets, coordinator, UIKit navigation controller. |
| State presentation | Loading, empty, error, content, offline, permission-denied patterns. |
| Accessibility | VoiceOver usage, Dynamic Type, contrast, Reduce Motion, Voice Control, accessibility identifiers for UI tests. |
| Localization | String catalogs, RTL support, date/number formatting, pseudolanguages. |
| Device matrix | Smallest/largest supported iPhone, iPad, Mac Catalyst/Designed for iPad, landscape. |
| Acceptance | Screens and text sizes where the change must be correct; whether VoiceOver is part of acceptance. |

If the UI stack or deployment target is unknown, stop; available APIs differ sharply (for example `NavigationStack` is iOS 16+, the Observation macro is iOS 17+).

## Workflow

1. **Name the screen and the outcome.** "Checkout form is usable with VoiceOver at the largest text size" is testable.
2. **Inspect the existing hierarchy.** Find the owning view/controller, its state source and its navigation parent.
3. **Choose the stack for the screen.** Follow the app's dominant stack; bridge deliberately when needed.
4. **Model the states first.** Loading, empty, error, content, disabled. Design each before styling the happy path.
5. **Lay out adaptively.** Use stacks/grids and intrinsic sizing; avoid fixed heights; support size classes, landscape and iPad.
6. **Wire navigation.** One stack per flow, typed destinations, path state owned above the views.
7. **Add accessibility as you build.** Labels, traits, values, grouping, focus order, Dynamic Type.
8. **Animate with intent.** Respect Reduce Motion; animate state transitions, not everything.
9. **Verify visually and with assistive tech.** Smallest/largest text, dark mode, RTL, VoiceOver, iPad, and UI tests for identifiers.
10. **Report.** Screens covered, sizes/technologies tested, and what was not.

### SwiftUI vs UIKit for a screen

| Situation | Choice |
|---|---|
| App is SwiftUI and the screen is normal UI | SwiftUI. |
| App is UIKit and the screen is normal UI | UIKit (or a small SwiftUI island via `UIHostingController` if it clearly helps). |
| Rich text editing, camera preview, complex collection layouts, precise keyboard control | UIKit wrapped in `UIViewRepresentable`/`UIViewControllerRepresentable`. |
| New screen in UIKit app with simple content | SwiftUI island is reasonable; keep navigation owned by one side. |
| Performance-critical huge list | Measure; `UICollectionView` with diffable data sources may win. |

### State presentation

Every data-bearing screen plans for:

- **Loading**: skeleton or progress, not a blank screen.
- **Empty**: explains what would appear and offers an action.
- **Error**: human message, retry, and no raw error dump.
- **Offline/stale**: cached content plus a timestamp or banner.
- **Permission denied**: explains and offers a Settings path.
- **Disabled**: why, and what enables it.

## Correctness, security and operations

**Accessibility is correctness.** A control without a label is broken for VoiceOver users. Decorative images are hidden. Group rows into one element when they read as one. Use traits (`.isButton`, `.isHeader`, `.isSelected`). Test with the real rotor and focus order.

**Dynamic Type.** Use semantic text styles, not fixed point sizes. Allow wrapping and remove fixed heights. Test accessibility sizes (up to AX5). Use `@ScaledMetric` for custom spacing/icons that must scale.

**Contrast and color.** Do not encode meaning by color alone. Support dark mode and increased contrast. Use asset catalogs with appearance variants.

**Localization.** No concatenated sentences; use string catalogs with positional parameters. Test RTL (Arabic/Hebrew pseudolanguage) and long translations (German). Format dates/numbers with locale-aware formatters.

**Motion.** Check `@Environment(\.accessibilityReduceMotion)` and offer a non-animated transition. Avoid parallax and large motion in essential flows.

**Privacy.** Do not display sensitive data in the app switcher snapshot without a shield. Do not put secrets in accessibility labels or analytics.

**Performance.** Profile on the oldest supported device. Avoid expensive work in `body`, unstable IDs, and image decoding on the main thread.

Version-dependent advice: `NavigationStack` (iOS 16+), `NavigationSplitView` (iOS 16+), `@Observable` (iOS 17+), `ContentUnavailableView` (iOS 17+), Liquid Glass-era styling (iOS 26+) change by deployment target. Use availability checks.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Text clips at large sizes | Remove fixed heights; allow wrapping; test AX sizes. |
| Custom control inaccessible | Add label/value/traits or use a native control. |
| VoiceOver order wrong | Use `.accessibilityElement(children:)` and focus modifiers deliberately; test the rotor. |
| Navigation resets | Hoist path state; stop recreating the stack in `body`. |
| Sheet presents with stale data | Bind to the selected item, not a boolean plus separate state. |
| List jumps | Stable IDs in `ForEach`; avoid indices. |
| Animation ignores Reduce Motion | Read the environment and branch. |
| Dark mode unreadable | Use semantic colors and test both appearances. |
| RTL breaks layout | Use leading/trailing, mirror icons that imply direction. |
| iPad looks stretched | Use size classes and a split view/max width. |
| UIKit/SwiftUI double navigation bars | One owner for navigation; hide the other. |

## Verification and completion criteria

```bash
xcodebuild build -scheme <scheme> -destination 'platform=iOS Simulator,name=<device>'
xcodebuild test -scheme <scheme> -destination 'platform=iOS Simulator,name=<device>'
```

Manual matrix: smallest and largest device, portrait/landscape, light/dark, largest Dynamic Type, VoiceOver on the changed screen, RTL pseudolanguage, iPad if supported. UI tests should assert accessibility identifiers, not pixel positions.

Complete when:

- every state (loading/empty/error/content/denied) is designed and reachable;
- layout adapts at the smallest and largest text sizes and on iPad if supported;
- VoiceOver reads the screen in a sensible order with useful labels and traits;
- contrast, dark mode, Reduce Motion and localization are addressed;
- navigation has one owner and stable path state;
- the build and tests ran, and the untested devices/technologies are listed.

## Related first-party skills

- `ios` — family entry and toolchain discovery.
- `ios-architecture` — state ownership and concurrency behind the view.
- `ios-platform` — permissions, notifications and system presentation that the UI reflects.
- `ios-release` — UI tests, screenshots and accessibility declarations at submission.
- `mobile-ux`, `frontend-layout`, `frontend-accessibility`, `frontend-navigation`, `frontend-feedback` — platform-neutral principles; this skill owns the Apple adaptation.
- `ui-ux-design` and its children for design-system and interaction method.

## External recommendations

None. `catalog/external-skills.yaml` lists no iOS-specific external recommendation as of 2026-12-08. `anthropic-ui` and `vercel-design` target web frontend guidance and do not apply to native iOS. Use the HIG and the first-party skills above.

## Sources

- Apple, *Human Interface Guidelines*: https://developer.apple.com/design/human-interface-guidelines/. Accessed 2026-12-08.
- Apple, *Accessibility*: https://developer.apple.com/accessibility/. Accessed 2026-12-08.
- Apple, *SwiftUI*: https://developer.apple.com/documentation/swiftui. Accessed 2026-12-08.
- Apple, *NavigationStack*: https://developer.apple.com/documentation/swiftui/navigationstack. Accessed 2026-12-08.
- Apple, *SDK and system requirements* (Xcode 27.2, iOS 27.2 SDK): https://developer.apple.com/support/xcode. Accessed 2026-12-08.
- Apple, *App Review Guidelines* (metadata and design): https://developer.apple.com/app-store/review/guidelines/. Accessed 2026-12-08.

## Reference map

| File | Load when |
|---|---|
| [SwiftUI and UIKit](references/swiftui-vs-uikit.md) | Choosing a stack, bridging with representables/hosting controllers, and avoiding double ownership |
| [Navigation and layout](references/navigation-and-layout.md) | Structuring stacks, tabs, split views, presentations, adaptive layout and state presentation |
| [Accessibility and HIG](references/accessibility-and-hig.md) | Dynamic Type, VoiceOver, contrast, Reduce Motion, localization and platform conventions |
| [Failure modes](references/failure-modes.md) | Debugging clipped text, inaccessible controls, navigation resets, stale sheets and broken RTL |
| [Sources](references/sources.md) | Checking the exact Apple page, version and retrieval date behind a claim |
