# Semantics and ARIA

## When to load this reference

Load when choosing markup for a control, region, table or form; when deciding whether ARIA is justified; when writing accessible names and descriptions; or when a screen reader reports a control as unnamed, mislabeled or the wrong role. Load before adding a role or attribute.

## Native first

| Need | Native element | Do not build |
|---|---|---|
| Action that changes state or submits | `<button type="button">` or `type="submit"` | Clickable `div` with `role="button"` |
| Navigation to another URL | `<a href="…">` | Button that calls `location.href` |
| Text input with a label | `<label for>` plus `<input>` | Placeholder-only input |
| Group of related fields | `<fieldset>` with `<legend>` | `div` with a heading and no grouping semantics |
| Toggle | `<input type="checkbox">` or a button with `aria-pressed` | `div` with a class and no state |
| Disclosure | `<details>`/`<summary>` or a button with `aria-expanded` | CSS-only hover menu |
| Modal | `<dialog>` with `showModal()` | A `div` over the page with no focus handling |
| Table | `<table>` with `<caption>`, `<th scope>` | Grid of `div`s for tabular data |

A native element brings role, keyboard behavior, focus and state without custom code. Replace it only when a documented requirement cannot be met, and then implement the full pattern.

## Document structure

- Set `<html lang="…">` to the real language and update it when the content language changes. Give each page a unique, descriptive `<title>`.
- Use one `<h1>` per view and a heading outline that reflects structure, not font size. Do not skip from `h2` to `h4` for visual reasons.
- Use landmarks: `<header>`, `<nav>`, `<main>`, `<aside>`, `<footer>`. When there are several `<nav>` elements, name each with `aria-label` or `aria-labelledby`.
- Group repeated content in `<section>` only when it has an accessible name; an unnamed section is not a landmark. Keep DOM order meaningful, because CSS cannot change reading order.

## Accessible names

Name computation generally follows this order. Prefer the earliest applicable source, and keep the visible label inside the accessible name.

| Priority | Source | Example |
|---|---|---|
| 1 | `aria-labelledby` referencing visible text | `<button aria-labelledby="save-title">…</button>` |
| 2 | `aria-label` when no visible text exists | `<button aria-label="Close dialog">×</button>` |
| 3 | Native labeling: `<label>`, `alt`, `<caption>`, `<legend>`, link text | `<label for="email">Email</label>` |
| 4 | `title` as a last resort | Avoid relying on it; it is unavailable on touch and hard to discover |

Naming rules:

- Every button, link, input, select, textarea, image, iframe and named region needs a name that makes sense out of context.
- Icon-only buttons need a name. The icon itself is decorative: `aria-hidden="true"` on the SVG or an empty `alt`.
- Link text must describe the destination. Repeated "Read more" is ambiguous; add the subject visibly or programmatically.
- Visible label text must be contained in the accessible name (WCAG 2.2 SC 2.5.3 Label in Name). A button labeled "Search" but named "Submit query" breaks voice control.
- A decorative image uses `alt=""`; a functional image uses the action as its name. An `<iframe>` needs a descriptive `title`.
- Do not include the role in the name ("Search button" for a search button); assistive technology already announces it.

```html
<button type="button" class="icon-button" aria-label="Close dialog">
  <svg aria-hidden="true" focusable="false"><!-- path --></svg>
</button>
```

## ARIA rules

1. Use a native element with the required semantics and behavior when one exists.
2. Do not change native semantics without a strong reason. A heading that acts as a button confuses keyboard and screen-reader users; use a button.
3. All interactive ARIA widgets must be keyboard operable and follow the keyboard model of their role.
4. Do not use `role="presentation"` or `aria-hidden="true"` on a focusable element or an ancestor of one.
5. Every element with a role that requires a name must have one.

Additional rules:

- ARIA states must be accurate and current. A stale `aria-expanded="true"` on a closed menu is worse than no state.
- `aria-current="page"` marks the current item in navigation; use it instead of styling alone.
- `aria-pressed` is for toggle buttons, `aria-selected` for selectable items in a composite widget, `aria-checked` for checkboxes, radios and switches. Do not mix them.
- `aria-invalid="true"` marks a field with an error; combine it with an associated message, not color alone.
- `aria-busy="true"` marks a region being replaced. Remove it when the update finishes.

## Forms

