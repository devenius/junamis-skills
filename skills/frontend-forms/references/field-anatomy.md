# Form field anatomy

## When to load this reference

Use when writing or reviewing the markup for labels, instructions, groups, field errors, error summaries and autocomplete behavior.

## Minimum accessible field

```html
<div class="field">
  <label for="email">Work email</label>
  <p id="email-help">We use this only for account recovery.</p>
  <input
    id="email"
    name="email"
    type="email"
    autocomplete="email"
    inputmode="email"
    required
    aria-describedby="email-help email-error"
    aria-invalid="true"
  />
  <p id="email-error" class="error">
    Enter an email address in the format name@example.com.
  </p>
</div>
```

Rules:

- The `<label for>` matches the control `id` and stays visible.
- The description and error are referenced by `aria-describedby`; the order should read help first, then the error.
- `aria-invalid` is present only while the field is invalid. Do not leave it permanently true.
- The error text says how to fix the value, not merely that it is wrong.
- The error node exists in the DOM when announced; inserting a node and moving focus in the same tick can miss the announcement in some assistive technologies.

## Labels, placeholders and instructions

| Element | Purpose | Common mistake |
|---|---|---|
| Visible `<label>` | Names the control persistently | Using placeholder as the only label |
| Description | Format, constraints, privacy note | Hiding critical rules in placeholder text |
| Placeholder | Short example only | Repeating the label or putting required rules there |
| `aria-label` | Name when no visible label is possible | Duplicating or overriding a visible label |
| `fieldset`/`legend` | Groups related controls | Using a heading visually but no programmatic group |

Write labels as nouns or short instructions ("Delivery date"), not vague verbs ("Submit"). Mark optional fields explicitly when most fields are required, and required fields explicitly when most are optional. Do not rely on an asterisk without a legend.

## Grouping

Use `<fieldset>` for radio groups, checkbox groups, address blocks and repeated person sections:

```html
<fieldset>
  <legend>Contact preference</legend>
  <label><input type="radio" name="contact" value="email" /> Email</label>
  <label><input type="radio" name="contact" value="phone" /> Phone</label>
</fieldset>
```

The legend names the group; each control still needs its own label. For a long fieldset, a heading inside the legend is acceptable when the structure remains valid.

## Error summary

For forms longer than a few fields, render a summary after a failed submit:

```html
<div id="error-summary" role="alert" tabindex="-1">
  <h2>Check 2 fields</h2>
  <ul>
    <li><a href="#email">Work email: enter a valid address</a></li>
    <li><a href="#postcode">Postcode: required</a></li>
  </ul>
</div>
```

- Move focus to the summary after submit and let the user jump to each field.
- Keep the summary and the inline messages consistent; do not generate different copy in two places.
- Rebuild the summary on each failed attempt so stale errors do not remain.
- If the form is short and all fields are visible, an inline-only pattern can be sufficient; decide by form length and viewport.

## Validation timing

| Rule type | First feedback | Revalidation |
|---|---|---|
| Required | On submit | On change after the first error |
| Format (email, date, pattern) | On blur after interaction | On change after the first error |
| Cross-field (password match, date range) | On blur of the later field or on submit | On change of either field after error |
| Async uniqueness | On blur with a visible checking state | On submit; never trust the earlier check |
| Server business rule | On submit response | When the relevant field changes and is resubmitted |

Do not validate a field the user has not finished with. Do not clear an error merely because the field is now focused.

## Autocomplete tokens

Use the token that matches the data, not the field name:

| Data | Token |
|---|---|
| Full name | `name` |
| Given and family name | `given-name`, `family-name` |
| Email | `email` |
| Phone | `tel` |
| Street address | `street-address` |
| Postal code | `postal-code` |
| Country | `country` or `country-name` |
| Credit card number | `cc-number` |
| Card expiry | `cc-exp` |
| Card security code | `cc-csc` |
| Current password | `current-password` |
| New password | `new-password` |
| One-time code | `one-time-code` |
| Username | `username` |

Use `autocomplete="off"` only where the project has a documented reason; it is often ignored and can harm usability. Never block paste in password fields. `inputmode` changes the virtual keyboard, not validation; use the correct `type` as well.

## Hints and constraints

- `pattern` is anchored and uses JavaScript regular-expression syntax in the HTML specification; write a description because the pattern itself is not user-facing.
- `min`, `max`, `step`, `minlength` and `maxlength` are constraints, not security controls.
- `aria-errormessage` is less consistently supported than `aria-describedby`; prefer the described-by pattern unless the project has tested otherwise.
- `novalidate` disables native blocking. Use it only when a custom validation layer fully replaces native behavior, and keep the constraints in the markup for semantics.

## Internationalization

- Keep label, help and error strings externalized; allow them to wrap without clipping.
- Do not concatenate sentences around values; use placeholders in the translated string.
- Use the platform's date, number and currency inputs or a vetted library; do not hardcode separators.
- In RTL layouts, keep the DOM order logical and let direction handle presentation. Check that icons and error indicators mirror where appropriate.
- Avoid all-caps labels; some scripts have no case and some languages expand significantly.

## Verification

- Inspect each field's accessible name, description and invalid state in the accessibility tree.
- Tab through in visual order; confirm the focus indicator is visible and not clipped.
- Submit with errors and confirm the summary, focus target and inline messages agree.
- Autofill a profile and confirm values reach the form state and submit correctly.
- Zoom to 200% and test a narrow viewport; labels and errors must remain visible and associated.

## Sources

- MDN, Client-side form validation (2026-10-09), `autocomplete` (2026-08-27), `aria-invalid` and `aria-describedby` (2026-11-16) — accessed 2026-12-07.
- WHATWG HTML Living Standard, constraint validation, accessed 2026-12-07.
- W3C WAI, Forms Tutorial, accessed 2026-12-07.
- W3C, WCAG 2.2, Recommendation dated 12 December 2024, SC 1.3.1, 3.3.1, 3.3.2, 3.3.3 — accessed 2026-12-07.
