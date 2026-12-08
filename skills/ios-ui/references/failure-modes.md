# Failure modes

Load when an iOS screen looks fine visually but fails at large text, with VoiceOver, on iPad, in RTL or after navigation.

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| Text clipped or truncated | Fixed frame/height, `lineLimit(1)` everywhere | Environment Overrides at AX5 | Remove fixed heights; allow wrapping; test the largest size. |
| Row height jumps | Mixed intrinsic sizes or images without constraints | Layout inspection | Give images explicit sizes; let text drive height. |
| VoiceOver skips a control | `.accessibilityHidden(true)` inherited, or custom drawing | Accessibility Inspector tree | Expose the element with a label and traits. |
| VoiceOver reads "button" with no name | Icon-only button | Inspector | Add `.accessibilityLabel`. |
| VoiceOver order is wrong | Visual order differs from declaration order | Rotor swipe | Reorder children or use sort priorities; group logically. |
| Duplicate announcement | Both container and child are accessible | Inspector | Use `.accessibilityElement(children: .combine)` or hide one. |
| Navigation state resets | Path state recreated in body, or nested stacks | Add a `print`/breakpoint on path init | Hoist path state; one stack per flow. |
| Sheet shows old data | Boolean + separate item state | Review presentation bindings | `.sheet(item:)` from one source. |
| List rows jump or lose state | Index-based IDs or duplicate IDs | Inspect `ForEach` id | Use stable unique IDs. |
| Animation ignores Reduce Motion | Hard-coded animation | Environment value | Branch on `accessibilityReduceMotion`. |
| Dark mode unreadable | Hard-coded colors | Compare appearances | Use semantic/asset colors; check contrast. |
| RTL layout broken | Left/right constraints, non-mirrored icons | RTL pseudolanguage | Use leading/trailing and mirror directional symbols. |
| iPad layout stretched | No size-class adaptation | Run on iPad | Use split view or cap content width. |
| UIKit/SwiftUI double navigation bar | Both stacks own navigation | Screenshot hierarchy | Hide one bar; one owner. |
| Hosted SwiftUI view loses state | Model recreated inside `body` or hosting controller | Breakpoint on init | Own the model outside the view. |
| Representable leaks camera/timer | Missing dismantle | Memory graph | Implement `dismantleUIView/UIViewController` and stop work. |
| Keyboard covers field | No scroll/keyboard avoidance | Small device test | Adjust insets, scroll to focus, test with hardware keyboard off. |
| UI test cannot find an element | No accessibility identifier, or element not hittable | XCUITest hierarchy | Add identifier; ensure visibility; avoid brittle indexes. |
| Tap target too small | Icon with no padding | Measure frame | Expand hit area to 44×44. |
| Blur/glass unreadable | Low contrast over content | Contrast check | Add material or a solid fallback. |
| Localized text truncates | German/Arabic longer than English | Pseudolanguage | Allow multiline; avoid fixed widths. |

## Reporting

State the device, OS, text size, appearance and assistive technologies tested. "Looks good" is not evidence for accessibility; name the VoiceOver pass and the largest text size.
