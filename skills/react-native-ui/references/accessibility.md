# Accessibility

## When to load this reference

Load when adding or fixing semantics: labels, roles, state, grouping, live regions, modal focus or screen-reader testing.

## Prop matrix

| Prop | Platform | Use |
|---|---|---|
| `accessible` | Both | Marks the element discoverable by assistive tech. Touchables are accessible by default. |
| `accessibilityLabel` | Both | The spoken name. Set it for icon-only or composite controls. |
| `accessibilityHint` | Both | Extra context on the result of the action. |
| `accessibilityRole` / `role` | Both | Purpose: `button`, `link`, `header`/`heading`, `image`/`img`, `checkbox`, `switch`, `tab`, `alert`, `none`, `search`, and more. `role` takes precedence over `accessibilityRole`. |
| `accessibilityState` | Both | `disabled`, `selected`, `checked` (boolean or `'mixed'`), `busy`, `expanded`. |
| `accessibilityValue` | Both | `min`, `max`, `now`, `text` for sliders/progress. |
| `accessibilityLiveRegion` / `aria-live` | Android | `none`, `polite`, `assertive` for dynamic announcements. |
| `accessibilityViewIsModal` / `aria-modal` | iOS | VoiceOver ignores sibling views while the modal is focused. |
| `accessibilityElementsHidden` | iOS | Hide the element and descendants. |
| `importantForAccessibility` | Android | `auto`, `yes`, `no`, `no-hide-descendants`. |
| `accessibilityActions` + `onAccessibilityAction` | Both | Custom or standard actions (`activate`, `increment`, `decrement`, `escape`, `magicTap`, `longpress`, `expand`, `collapse`). |
| `accessibilityLabelledBy` | Android | Associate a label element by `nativeID`. |

The `aria-*` aliases (`aria-label`, `aria-hidden`, `aria-checked`, `aria-expanded`, `aria-selected`, `aria-busy`, `aria-disabled`, `aria-valuenow`, ...) map onto the same semantics and ease RN Web parity.

## Grouping and splitting

- Group children into one announcement when they form one concept: a card read as "Coffee, $4, button" is often better than five fragments.
- Do not group an action into static content: if a title, price and "add" button become one element, the button disappears.
- Split when each part is independently actionable or informational.

## Modals and focus

A custom modal must:

1. Set `accessibilityViewIsModal` (iOS) and `importantForAccessibility="yes"` on the container while marking the background `no-hide-descendants` (Android), or use a native modal.
2. Move focus into the modal on open.
3. Trap focus so the reader cannot reach the content behind it.
4. Restore focus to the trigger on close.

A modal over a login screen that still lets the reader reach the password field behind it is both an accessibility and a security bug.

## Touch targets and text

- Minimum touch target roughly 44x44 pt (iOS) / 48x48 dp (Android); expand with padding or `hitSlop`.
- Support dynamic type; set `maxFontSizeMultiplier` only with a reason, and test at maximum.
- Ensure contrast in both themes; do not encode meaning by color alone.

## Testing

- **iOS:** VoiceOver on device; Accessibility Inspector in the simulator is a proxy, not proof.
- **Android:** TalkBack; enable via Settings or `adb shell settings put secure enabled_accessibility_services ...`.
- Walk the screen in focus order and confirm every control is reachable, named, and states are announced.
- Test with the modal open and the keyboard shown.
- In RNTL, assert `getByRole(..., { name })`, `toBeDisabled()`, `toBeChecked()`, `toHaveAccessibilityValue(...)`.

## Anti-patterns

- Icon button with no label.
- `accessible` on a whole screen, collapsing everything into one element.
- `accessibilityRole="button"` on non-interactive text.
- A modal that does not hide the background.
- Claiming conformance without running a screen reader.