- Labels are persistent and associated with `for`/`id`. A placeholder is an example, never the only label.
- Instructions and constraints are connected with `aria-describedby`, not only placed nearby. The input may reference both a help id and an error id.
- Errors identify the field, describe the problem and suggest a correction. Connect the message with `aria-describedby` and set `aria-invalid="true"`.
- An error summary in a long form is focusable and links to each invalid field.
- Group related choices with `<fieldset>` and `<legend>`; a radio group without a group label is ambiguous.
- Do not disable the submit button to communicate invalid input without explaining why; users cannot discover the reason from a disabled control.
- Required fields are marked in text and with native `required`; an asterisk alone needs a legend.

## Tables

- Use `<caption>` when the table's purpose is not obvious from the surrounding heading.
- Use `<th scope="col">` and `<th scope="row">` so header relationships survive. Complex merged cells need explicit `id`/`headers` associations.
- Do not use tables for visual layout. Use grid or flex instead.
- For a scrollable wrapper, add `tabindex="0"` and an accessible name; an unreachable scroll region is unusable.
- Avoid `display: block` on table elements to force responsiveness; it removes table semantics.

## Dynamic content and live regions

- Put the live region in the DOM before the update. A region inserted with its text may not be announced, and `display: none` or `visibility: hidden` removes it from the accessibility tree.
- `role="status"` is polite and suits saved, loaded or filtered counts. `role="alert"` is assertive; reserve it for failures that need immediate attention.
- Update text content, not only classes or icons. A spinner with no text has nothing to announce.
- Do not announce every polling tick or keystroke, and do not move focus to a toast. Announce in place and keep the user's context.

## Testing the accessibility tree

The DOM is not the accessibility tree. Verify the computed role, name, description and state in the browser's accessibility inspector, or with a screen reader.

| Check | What to confirm |
|---|---|
| Role | The control is announced as the intended type, not "group" or "generic" |
| Name | The name is meaningful out of context and includes visible text |
| Description | Help and error text are attached to the right field |
| State | Expanded, selected, checked, invalid, busy and current match the visual state |
| Structure | Headings and landmarks form a navigable outline |
| Order | Reading order matches the visual order |

Automated scanners detect some missing names and invalid roles. They cannot confirm that a name is meaningful or that the widget behaves correctly.

## Anti-patterns

| Pattern | Why it fails | Fix |
|---|---|---|
| `div` with `onclick` and `role="button"` | No keyboard activation, focus or form behavior | Use `<button>` |
| `aria-hidden="true"` on a focusable element | Focus stop with no accessible name | Remove it or remove the element from the tab order |
| Placeholder used as label | Disappears on input and has weak contrast | Add a persistent `<label>` |
| `role="menu"` for site navigation | Menu semantics imply commands and arrow navigation | Use `<nav>` with links |
| `aria-label` contradicting visible text | Voice control cannot match the visible label | Keep visible text in the name |
| `aria-live` on a wholesale rerender | Duplicate or missed announcements | Use one persistent status node per region |
| `tabindex="0"` on every card | Floods the tab order with non-actions | Make the card's primary link or button the focus target |

## Sources

- W3C, [WAI-ARIA 1.2](https://www.w3.org/TR/wai-aria-1.2/), W3C Recommendation 6 June 2023; [ARIA in HTML](https://www.w3.org/TR/html-aria/), W3C Recommendation 11 August 2026; [HTML Accessibility API Mappings 1.0](https://www.w3.org/TR/html-aam-1.0/). Accessed 2026-12-07.
- W3C WAI, [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/), including [Names and Descriptions](https://www.w3.org/WAI/ARIA/apg/practices/names-and-descriptions/). Accessed 2026-12-07.
- W3C, [WCAG 2.2](https://www.w3.org/TR/WCAG22/), Recommendation 12 December 2024: SC 1.1.1, 1.3.1, 2.4.4, 2.4.6, 2.5.3, 3.3.1, 3.3.2, 4.1.2 and 4.1.3. Accessed 2026-12-07.
- MDN, [Accessibility on the web](https://developer.mozilla.org/en-US/docs/Web/Accessibility) (2025-08-12); [ARIA](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA); [aria-label](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Attributes/aria-label); [aria-labelledby](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Attributes/aria-labelledby); [aria-describedby](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Attributes/aria-describedby); [aria-hidden](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Attributes/aria-hidden). Accessed 2026-12-07.
