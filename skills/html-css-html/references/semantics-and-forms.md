# Semantics, names and forms

## When to load this reference

Load when choosing an element, building or reviewing a form, resolving an accessible-name problem, or structuring tables, media and page landmarks.

## Choosing structure

### Landmarks

| Element | Role | Use |
|---|---|---|
| `<header>` at body level | `banner` | Site identity, global actions |
| `<nav>` | `navigation` | A group of navigation links; label each when more than one |
| `<main>` | `main` | The page's primary content; exactly one visible |
| `<aside>` | `complementary` | Related but non-essential content |
| `<footer>` at body level | `contentinfo` | Global footer |
| `<section>` | `region` only when named | A thematic section with a heading |
| `<article>` | `article` | Self-contained content that could stand alone |

`<header>`/`<footer>` inside `<article>` or `<section>` are not global landmarks. Do not wrap every block in `<section>`; an unnamed section is not exposed as a region and adds noise.

### Headings

- One `<h1>` per page is the usual convention, but the outline is defined by rank, not by the number of `h1`s.
- Do not skip ranks for visual reasons. Style `h3` to look like `h2` with CSS if needed.
- A heading must describe the content that follows. Do not use a heading as a label for a control; use `<label>` or `<legend>`.
- In component libraries, allow the heading level to be supplied by the page so the outline remains correct.

### Text-level semantics

Use `<strong>` for importance, `<em>` for stress, `<code>` for code, `<time datetime>` for dates, `<abbr title>` for an expansion, and `<blockquote cite>` for quotations. Do not use `<b>`/`<i>` for meaning. Do not use ARIA roles that duplicate native semantics.

### Lists

Navigation, menus, steps, breadcrumbs and result sets are lists. Use `<ul>`/`<ol>` and `<li>`. If `list-style: none` removes list semantics in a browser, add `role="list"` only where observed; test the target browsers.

## Accessible names

The accessible name is computed in roughly this order:

1. `aria-labelledby` referencing visible text.
2. `aria-label` on the control.
3. Native `<label>` association (for form controls).
4. Element content (buttons, links).
5. `title` as a last resort; it is not a reliable visible label.

Rules:

- Prefer visible text. A visible label plus `aria-label` can create a mismatch that violates WCAG 2.5.3 Label in Name.
- `placeholder` is not a label. It disappears on input, has low contrast and is not reliably announced.
- Icon-only buttons need an accessible name in text, not a filename. Mark the icon decorative with `aria-hidden="true"` when the button already has text.
- Links need purpose in context. "Read more" is ambiguous when repeated; add visually hidden text or a descriptive `aria-label`.
- `alt` describes the image's purpose in context, not its appearance. Decorative images use `alt=""`, not a missing attribute.
- `aria-describedby` adds supplementary description; it does not replace the name.

## Forms

### Structure

```html
<form action="/checkout" method="post">
  <fieldset>
    <legend>Delivery address</legend>

    <label for="street">Street address</label>
    <input id="street" name="street" autocomplete="street-address" required>

    <label for="city">City</label>
    <input id="city" name="city" autocomplete="address-level2" required>

    <label for="postcode">Postal code</label>
    <input id="postcode" name="postcode" autocomplete="postal-code"
           required inputmode="numeric">
  </fieldset>

  <button type="submit">Continue to payment</button>
</form>
```

- `method="post"` for state-changing submissions. Never use GET for deletion, payment or account changes.
- Include the server's CSRF token according to the project's framework. Do not invent a token format.
- Group related controls with `<fieldset>`/`<legend>`; do not use a fieldset purely for layout.
- `name` is required for the value to be submitted. A control without `name` is invisible to the server.
- `required` provides native validation and a programmatic state; still validate on the server.
- Put the label before the control in DOM order so the reading order matches the visual order.

### Input types and attributes

| Need | Type / attribute |
|---|---|
| Email | `type="email"` + `autocomplete="email"` |
| Phone | `type="tel"` + `autocomplete="tel"` + `inputmode="tel"` |
| Password | `type="password"` + `autocomplete="current-password"` or `autocomplete="new-password"` |
| Numeric code | `inputmode="numeric"` + `autocomplete="one-time-code"` |
| Date | `type="date"` or separate fields according to locale needs |
| Search | `type="search"` + a real `<label>` |
| File | `type="file"` + accepted types + size guidance |

Do not use `type="number"` for postal codes, phone numbers or identifiers: leading zeros and formatting are lost. Use `type="text"` with `inputmode`.

### Validation and errors

Native validation:

```js
const form = document.querySelector('form');
form.addEventListener('submit', (event) => {
  if (!form.checkValidity()) {
    event.preventDefault();
    form.reportValidity();
  }
});
```

Custom validation rules:

- Validate on submit and on blur, not on every keystroke; do not announce an error before the user has had a chance to finish.
- Set `aria-invalid="true"` only after a failed validation, and remove it when corrected.
- Associate the message with `aria-describedby`; keep it in the DOM and toggle visibility, rather than injecting text that may not be announced.
- Move focus to the first invalid field after submit and announce an error summary at the top of the form.
- Preserve all entered values; never clear the form on validation failure.
- Provide a correction suggestion, not only "invalid".

`setCustomValidity()` integrates a custom message with native validation, but the message must be cleared when the value changes. Prefer inline text plus `aria-describedby` for complex rules.

### Authentication and privacy

- Allow paste and password managers. Blocking them harms security and accessibility.
- Use `autocomplete="username"` and the correct password token so credentials can be filled.
- Do not require a puzzle or transcription for login when a password manager or passkey can satisfy the task (WCAG 3.3.8).
- Do not reveal whether an account exists in a way that enables enumeration; the backend owns that decision.
- Do not put sensitive values in query strings, hidden fields, logs or analytics events.

## Tables

- Use a table for data with row/column relationships, not for layout.
- `<caption>` names the table. It may be visually hidden only when the surrounding heading already names it; keep the programmatic association.
- `<th scope="col">` and `<th scope="row">` describe header cells. Complex tables may need `headers`/`id`; prefer simplifying the table.
- Keep the DOM order matching the visual order. Do not use CSS to reorder cells.
- For a scrollable table, wrap it in a focusable region with an accessible name:

```html
<div role="region" aria-label="Open orders" tabindex="0">
  <table>...</table>
</div>
```

## Media and embedded content

- `<img>` needs `width` and `height` (or `aspect-ratio`) to reserve space; `loading="lazy"` for below-the-fold images.
- `<picture>` with `<source type>` for format negotiation; keep an `<img>` fallback with `alt`.
- `<video controls>` with `<track kind="captions" srclang="en" label="English">`; captions are not optional for dialogue.
- `<audio>` needs a transcript link near the player.
- `<iframe title="...">` is mandatory for an accessible name; add `sandbox` and `allow` only as needed.
- `<dialog>` opened with `showModal()` gets native focus containment and Escape handling; return focus to the trigger on close.

## Sources

- WHATWG HTML Living Standard, last updated 5 December 2026, sections on forms, grouping, tables, embedded content and interactive elements.
- WCAG 2.2, Recommendation 12 December 2024, success criteria 1.1.1, 1.3.1, 1.3.5, 2.4.4, 2.5.3, 3.3.1–3.3.3, 3.3.8, 4.1.2, 4.1.3.
- MDN HTML reference pages, accessed 2026-12-07.
