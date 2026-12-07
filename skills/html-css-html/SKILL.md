---
name: html-css-html
description: "Write and review semantic HTML: document structure and landmarks, headings, native interactive elements, forms with labels and validation, tables, media and accessible names. Use when markup is the concern, a screen reader or keyboard user hits the wrong control, a form is hard to complete, or a page needs a semantic and accessibility pass. Not for CSS cascade or layout, visual design, framework component state, or server-side form processing."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: html-css
  category: web-frontend
  kind: capability
---

# Semantic HTML and forms

## Purpose and activation

Produce markup whose structure, names, states and behavior are correct before styling or scripting. The browser, assistive technology and search tools should be able to derive the page's meaning from the HTML itself, not from ARIA patches or click handlers.

Activate when:

- A page or component needs an outline, landmarks, headings, lists, tables or media markup.
- A keyboard or screen-reader user cannot find, name or operate a control.
- A form needs labels, grouping, autocomplete, validation and error presentation.
- A custom widget is being replaced by a native element, or ARIA is being added and must be justified.
- A review finds clickable `div`s, placeholder-only labels, skipped headings or unlabeled icon buttons.

## When not to use

| Situation | Use instead |
|---|---|
| Cascade conflicts, tokens, color or logical properties | `html-css-css` |
| Grid, Flexbox, container queries or responsive type | `html-css-layouts` |
| Transitions, animation or reduced motion | `html-css-motion` |
| Framework component state, props, hydration or rendering | `frontend-components` and the framework skill |
| A full WCAG audit, assistive-technology matrix or conformance report | `frontend-accessibility` |
| Server-side validation, authentication, authorization or CSRF | `backend`, `authentication-authorization` (planned), `security-web-security` (planned) |
| Visual hierarchy, brand typography or interaction design | `ui-ux-design` (planned) |

This capability owns the rendered document contract. It does not own how a framework produces markup, how a server validates a submission, or how a page is styled.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Document delivery | Static HTML, server template, client-rendered app or hybrid. Is the first render meaningful without JavaScript? |
| Templating | Engine and escaping rules, component boundaries, slots, partials, translation functions. |
| Existing structure | Landmarks, heading outline, `<main>`, skip link, navigation labels, page title pattern. |
| Forms | Endpoint, method, validation split (native/server/client), error rendering, CSRF mechanism, autocomplete data. |
| Content | Languages, writing direction, user-generated text, rich text source, media captions/transcripts. |
| Assistive technology | Declared screen-reader/browser pairs, project test scripts, known exceptions. |
| Constraints | CMS restrictions, component-library markup, analytics attributes, legal or brand requirements. |
| Acceptance | The user task, input methods, viewports, error cases and evidence that proves completion. |

Read-only inventory:

```bash
rg -n '<(main|header|nav|aside|footer|h[1-6]|form|label|button|a |table|dialog)\b' src --glob '*.{html,jsx,tsx,vue,svelte}'
rg -n 'onClick=|role="button"|aria-label=|placeholder=' src --glob '*.{html,jsx,tsx,vue,svelte}'
```

Do not infer document structure from a screenshot. Read the rendered DOM or the template that produces it.

## Workflow

1. **Capture the current outline.** List landmarks, headings in order, forms and interactive controls. Note duplicates, missing names and controls that are not native.
2. **Choose the native element first.** Use the decision table below. Add ARIA only when no native element provides the required role or state.
3. **Fix the document shell.** Doctype, `lang`, unique `title`, viewport meta, one `<main>`, skip link and landmark labels.
4. **Fix the content outline.** Headings describe sections in order; lists are lists; tables have captions and header cells; media has alternatives.
5. **Give every control a name.** Prefer a visible `<label>`; then `aria-labelledby`; use `aria-label` only when no visible text exists.
6. **Model states and relationships.** Use native `disabled`, `required`, `checked`, `aria-expanded`, `aria-controls`, `aria-current` and `aria-describedby` only where they describe real behavior.
7. **Design the error path.** Identify the invalid field, explain the problem, preserve entered data, move focus to the first error and announce a summary.
8. **Verify with keyboard and accessibility tree.** Do not stop at markup review.

### Element decision table

