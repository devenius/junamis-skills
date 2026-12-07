# Accessibility

## When to load this reference

Load when a copied shadcn/ui component needs keyboard, focus, name, role, error or announcement verification, or when an overlay, menu, select, tabs or form field behaves differently for keyboard or assistive-technology users. Use `frontend-accessibility` for the full audit method and evidence standard; this reference maps that method to shadcn/ui surfaces.

## Start from the primitive, not the wrapper

shadcn/ui components are copied source built on a primitive library (Base UI, Radix or React Aria, depending on the installed base). The primitive usually owns the hard parts: focus trapping, collision handling, typeahead, roving tabindex and ARIA state.

- Do not replace the primitive's event handlers with custom ones unless you also reproduce its keyboard model.
- Do not strip `data-slot`, `data-state`, `aria-*` or refs while restyling.
- Do not assume a prop or composition API from another base. Verify the installed component.
- A wrapper must forward props, refs and accessibility attributes; otherwise it can silently break the primitive.

## Overlay checks

| Check | Dialog / sheet / alert dialog | Menu / popover / tooltip |
|---|---|---|
| Trigger has a name and expanded state where applicable | Yes | Yes |
| Opens with Enter/Space or the documented key | Yes | Yes |
| Focus moves into the overlay | Yes | Usually to the first item |
| Focus is contained while modal | Yes | No, unless modal |
| Escape closes without losing work where possible | Yes | Yes |
| Outside click closes where expected | Configurable | Usually yes |
| Focus returns to the trigger | Yes | Yes |
| Title and description are programmatically associated | Yes | Name the popup where required |
| Background content is inert while modal | Yes | Not usually |
| Portal inherits the theme and direction | Yes | Yes |
| Narrow viewport and zoom do not clip the close/title | Yes | Collision handling verified |

An alert dialog needs an explicit action and must not close accidentally when the decision is destructive. A tooltip must not contain interactive content; if it does, use a popover.

## Menus, selects, tabs and accordion

- Menus and listboxes use arrow keys, Home/End where the pattern specifies, Enter/Space to activate and Escape to close. Typeahead is expected for long lists.
- A select trigger exposes its current value; the popup exposes selection state. A disabled option is not silently skipped without a reason.
- Tabs expose `aria-selected`, move focus with arrows and keep hidden panels out of the tab order. Deep-link state should not break focus.
- Accordion triggers expose expanded state and control the panel by ID. A collapsed panel must not remain focusable.
- Verify the accessibility tree, not only the DOM attributes. A stale `aria-expanded` is worse than none.

## Form fields

The current shadcn/ui form guidance uses `Field`, `FieldLabel`, `FieldDescription`, `FieldError`, `FieldGroup`, `FieldSet` and `FieldLegend`, typically with React Hook Form and a schema resolver.

- Every control has a persistent visible label or an equivalent accessible name.
- The label's `htmlFor` and the control's `id` match; IDs are stable across server and client.
- Description and error text are connected with `aria-describedby`, not only rendered nearby.
- Invalid state is exposed with `aria-invalid` on the control and a visible error; `data-invalid` on the field is styling, not semantics.
- Required, disabled and readonly states are accurate and announced.
- Groups of checkboxes, radios or repeated fields use a fieldset and legend.
- Error summaries, if used, are focusable and link to the invalid controls.
- The error remains in the DOM long enough to be announced; do not remove it on blur.

## Names and icons

- Icon-only buttons need an accessible name that describes the action, not the glyph.
- Decorative icons are hidden from the accessibility tree; meaningful icons have a text alternative.
- Loading spinners do not replace a status message; announce the state and keep the layout stable.
- A close button inside a dialog needs a name that distinguishes it from other close controls if several exist.

## Color, motion and target size

- Check text and non-text contrast for the actual theme pair, not the palette in isolation.
- Focus must remain visible against the component and the page, including on brand surfaces and in dark mode.
- Do not rely on color alone for status, selection or chart series.
- Respect `prefers-reduced-motion` for open/close animations and theme transitions.
- Toggle, checkbox, radio and icon controls need an adequate target; density changes must not shrink below the project's target.
- Verify forced-colors/high-contrast mode where supported.

## Evidence matrix

| Evidence | Proves | Does not prove |
|---|---|---|
| Automated scan | Some names, roles, contrast and DOM rules | Keyboard order, focus return, comprehension |
| Keyboard walkthrough | Operability, focus visibility, traps | Screen-reader output quality |
| Accessibility-tree inspection | Names, roles, states, associations | Visual layout or timing |
| Screen-reader pass | Announcement, reading order, state changes | Every browser/AT combination |
| Visual check at 320 px and 200% zoom | Reflow and clipping | Non-visual semantics |

Record the browser, assistive technology, version, page and task. "Tested with a screen reader" without the combination is not evidence.

## Shadcn/ui-specific failure patterns

| Pattern | User impact | Fix |
|---|---|---|
| Replaced primitive trigger with a `div` | No keyboard or name | Use the component's trigger |
| Removed `data-state` while restyling | Missing open/selected semantics | Keep primitive state attributes |
| Wrapper drops `aria-describedby` | Error or hint not announced | Forward props and merge described-by IDs |
| Dialog has no title | Unnamed dialog | Add a visible or visually hidden title and description |
| `asChild` on a link used as a submit button | Wrong semantics and behavior | Use a real button for actions |
| Icon-only action has no label | Screen reader says "button" | Add an accessible name |
| Error color only | Color-vision users miss the error | Add text, icon and programmatic state |
| Toast steals focus | User loses their place | Announce without moving focus unless the flow requires it |
| Hidden panel still tabbable | Focus disappears | Use `hidden`, `inert` or remove from the DOM |

## Sources

- shadcn/ui, *React Hook Form*, accessed 2026-12-07. <https://ui.shadcn.com/docs/forms/react-hook-form>
- shadcn/ui, *Button*, accessed 2026-12-07. <https://ui.shadcn.com/docs/components/radix/button>
- W3C, *WCAG 2.2*, Recommendation 12 December 2024; accessed 2026-12-07. <https://www.w3.org/TR/WCAG22/>
- W3C WAI, *ARIA Authoring Practices Guide (APG)*, accessed 2026-12-07. <https://www.w3.org/WAI/ARIA/apg/>
- W3C, *ARIA in HTML*, Recommendation 11 August 2026; accessed 2026-12-07. <https://www.w3.org/TR/html-aria/>
