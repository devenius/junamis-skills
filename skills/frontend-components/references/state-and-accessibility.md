# State and accessibility wiring

## When to load this reference

Load when a component must expose loading, disabled, invalid or selected states; when an input is controlled or uncontrolled; when labels, hints, errors, ids or focus must be connected; or when a keyboard interaction must be verified. This covers wiring, not the full accessibility audit — use `frontend-accessibility` for that.

## Enumerate states as behavior, not color

| State | Visual signal | Semantic signal | Behavior change |
|---|---|---|---|
| Idle | Default token | Native role | Normal |
| Hover | Background/border | None | None; must not be required to discover content |
| Focus | Visible `:focus-visible` ring | Focusable element | Keyboard activation works |
| Active/pressed | Pressed token | `aria-pressed` only for toggle buttons | Toggles if it is a toggle |
| Selected | Selected token | `aria-selected` / `aria-current` per pattern | Selection state is announced |
| Disabled | Muted token | `disabled` or `aria-disabled` | Native disabled is unfocusable and does not submit |
| Read-only | Distinct from disabled | `readonly` | Value visible, not editable, still submitted |
| Loading | Stable dimensions + status | `aria-busy="true"` | Announces progress; prevent duplicate submit with a handler guard or idempotency key, not `aria-busy` |
| Invalid | Error style + message | `aria-invalid="true"` + described-by error | Error text is programmatically associated |
| Empty | Helpful empty content | Status or list semantics | Distinguishes "no data" from "still loading" |

Never collapse disabled, read-only, invalid and loading into one grey style. They mean different things and require different behavior.

## Controlled versus uncontrolled

| Question | Controlled | Uncontrolled |
|---|---|---|
| Who owns the current value? | Parent via `value` + change handler | DOM/component via `defaultValue` |
| When to choose | Validation, formatting, dependent fields, submission state | Simple forms, progressive enhancement, form-library registration |
| Failure sign | Typing does nothing; value resets; two copies drift | Parent cannot react to every keystroke |

Implementation rules:

- A controlled input must call the change handler with the next value; otherwise it is read-only.
- Do not copy a controlled prop into local state and sync with an effect. Render from the prop.
- Do not switch from uncontrolled to controlled after mount.
- If both modes are supported, document precedence and warn in development.
- Verify paste, autofill, IME composition and programmatic reset — not only single-key typing.

## Connect labels, hints and errors by id

| Relationship | Mechanism | Check |
|---|---|---|
| Visible label | `<label for="id">` wrapping or referencing the control | Clicking the label focuses the control |
| Accessible name | Native label first; `aria-label`/`aria-labelledby` only when no visible label is possible | Name appears in the accessibility tree |
| Hint / description | `aria-describedby` pointing at the hint id | Hint is announced with the control |
| Error | `aria-describedby` includes the error id; `aria-invalid="true"` | Error is announced and visible |
| Group | `fieldset` + `legend` for related controls | Group name is announced |

```html
<label for="email">Email</label>
<p id="email-hint">We use this only for receipts.</p>
<p id="email-error" role="alert">Enter a valid email address.</p>
<input
  id="email"
  name="email"
  type="email"
  autocomplete="email"
  aria-describedby="email-hint email-error"
  aria-invalid="true"
/>
```

Rules:

- Placeholder is an example, never the label. It disappears on input and is not a reliable name.
- Give every icon-only control an accessible name; mark decorative icons `aria-hidden="true"`.
- Errors must be text, not color alone. Do not rely on a red border.
- The example shows the invalid state. Render the error node only when an error exists, or use a live region that is already present; a pre-rendered alert can be missed by assistive technology.
- Keep ids unique and stable across server and client renders. Use the framework's id utility, not `Math.random()`.

## Manage focus deliberately