| Need | Use | Avoid |
|---|---|---|
| Navigate to a URL | `<a href>` | `<div onclick>` or a button that changes location |
| Perform an action | `<button type="button">` | Anchor with `href="#"` or a clickable `div` |
| Submit a form | `<button type="submit">` | `<a>` styled as a submit control |
| Toggle a section | `<button aria-expanded aria-controls>` | Checkbox used as a disclosure |
| Group form controls | `<fieldset><legend>` | A heading styled to look like a group label |
| Modal dialog | `<dialog>` + `showModal()` | Custom focus trap without a reason |
| Disclosure | `<details><summary>` | ARIA disclosure reimplementation |
| Progress | `<progress>` | A styled `div` with no role |
| Tabular data | `<table>` with `<caption>` and `<th scope>` | Grid of divs |
| Decorative image | `<img alt="">` | Missing `alt` on a meaningful image |

### Document shell

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Orders — Acme</title>
  </head>
  <body>
    <a class="skip-link" href="#main">Skip to content</a>
    <header>
      <nav aria-label="Primary">...</nav>
    </header>
    <main id="main" tabindex="-1">...</main>
    <footer>...</footer>
  </body>
</html>
```

Use one `<main>`. `header`/`footer` inside a section are scoped to that section, not global banners. Give repeated `<nav>` elements distinct labels.

### Form pattern

```html
<form action="/orders" method="post">
  <fieldset>
    <legend>Contact details</legend>

    <label for="email">Email</label>
    <input id="email" name="email" type="email"
           autocomplete="email" required
           aria-describedby="email-help email-error">
    <p id="email-help">Used only for order updates.</p>
    <p id="email-error" role="alert" hidden>Enter an email address.</p>
  </fieldset>

  <button type="submit">Place order</button>
</form>
```

- Do not add `novalidate` unless custom validation fully replaces native validation and still works without JavaScript.
- Do not disable paste on password fields; it breaks password managers and accessible authentication.
- `autocomplete` tokens describe purpose and help WCAG 1.3.5. Use `username`, `current-password`, `new-password`, `email`, `tel`, `one-time-code` as appropriate.
- Use `aria-describedby` for hints and errors; `aria-errormessage` support is less consistent.
- Mark invalid fields with `aria-invalid="true"` and keep the message visible until corrected.

### Tables and media

```html
<table>
  <caption>Open orders</caption>
  <thead>
    <tr><th scope="col">Order</th><th scope="col">Total</th></tr>
  </thead>
  <tbody>
    <tr><th scope="row">#1042</th><td>$84.00</td></tr>
  </tbody>
