# HTML failure modes and recovery

## When to load this reference

Load when a page fails a keyboard, screen-reader, form, validation or markup-safety check and the cause is not obvious from the element alone.

## Symptom to cause to recovery

### A control is not announced, or is announced with the wrong role

**Causes:** clickable `div`/`span`; missing accessible name; redundant or conflicting role; `aria-hidden` on a focusable ancestor; icon-only button with no text.

**Diagnose:** inspect the accessibility tree, not only the DOM. Check the computed name, role and state. Tab to the control and observe the announcement.

**Recover:** replace with the native element; move the handler; restore the name; remove `aria-hidden` from focusable content; add visually hidden text when the design has no visible label.

### The heading outline is wrong

**Causes:** heading level chosen for font size; missing section heading; framework component hardcodes `h2`; multiple `h1`s used as decoration.

**Recover:** choose rank by structure, style with CSS, allow a heading level prop, and add headings to unnamed sections only when they are real sections. Re-check the outline after the change.

### A form label does not activate the field

**Causes:** `for` does not match `id`; duplicate `id`; label wraps a different control; the control is hidden and replaced by a custom widget.

**Recover:** make IDs unique per instance, match `for`/`id`, keep the native control in the accessibility tree, and use `aria-labelledby` only when a visible label cannot be associated.

### Errors are visible but not announced

**Causes:** text inserted without a live region; `aria-describedby` points to a missing element; focus stays on the submit button; the error is color-only.

**Recover:** add a persistent message element referenced by `aria-describedby`; use `role="alert"` for an error summary or a polite live region for status; set `aria-invalid`; move focus to the first invalid field; keep the text visible until corrected.

### Focus disappears after a dialog or route change

**Causes:** custom modal removed from the DOM without returning focus; client-side navigation replaces content without focus management; `display:none` on the focused element.

**Recover:** use `<dialog>`/`showModal()` where possible; store the trigger and restore focus on close; after navigation, focus the main heading or main region and announce the page change.

### The dialog is not modal, or the page behind it still scrolls

**Causes:** `dialog.show()` instead of `showModal()`; custom overlay without `inert`; CSS `position:fixed` with no focus containment.

**Recover:** use `showModal()`, style `::backdrop`, close on Escape through native behavior, and test Tab cycling and focus return.

### A table is read as a flat list

**Causes:** layout table; missing `<th>`; header cells not scoped; `role="presentation"` applied to a data table; CSS reorders cells.

**Recover:** restore the table structure, add `<caption>` and `scope`, simplify complex layouts, and keep DOM order aligned with visual order.

### The form cannot be submitted without a mouse

**Causes:** submit control is an anchor or `div`; Enter is intercepted; focus is trapped in a custom date picker; `disabled` is used where a focusable pending state is needed.

**Recover:** use `<button type="submit">`; do not cancel Enter; provide keyboard operation for pickers; use `aria-disabled` plus an explanation when a control must remain focusable.

### Password managers do not fill the form

**Causes:** `autocomplete="off"`, wrong token, fields not in a `<form>`, fields rendered after a delay without stable names, paste blocked.

**Recover:** use the correct `autocomplete` token, keep stable `name` and `id`, remove paste blocking, and test with at least one password manager.

### User content executes as markup

**Causes:** `innerHTML` with untrusted input; template engine auto-escaping disabled; rich text rendered without sanitization; user-controlled attribute values.

**Recover:** escape by default, sanitize with a maintained allowlist, use `textContent` for plain text, restrict URL schemes, and add a Content Security Policy as defence in depth. Server-side authorization is still required.

### IDs collide after a component is reused

**Causes:** hardcoded `id` in a reusable component; multiple instances on one page; server and client render different IDs.

**Recover:** generate a stable unique ID per instance, pass it to label/description references, and avoid IDs for styling. Re-run duplicate-ID validation.

### The page works in the browser but not in the accessibility tree

**Causes:** CSS `display:none` on meaningful content; `aria-hidden` on a parent; visually hidden text with `display:none`; content only in a pseudo-element; canvas without a fallback.

**Recover:** keep meaningful content in the DOM and accessibility tree; use a visually-hidden utility rather than `display:none`; provide a text alternative for canvas and complex graphics.

## Blocked work

Report `blocked` when the required browser, screen reader, device, backend endpoint or content source is unavailable. Name the exact missing artifact and the check that could not be performed. Do not convert an unverified accessibility claim into a pass.

## Sources

- WCAG 2.2, Recommendation 12 December 2024.
- WHATWG HTML Living Standard, last updated 5 December 2026.
- MDN HTML accessibility guidance, last modified 7 October 2026.