| Interaction | Focus on open | Focus while open | Focus on close |
|---|---|---|---|
| Modal dialog | First meaningful control or the dialog itself | Trapped within the dialog | Return to the trigger |
| Non-modal popover | Trigger or first control | Moves naturally; Escape closes | Return to trigger |
| Menu | First item or menu container | Arrow keys move; Escape closes | Return to trigger |
| Tabs | Selected tab | Arrow keys move between tabs | Tab moves into the panel |
| Combobox | Input | Arrow keys move the listbox; Escape closes | Return to input |

Checklist:

- Preserve a visible `:focus-visible` style with sufficient contrast; never remove the outline without a replacement.
- Move focus only when the interaction requires it; do not steal focus on page load.
- Restore focus to the element that opened an overlay.
- Do not put `aria-hidden="true"` on a focusable element; it creates a focus trap for assistive technology.
- If you use a native `<dialog>`, verify the installed browser support and the project's polyfill or fallback before relying on `showModal()`.

## Disabled versus `aria-disabled`

| Use native `disabled` when | Use `aria-disabled` when |
|---|---|
| The control must not be focusable or submitted | Users must discover why the action is unavailable |
| The state is permanent for this render | The control stays focusable and the action is blocked in the handler |
| A form library expects native disabled semantics | A tooltip or explanation must be reachable |

Native disabled controls are removed from the tab order and do not submit. If users need to discover the control, keep it focusable with `aria-disabled="true"` and block the action in the handler. Document the choice; do not mix both on one control.

## Loading and announcements

- `aria-busy="true"` signals an update in progress; it does not replace a visible status or prevent repeated submission.
- Keep the control's dimensions stable so the page does not jump when loading starts.
- Prevent double submission at the handler or form level, not only by disabling the button.
- Announce status changes with a polite live region; reserve assertive announcements for errors that need immediate attention.
- Do not announce every keystroke. Announce validation results and completed actions.
- A loading skeleton must not be the only indication; provide text or a status for assistive technology.

## Stable ids and SSR

- Use the framework's stable id utility for label, hint, error and ARIA relationships.
- Do not generate ids from `Math.random()`, `Date.now()` or an incrementing module counter during render.
- Verify that server HTML and the first client render use the same ids.
- When a component renders only on the client, provide a stable fallback and avoid duplicating ids in the fallback.

## Keyboard and semantics checklist

- Use `button` for actions, `a` for navigation, and native form elements for fields.
- Do not assign a role that contradicts behavior (a link that submits, a button that navigates).
- Every interactive element is reachable by Tab in a logical order.
- Enter and Space activate buttons; Enter follows links; arrow keys follow the documented pattern for composite widgets.
- Escape closes overlays that can be dismissed.
- A clickable `div` or `span` is a defect, not a styling choice.

## Verification

- Query by role and accessible name in tests, not by class name.
- Exercise keyboard-only operation, including focus entry and return.
- Check the accessibility tree for name, role, description and invalid state.
- Run the project's automated accessibility scan; treat new violations as failures and manually check what a scanner cannot see.
- Test narrow width, long translated text and RTL; confirm labels do not clip.
- Report the exact commands and any browser or assistive-technology gap.

## Sources

- W3C, *WAI-ARIA 1.2*, W3C Recommendation 6 June 2023. <https://www.w3.org/TR/wai-aria-1.2/>
- W3C, *ARIA in HTML*, W3C Recommendation 11 August 2026. <https://www.w3.org/TR/html-aria/>
- W3C WAI, *ARIA Authoring Practices Guide (APG)*, accessed 2026-12-07. <https://www.w3.org/WAI/ARIA/apg/>
- W3C, *WCAG 2.2*, W3C Recommendation 12 December 2024. <https://www.w3.org/TR/WCAG22/>
- MDN, *Constraint validation*, last modified 2026-10-14. <https://developer.mozilla.org/en-US/docs/Web/HTML/Constraint_validation>
- MDN, *The dialog element*, last modified 2026-11-10. <https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog>
- React documentation, *useId*, accessed 2026-12-07. <https://react.dev/reference/react/useId>
