# HTML sources and normative behavior

## When to load this reference

Load when a question depends on exact HTML parsing, element content models, form submission behavior or a WCAG success criterion rather than on project convention.

## Normative sources

| Source | Edition / date | Use |
|---|---|---|
| WHATWG HTML Living Standard | Living Standard, last updated 5 December 2026 | Elements, attributes, content models, forms, focus, dialogs, tables, embedded content |
| W3C WCAG 2.2 | W3C Recommendation 12 December 2024 | Accessibility requirements and conformance |
| W3C WAI, How to Meet WCAG 2.2 | Updated 22 September 2025 | Techniques and common failures |
| W3C ARIA in HTML | W3C Recommendation 11 August 2026 | Permitted ARIA roles and attributes per element |

ARIA in HTML is a conformance aid, not a reason to add ARIA. Native semantics remain preferred.

## MDN pages checked

- HTML landing page, last modified 11 September 2026.
- HTML elements reference, last modified 16 September 2026.
- `<form>`, last modified 14 October 2026.
- `<input>`, last modified 5 November 2026.
- `<button>`, last modified 24 April 2026.
- `<dialog>`, last modified 10 November 2026.
- `<table>`, last modified 24 April 2026.
- Autocomplete attribute, last modified 27 August 2026.
- Constraint validation, last modified 14 October 2026.
- Learning HTML accessibility, last modified 7 October 2026.

All accessed 2026-12-07.

## Key WCAG 2.2 criteria for this capability

| Criterion | Level | Practical check |
|---|---|---|
| 1.1.1 Non-text Content | A | Every meaningful image/media has an equivalent text alternative |
| 1.3.1 Info and Relationships | A | Structure and labels are programmatic, not only visual |
| 1.3.2 Meaningful Sequence | A | DOM order matches meaningful reading order |
| 1.3.5 Identify Input Purpose | AA | Correct `autocomplete` tokens for user data |
| 2.1.1 Keyboard | A | All functionality operable by keyboard |
| 2.1.2 No Keyboard Trap | A | Focus can leave every component |
| 2.4.3 Focus Order | A | Focus order preserves meaning and operability |
| 2.4.4 Link Purpose (In Context) | A | Link text or context explains the destination |
| 2.4.6 Headings and Labels | AA | Headings and labels describe topic or purpose |
| 2.4.7 Focus Visible | AA | Keyboard focus is visible |
| 2.4.11 Focus Not Obscured (Minimum) | AA | Sticky/overlay content does not hide focus |
| 2.5.3 Label in Name | A | Accessible name contains the visible label text |
| 2.5.8 Target Size (Minimum) | AA | 24×24 CSS px or equivalent spacing |
| 3.3.1 Error Identification | A | Errors are identified in text |
| 3.3.2 Labels or Instructions | A | Labels/instructions exist for input |
| 3.3.3 Error Suggestion | AA | A correction is suggested when known |
| 3.3.7 Redundant Entry | A | Do not ask for the same information twice in a process |
| 3.3.8 Accessible Authentication (Minimum) | AA | No cognitive-function test required for login; paste and managers allowed |
| 4.1.2 Name, Role, Value | A | Controls expose name, role and state |
| 4.1.3 Status Messages | AA | Status is announced without moving focus |

## Behavior rules that are easy to get wrong

1. **`<button>` default type is `submit`.** Inside a form, always write `type="button"` for non-submit actions.
2. **`<a>` without `href` is not a link.** It has no link role and no keyboard activation. Use a button.
3. **`disabled` controls are not focusable and are not submitted.** If the user needs to discover why an action is unavailable, use `aria-disabled="true"` plus visible explanation and prevent the action in script.
4. **`hidden` removes content from the accessibility tree.** Do not use it for content that should be available to assistive technology.
5. **`aria-hidden="true"` must not wrap focusable content.** It creates a focusable element with no accessible name.
6. **`role="presentation"` on a data table destroys its semantics.** Use it only for layout tables, which should be avoided.
7. **Form submission includes only named controls.** A visually present input without `name` is not submitted.
8. **A `<label>` can wrap a control or use `for`/`id`, not both inconsistently.** Do not point two labels at one control.
9. **`<dialog>` must be opened with `showModal()` to be modal.** `show()` creates a non-modal dialog.
10. **`autofocus` in a dialog can be helpful, but it can also skip context.** Prefer focusing the first meaningful control or the dialog heading.

## Evidence rules

- A validator pass proves syntax, not accessibility. Report it as syntax evidence.
- An automated accessibility scan covers a subset of WCAG. Do not report a conformance claim from axe results alone.
- A screen-reader result names the assistive technology, browser and version. "Tested with a screen reader" is not evidence.
- A keyboard test names the keys used and the observed focus path.
- Do not invent browser support. Check the project's matrix or a compatibility source and record the date.

## Sources

- WHATWG HTML Living Standard, last updated 5 December 2026, accessed 2026-12-07.
- WCAG 2.2, Recommendation 12 December 2024, accessed 2026-12-07.
- W3C WAI quick reference, updated 22 September 2025, accessed 2026-12-07.
- MDN pages listed above, accessed 2026-12-07.