</table>
```

If a table must scroll horizontally, wrap it in a focusable region with an accessible name and keep the table structure. For video, provide captions; for audio, a transcript. Use `<track kind="captions">` rather than auto-generated text without review.

### Decision points

- **Native versus custom widget.** If a native element has the required behavior, use it. A custom combobox needs keyboard, focus, popup and screen-reader behavior that a `<select>` already provides.
- **ARIA versus text.** Prefer visible text and native semantics. `aria-label` on a visible-text button replaces, rather than adds to, the visible name; WCAG 2.5.3 Label in Name still applies.
- **Client versus server validation.** Native/client validation improves feedback; the server remains authoritative. Never rely on HTML constraints for security.
- **Error summary versus inline only.** Use both for long forms: a summary with links to fields, plus field-level messages.
- **One page versus component.** A component may own its internal labels and states; the page owns landmarks, title and heading order.

## Correctness, security and accessibility

- **Names and roles:** every control exposes a name, role and value/state. Test with the accessibility tree, not only the DOM.
- **Keyboard:** Tab reaches every control in reading order; Enter activates links and buttons; Space activates buttons; Escape closes dialogs; focus returns to the trigger.
- **Focus:** visible focus indicator, not obscured by sticky headers, and moved deliberately after dialogs, route changes and error submission.
- **Perception:** no color-only status, text alternatives for images, captions for time-based media, and sufficient contrast for text and UI boundaries.
- **Target size:** interactive targets at least 24×24 CSS pixels or spaced to provide an equivalent target (WCAG 2.5.8 AA).
- **Security:** server-side validation and authorization are mandatory; CSRF protection for state-changing forms; HTTPS actions; no secrets in hidden fields; sanitize untrusted HTML before rendering; `rel="noopener"` for new-tab links.
- **Privacy:** do not put personal data in URLs, analytics attributes or autocomplete hints that misrepresent the field's purpose.
- **Version-dependent:** `<dialog>`, popover, `inert`, `hidden="until-found"` and newer input types vary by browser. Verify the target matrix and provide a fallback.

## Failure modes and recovery

| Failure | Cause | Recovery |
|---|---|---|
| Screen reader says "button" for a link, or nothing for a clickable card | Wrong element or missing name | Replace with `<a>`/`<button>`; move the click handler; remove redundant role |
| Form submits but errors are silent | No live region, focus not moved, message not associated | Add `role="alert"` or a polite live region, `aria-describedby`, focus management and visible text |
| Double submission or lost data | No disabled/pending state or server idempotency | Show a pending state, prevent duplicate submit client-side, enforce idempotency server-side |
| Password manager does not fill credentials | `autocomplete="off"` or wrong tokens | Use `username`/`current-password`; stop blocking paste |
| Dialog traps or loses focus | Custom modal without focus management | Use `<dialog>`/`showModal()`; return focus to the trigger |
| Table unreadable by screen reader | Layout table or missing headers | Use a real table with caption and scoped header cells |
| Duplicate IDs break labels | Repeated component IDs | Generate unique IDs per instance; test label association |
| Markup injection | Untrusted HTML concatenated into the page | Escape by default; sanitize with an allowlist; avoid `innerHTML` for user content |
| Claimed screen-reader success without a test | No assistive technology available | Report `blocked` or unverified; state the exact missing check |

## Verification and completion criteria

- Validate HTML and check duplicate IDs with the project's validator or an HTML validator.
- Run the project's automated accessibility check; treat it as partial coverage.
- Walk the form with keyboard only: labels, order, required state, invalid state, error announcement and recovery.
- Inspect the accessibility tree for names, roles, states and landmark labels.
- Test with a screen reader where available; otherwise state that it was not tested.
- Check the no-JavaScript or failed-hydration state for core content and navigation.
- Check 320 px width, 200% text and RTL/long translations where applicable.

Complete when every changed control has a correct name, role and state; the keyboard path completes the user task; errors are perceivable and recoverable; HTML validation passes; and the report names the checks actually run.

## Related first-party skills

- `html-css` — family context and page-level quality gate. Load when the task also touches styling or layout.
- `html-css-css`, `html-css-layouts`, `html-css-motion` — sibling concerns. Load only when the change moves into their area.
- `frontend-accessibility` — dedicated audit and assistive-technology test plan.
- `frontend-components` — reusable component contracts, controlled inputs and framework composition.
- `security-web-security` (planned) — XSS, CSRF, CSP and secure form handling.
- `testing-end-to-end` (planned) — browser tests for the completed flow.
- `software-engineering` — scoped change and evidence discipline.

## External recommendations

None. Use the HTML Standard, WCAG 2.2 and MDN. No external skill is required or bundled.

## Sources

- WHATWG HTML Living Standard, last updated 5 December 2026, accessed 2026-12-07.
- W3C WCAG 2.2, Recommendation 12 December 2024, accessed 2026-12-07.
- W3C WAI, How to Meet WCAG 2.2, updated 22 September 2025, accessed 2026-12-07.
- MDN HTML, last modified 11 September 2026; form, 14 October 2026; `input`, 5 November 2026; `dialog`, 10 November 2026; table, 24 April 2026; autocomplete, 27 August 2026; constraint validation, 14 October 2026.
- MDN Learn, HTML accessibility, last modified 7 October 2026, accessed 2026-12-07.

## Reference map

| File | Load when |
|---|---|
| `references/semantics-and-forms.md` | Choosing elements, building a form, validating input, structuring tables/media, or reviewing names and states. |
| `references/failure-modes.md` | Diagnosing a keyboard, screen-reader, form, dialog or markup-injection failure. |
| `references/sources.md` | Checking normative HTML behavior and WCAG criteria with editions and dates. |
